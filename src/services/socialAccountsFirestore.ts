import {
  Firestore,
  collection,
  deleteField,
  doc,
  getDoc,
  getDocs,
  limit,
  query,
  runTransaction,
  serverTimestamp,
  updateDoc
} from 'firebase/firestore';
import { SocialAccountEntry, SocialLinks } from '../types/community';
import {
  CommunityActionError,
  formatCommunityActionError
} from '../utils/communityErrorHelpers';
import { getFirestoreDbInstance } from './firebaseClient';
import {
  MAX_SOCIAL_ACCOUNTS,
  SOCIAL_ACCOUNTS_STORAGE_PREFIX,
  buildAccountsFromLegacySocialLinks,
  buildLegacySocialLinksFromAccounts,
  getSocialAccountDedupeKey,
  isAllowedGitHubAvatarUrl,
  isWhatsAppPhoneUrl,
  sanitizeSocialAccountEntry,
  validateSocialProfileUrl
} from './socialAccountsService';

export const SOCIAL_ACCOUNTS_QUERY_LIMIT = 30;
export const SOCIAL_ACCOUNTS_SUBCOLLECTION = 'socialAccounts';
export const SOCIAL_QUOTA_COLLECTION = 'meta';
export const SOCIAL_QUOTA_DOC_ID = 'socialQuota';

function isValidQuotaCount(val: unknown): val is number {
  return (
    typeof val === 'number' &&
    Number.isInteger(val) &&
    val >= 0 &&
    val <= MAX_SOCIAL_ACCOUNTS
  );
}

type StorageLike = Pick<Storage, 'getItem' | 'setItem' | 'removeItem'>;

function getSafeBrowserStorage(storage?: StorageLike | null): StorageLike | null {
  if (storage !== undefined) return storage;
  if (typeof window === 'undefined') return null;
  try {
    return window.localStorage;
  } catch {
    return null;
  }
}

export function toSocialAccountMillis(val: unknown): number {
  if (typeof val === 'number' && Number.isFinite(val)) return val;
  if (
    val &&
    typeof val === 'object' &&
    'toMillis' in val &&
    typeof (val as { toMillis?: unknown }).toMillis === 'function'
  ) {
    return (val as { toMillis: () => number }).toMillis();
  }
  if (
    val &&
    typeof val === 'object' &&
    'seconds' in val &&
    typeof (val as { seconds?: unknown }).seconds === 'number'
  ) {
    const sec = (val as { seconds: number }).seconds;
    const nano =
      'nanoseconds' in val && typeof (val as { nanoseconds?: unknown }).nanoseconds === 'number'
        ? (val as { nanoseconds: number }).nanoseconds
        : 0;
    return Math.round(sec * 1000 + nano / 1_000_000);
  }
  return 0;
}

function getEffectiveDb(injected?: Firestore | null): Firestore | null {
  if (injected !== undefined) return injected;
  return getFirestoreDbInstance();
}

function clampQueryLimit(requested?: number): number {
  if (typeof requested !== 'number' || !Number.isFinite(requested)) {
    return SOCIAL_ACCOUNTS_QUERY_LIMIT;
  }
  return Math.max(1, Math.min(SOCIAL_ACCOUNTS_QUERY_LIMIT, Math.floor(requested)));
}

const VALID_PERSISTED_STATUSES = new Set([
  'format-valid',
  'url-generated',
  'verified',
  'not-found',
  'rate-limited',
  'unavailable'
]);

const VALID_ACCOUNT_ID_RE = /^sa_[a-zA-Z0-9_-]{3,80}$/;

/**
 * Validates and prepares a strict Firestore create payload matching
 * users/{uid}/socialAccounts/{accountId} rules exactly.
 * Never trusts discovery metadata as ownership verification.
 */
export function buildSocialAccountCreatePayload(
  raw: Partial<SocialAccountEntry>,
  serverTsFactory: () => unknown = serverTimestamp
): {
  valid: true;
  accountId: string;
  sanitized: SocialAccountEntry;
  payload: Record<string, unknown>;
} | {
  valid: false;
  error: string;
} {
  const clean = sanitizeSocialAccountEntry(raw);
  if (!clean) {
    return {
      valid: false,
      error: 'सोशल अकाउंट का विवरण अमान्य है या WhatsApp नंबर के लिए सहमति आवश्यक है।'
    };
  }

  const urlCheck = validateSocialProfileUrl(clean.platform, clean.profileUrl);
  if (!urlCheck.valid || !urlCheck.url) {
    return {
      valid: false,
      error: urlCheck.error || 'कृपया मान्य https:// सोशल प्रोफ़ाइल लिंक दर्ज करें।'
    };
  }

  if (clean.platform === 'whatsapp' && isWhatsAppPhoneUrl(urlCheck.url) && clean.whatsappPhoneConsent !== true) {
    return {
      valid: false,
      error: 'WhatsApp नंबर सार्वजनिक करने से पहले स्पष्ट सहमति आवश्यक है।'
    };
  }

  if (!VALID_ACCOUNT_ID_RE.test(clean.id)) {
    return {
      valid: false,
      error: 'सोशल अकाउंट ID प्रारूप अमान्य है।'
    };
  }

  const cleanUsername = clean.username.trim().slice(0, 100);
  if (!cleanUsername) {
    return {
      valid: false,
      error: 'कृपया मान्य username दर्ज करें।'
    };
  }

  const safeStatus = VALID_PERSISTED_STATUSES.has(clean.discoveryStatus)
    ? clean.discoveryStatus
    : 'url-generated';
  const finalStatus =
    safeStatus === 'verified' && clean.platform !== 'github' ? 'url-generated' : safeStatus;

  const isVerifiedGitHub = clean.platform === 'github' && finalStatus === 'verified';

  const payload: Record<string, unknown> = {
    id: clean.id,
    platform: clean.platform,
    username: cleanUsername,
    profileUrl: urlCheck.url,
    discoveryStatus: finalStatus,
    isLegacySynced: ['instagram', 'facebook', 'youtube', 'website'].includes(clean.platform),
    createdAt: serverTsFactory(),
    updatedAt: serverTsFactory()
  };

  if (clean.discoveryNote) {
    payload.discoveryNote = clean.discoveryNote.trim().slice(0, 220);
  }
  if (isVerifiedGitHub && clean.displayName) {
    payload.displayName = clean.displayName.trim().slice(0, 80);
  }
  if (isVerifiedGitHub && clean.avatarUrl && isAllowedGitHubAvatarUrl(clean.avatarUrl)) {
    payload.avatarUrl = clean.avatarUrl.trim();
  }
  if (isVerifiedGitHub && clean.discoverySource) {
    payload.discoverySource = clean.discoverySource.trim().slice(0, 40);
  }
  if (isVerifiedGitHub && typeof clean.followersCount === 'number' && Number.isFinite(clean.followersCount)) {
    payload.followersCount = Math.min(100_000_000, Math.max(0, Math.round(clean.followersCount)));
  }
  if (isVerifiedGitHub && typeof clean.publicReposCount === 'number' && Number.isFinite(clean.publicReposCount)) {
    payload.publicReposCount = Math.min(1_000_000, Math.max(0, Math.round(clean.publicReposCount)));
  }
  if (clean.platform === 'whatsapp' && typeof clean.whatsappPhoneConsent === 'boolean') {
    payload.whatsappPhoneConsent = clean.whatsappPhoneConsent;
  }

  return {
    valid: true,
    accountId: clean.id,
    sanitized: {
      ...clean,
      username: cleanUsername,
      profileUrl: urlCheck.url,
      discoveryStatus: finalStatus
    },
    payload
  };
}

/**
 * Builds an update payload preserving immutable id, platform, and createdAt.
 * Clears removed optional GitHub discovery metadata using deleteField().
 */
export function buildSocialAccountUpdatePayload(
  existingId: string,
  existingPlatform: SocialAccountEntry['platform'],
  raw: Partial<SocialAccountEntry>,
  serverTsFactory: () => unknown = serverTimestamp,
  deleteFieldFactory: () => unknown = deleteField
): {
  valid: true;
  sanitized: SocialAccountEntry;
  payload: Record<string, unknown>;
} | {
  valid: false;
  error: string;
} {
  if (!VALID_ACCOUNT_ID_RE.test(existingId)) {
    return { valid: false, error: 'सोशल अकाउंट ID अमान्य है।' };
  }
  if (raw.platform && raw.platform !== existingPlatform) {
    return { valid: false, error: 'मौजूदा सोशल अकाउंट का प्लेटफॉर्म बदला नहीं जा सकता।' };
  }

  const built = buildSocialAccountCreatePayload(
    { ...raw, id: existingId, platform: existingPlatform },
    serverTsFactory
  );
  if (!built.valid) {
    return built;
  }

  const { createdAt: _omitCreated, id: _omitId, platform: _omitPlatform, ...mutableFields } =
    built.payload;

  const updatePayload: Record<string, unknown> = {
    ...mutableFields,
    updatedAt: serverTsFactory()
  };

  for (const optionalKey of [
    'displayName',
    'avatarUrl',
    'discoverySource',
    'discoveryNote',
    'followersCount',
    'publicReposCount',
    'whatsappPhoneConsent'
  ] as const) {
    if (!(optionalKey in mutableFields)) {
      updatePayload[optionalKey] = deleteFieldFactory();
    }
  }

  return {
    valid: true,
    sanitized: built.sanitized,
    payload: updatePayload
  };
}

/**
 * Maps a raw Firestore document from users/{uid}/socialAccounts/{accountId}
 * into a sanitized SocialAccountEntry with numeric timestamps.
 */
export function mapSocialAccountDoc(
  docId: string,
  rawData: Record<string, unknown> | null | undefined
): SocialAccountEntry | null {
  if (!rawData || typeof rawData !== 'object') return null;
  const createdMs = toSocialAccountMillis(rawData.createdAt);
  const updatedMs = toSocialAccountMillis(rawData.updatedAt) || createdMs;

  const clean = sanitizeSocialAccountEntry({
    id: typeof rawData.id === 'string' && rawData.id ? rawData.id : docId,
    platform: rawData.platform as SocialAccountEntry['platform'],
    username: typeof rawData.username === 'string' ? rawData.username : '',
    profileUrl: typeof rawData.profileUrl === 'string' ? rawData.profileUrl : '',
    displayName: typeof rawData.displayName === 'string' ? rawData.displayName : undefined,
    avatarUrl: typeof rawData.avatarUrl === 'string' ? rawData.avatarUrl : undefined,
    discoveryStatus: rawData.discoveryStatus as SocialAccountEntry['discoveryStatus'],
    discoverySource:
      typeof rawData.discoverySource === 'string' ? rawData.discoverySource : undefined,
    discoveryNote: typeof rawData.discoveryNote === 'string' ? rawData.discoveryNote : undefined,
    followersCount:
      typeof rawData.followersCount === 'number' ? rawData.followersCount : undefined,
    publicReposCount:
      typeof rawData.publicReposCount === 'number' ? rawData.publicReposCount : undefined,
    whatsappPhoneConsent:
      typeof rawData.whatsappPhoneConsent === 'boolean' ? rawData.whatsappPhoneConsent : undefined,
    isLegacySynced:
      typeof rawData.isLegacySynced === 'boolean' ? rawData.isLegacySynced : undefined,
    updatedAt: updatedMs || Date.now()
  });

  if (!clean) return null;
  return {
    ...clean,
    createdAt: createdMs || undefined,
    updatedAt: updatedMs || clean.updatedAt
  };
}

export async function fetchSocialAccountsFromFirestore(
  uid: string,
  options?: {
    db?: Firestore | null;
    limitCount?: number;
  }
): Promise<{
  accounts: SocialAccountEntry[];
  ok: boolean;
  error?: CommunityActionError;
}> {
  if (!uid) {
    return { accounts: [], ok: true };
  }
  const db = getEffectiveDb(options?.db);
  if (!db) {
    return {
      accounts: [],
      ok: false,
      error: new CommunityActionError(
        'network-failure',
        'सोशल अकाउंट सेवा अभी उपलब्ध नहीं है। कृपया कुछ समय बाद पुनः प्रयास करें।'
      )
    };
  }

  try {
    const safeLimit = clampQueryLimit(options?.limitCount);
    const q = query(
      collection(db, 'users', uid, SOCIAL_ACCOUNTS_SUBCOLLECTION),
      limit(safeLimit)
    );
    const snap = await getDocs(q);
    const byKey = new Map<string, SocialAccountEntry>();

    snap.docs.forEach((docSnap) => {
      const mapped = mapSocialAccountDoc(docSnap.id, docSnap.data() as Record<string, unknown>);
      if (!mapped) return;
      const key = getSocialAccountDedupeKey(mapped.platform, mapped.profileUrl, mapped.username);
      if (!byKey.has(key)) {
        byKey.set(key, mapped);
      }
    });

    const accounts = Array.from(byKey.values()).sort(
      (a, b) => (a.createdAt || a.updatedAt || 0) - (b.createdAt || b.updatedAt || 0)
    );
    return { accounts, ok: true };
  } catch (err) {
    return {
      accounts: [],
      ok: false,
      error: formatCommunityActionError(err, 'load-profile')
    };
  }
}

export async function createSocialAccountInFirestore(
  uid: string,
  entry: Partial<SocialAccountEntry>,
  options?: {
    db?: Firestore | null;
    existingAccounts?: SocialAccountEntry[];
    skipPrecheck?: boolean;
  }
): Promise<SocialAccountEntry> {
  if (!uid) {
    throw new CommunityActionError('auth-expired', 'कृपया पहले Google Sign-In करें।');
  }
  const db = getEffectiveDb(options?.db);
  if (!db) {
    throw new CommunityActionError(
      'network-failure',
      'कम्युनिटी सेवा अभी उपलब्ध नहीं है। कृपया कुछ समय बाद पुनः प्रयास करें।'
    );
  }

  const built = buildSocialAccountCreatePayload(entry);
  if (!built.valid) {
    throw new CommunityActionError('invalid-content', built.error);
  }

  let currentAccounts = options?.existingAccounts;
  if (!options?.skipPrecheck && !currentAccounts) {
    const existingRes = await fetchSocialAccountsFromFirestore(uid, {
      db,
      limitCount: SOCIAL_ACCOUNTS_QUERY_LIMIT
    });
    if (!existingRes.ok) {
      throw existingRes.error || formatCommunityActionError(new Error('load failed'), 'load-profile');
    }
    currentAccounts = existingRes.accounts;
  }

  if (currentAccounts) {
    const targetKey = getSocialAccountDedupeKey(
      built.sanitized.platform,
      built.sanitized.profileUrl,
      built.sanitized.username
    );
    const duplicate = currentAccounts.some(
      (acc) => getSocialAccountDedupeKey(acc.platform, acc.profileUrl, acc.username) === targetKey
    );
    if (duplicate) {
      throw new CommunityActionError('invalid-content', 'यह सोशल अकाउंट पहले से सहेजा जा चुका है।');
    }
    if (currentAccounts.length >= MAX_SOCIAL_ACCOUNTS) {
      throw new CommunityActionError(
        'invalid-content',
        `अधिकतम ${MAX_SOCIAL_ACCOUNTS} सोशल अकाउंट ही जोड़े जा सकते हैं।`
      );
    }
  }

  try {
    const accountRef = doc(db, 'users', uid, SOCIAL_ACCOUNTS_SUBCOLLECTION, built.accountId);
    const quotaRef = doc(db, 'users', uid, SOCIAL_QUOTA_COLLECTION, SOCIAL_QUOTA_DOC_ID);
    const hasKnownExistingAccounts = Array.isArray(currentAccounts) && currentAccounts.length > 0;

    await runTransaction(db, async (tx) => {
      // Read both target account and quota counter before any writes
      const accountSnap = await tx.get(accountRef);
      const quotaSnap = await tx.get(quotaRef);

      if (accountSnap.exists()) {
        throw new CommunityActionError(
          'invalid-content',
          'यह सोशल अकाउंट ID पहले से सहेजा जा चुका है।'
        );
      }

      if (quotaSnap.exists()) {
        const rawCount = quotaSnap.data()?.count;
        if (!isValidQuotaCount(rawCount)) {
          throw new CommunityActionError(
            'permission-denied',
            'अकाउंट कोटा रिकॉर्ड अमान्य है। कृपया सहायता से संपर्क करें।'
          );
        }
        if (rawCount >= MAX_SOCIAL_ACCOUNTS) {
          throw new CommunityActionError(
            'invalid-content',
            `अधिकतम ${MAX_SOCIAL_ACCOUNTS} सोशल अकाउंट ही जोड़े जा सकते हैं।`
          );
        }

        tx.set(accountRef, built.payload);
        tx.update(quotaRef, {
          count: rawCount + 1,
          lastOp: 'create',
          lastAccountId: built.accountId,
          updatedAt: serverTimestamp()
        });
      } else {
        if (hasKnownExistingAccounts) {
          throw new CommunityActionError(
            'permission-denied',
            'अकाउंट कोटा रिकॉर्ड उपलब्ध नहीं है। मौजूदा खाते सुरक्षित हैं; नया खाता नहीं जोड़ा गया।'
          );
        }
        tx.set(accountRef, built.payload);
        tx.set(quotaRef, {
          count: 1,
          lastOp: 'create',
          lastAccountId: built.accountId,
          updatedAt: serverTimestamp()
        });
      }
    });

    const now = Date.now();
    return {
      ...built.sanitized,
      createdAt: now,
      updatedAt: now
    };
  } catch (err) {
    if (err instanceof CommunityActionError) {
      throw err;
    }
    throw formatCommunityActionError(err, 'general');
  }
}

export async function updateSocialAccountInFirestore(
  uid: string,
  accountId: string,
  updates: Partial<SocialAccountEntry>,
  options?: {
    db?: Firestore | null;
    existingAccounts?: SocialAccountEntry[];
  }
): Promise<SocialAccountEntry> {
  if (!uid) {
    throw new CommunityActionError('auth-expired', 'कृपया पहले Google Sign-In करें।');
  }
  const db = getEffectiveDb(options?.db);
  if (!db) {
    throw new CommunityActionError(
      'network-failure',
      'कम्युनिटी सेवा अभी उपलब्ध नहीं है। कृपया कुछ समय बाद पुनः प्रयास करें।'
    );
  }

  const targetRef = doc(db, 'users', uid, SOCIAL_ACCOUNTS_SUBCOLLECTION, accountId);
  let existingSnap;
  try {
    existingSnap = await getDoc(targetRef);
  } catch (err) {
    throw formatCommunityActionError(err, 'general');
  }

  if (!existingSnap.exists()) {
    throw new CommunityActionError('invalid-content', 'यह सोशल अकाउंट अब उपलब्ध नहीं है।');
  }

  const existingMapped = mapSocialAccountDoc(
    existingSnap.id,
    existingSnap.data() as Record<string, unknown>
  );
  if (!existingMapped) {
    throw new CommunityActionError('invalid-content', 'मौजूदा सोशल अकाउंट डेटा अमान्य है।');
  }

  const built = buildSocialAccountUpdatePayload(
    accountId,
    existingMapped.platform,
    updates
  );
  if (!built.valid) {
    throw new CommunityActionError('invalid-content', built.error);
  }

  const currentAccounts = options?.existingAccounts;
  if (currentAccounts) {
    const targetKey = getSocialAccountDedupeKey(
      built.sanitized.platform,
      built.sanitized.profileUrl,
      built.sanitized.username
    );
    const duplicate = currentAccounts.some(
      (acc) =>
        acc.id !== accountId &&
        getSocialAccountDedupeKey(acc.platform, acc.profileUrl, acc.username) === targetKey
    );
    if (duplicate) {
      throw new CommunityActionError('invalid-content', 'यह सोशल अकाउंट पहले से आपकी सूची में मौजूद है।');
    }
  }

  try {
    await updateDoc(targetRef, built.payload);
    return {
      ...built.sanitized,
      createdAt: existingMapped.createdAt,
      updatedAt: Date.now()
    };
  } catch (err) {
    throw formatCommunityActionError(err, 'general');
  }
}

export async function deleteSocialAccountInFirestore(
  uid: string,
  accountId: string,
  options?: {
    db?: Firestore | null;
  }
): Promise<void> {
  if (!uid) {
    throw new CommunityActionError('auth-expired', 'कृपया पहले Google Sign-In करें।');
  }
  const db = getEffectiveDb(options?.db);
  if (!db) {
    throw new CommunityActionError(
      'network-failure',
      'कम्युनिटी सेवा अभी उपलब्ध नहीं है। कृपया कुछ समय बाद पुनः प्रयास करें।'
    );
  }

  try {
    const accountRef = doc(db, 'users', uid, SOCIAL_ACCOUNTS_SUBCOLLECTION, accountId);
    const quotaRef = doc(db, 'users', uid, SOCIAL_QUOTA_COLLECTION, SOCIAL_QUOTA_DOC_ID);

    await runTransaction(db, async (tx) => {
      // Read both target account and quota counter before any writes
      const accountSnap = await tx.get(accountRef);
      const quotaSnap = await tx.get(quotaRef);

      if (!accountSnap.exists()) {
        throw new CommunityActionError('invalid-content', 'यह सोशल अकाउंट अब उपलब्ध नहीं है।');
      }
      if (!quotaSnap.exists()) {
        throw new CommunityActionError(
          'permission-denied',
          'अकाउंट कोटा रिकॉर्ड उपलब्ध नहीं है। सुरक्षित रूप से हटाया नहीं जा सका।'
        );
      }

      const rawCount = quotaSnap.data()?.count;
      if (!isValidQuotaCount(rawCount) || rawCount <= 0) {
        throw new CommunityActionError(
          'permission-denied',
          'अकाउंट कोटा रिकॉर्ड अमान्य है। कृपया सहायता से संपर्क करें।'
        );
      }

      tx.delete(accountRef);
      tx.update(quotaRef, {
        count: rawCount - 1,
        lastOp: 'delete',
        lastAccountId: accountId,
        updatedAt: serverTimestamp()
      });
    });
  } catch (err) {
    if (err instanceof CommunityActionError) {
      throw err;
    }
    throw formatCommunityActionError(err, 'general');
  }
}

export async function syncLegacySocialLinksToUserDoc(
  uid: string,
  accounts: SocialAccountEntry[],
  options?: {
    db?: Firestore | null;
  }
): Promise<SocialLinks> {
  const legacyLinks = buildLegacySocialLinksFromAccounts(accounts);
  const db = getEffectiveDb(options?.db);
  if (!db || !uid) return legacyLinks;
  try {
    await updateDoc(doc(db, 'users', uid), {
      socialLinks: legacyLinks,
      updatedAt: serverTimestamp()
    });
  } catch (err) {
    throw formatCommunityActionError(err, 'general');
  }
  return legacyLinks;
}

export function readLocalCachedSocialAccounts(
  uid: string | null,
  storage?: StorageLike | null
): SocialAccountEntry[] {
  if (!uid) return [];
  const store = getSafeBrowserStorage(storage);
  if (!store) return [];
  try {
    const raw = store.getItem(`${SOCIAL_ACCOUNTS_STORAGE_PREFIX}${uid}`);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    const byKey = new Map<string, SocialAccountEntry>();
    for (const item of parsed.slice(0, MAX_SOCIAL_ACCOUNTS)) {
      const clean = sanitizeSocialAccountEntry(item as Partial<SocialAccountEntry>);
      if (!clean) continue;
      const key = getSocialAccountDedupeKey(clean.platform, clean.profileUrl, clean.username);
      if (!byKey.has(key)) {
        byKey.set(key, clean);
      }
    }
    return Array.from(byKey.values());
  } catch {
    return [];
  }
}

export function mergeSocialAccountsSources(params: {
  uid: string | null;
  firestoreAccounts?: SocialAccountEntry[] | null;
  legacySocialLinks?: Partial<SocialLinks> | null;
  isCurrentOwner: boolean;
  includeLocalCache?: boolean;
  storage?: StorageLike | null;
}): {
  merged: SocialAccountEntry[];
  syncedKeys: Set<string>;
  localOnlyPending: SocialAccountEntry[];
} {
  const syncedKeys = new Set<string>();
  const byKey = new Map<string, SocialAccountEntry>();

  const pushUnique = (entry: SocialAccountEntry | null, isSynced: boolean) => {
    if (!entry) return;
    const key = getSocialAccountDedupeKey(entry.platform, entry.profileUrl, entry.username);
    if (isSynced) syncedKeys.add(key);
    if (!byKey.has(key)) {
      byKey.set(key, entry);
    }
  };

  // 1. Canonical Firestore subcollection accounts
  const firestoreList = Array.isArray(params.firestoreAccounts) ? params.firestoreAccounts : [];
  firestoreList.forEach((acc) => pushUnique(sanitizeSocialAccountEntry(acc), true));

  // 2. Legacy 4 fields from users/{uid}.socialLinks (always public)
  const legacyEntries = buildAccountsFromLegacySocialLinks(params.legacySocialLinks);
  legacyEntries.forEach((acc) => pushUnique(acc, true));

  // 3. Owner-only local cache (never shown to public visitors, never cleared automatically)
  const localOnlyPending: SocialAccountEntry[] = [];
  if (params.uid && params.isCurrentOwner && params.includeLocalCache !== false) {
    const localEntries = readLocalCachedSocialAccounts(params.uid, params.storage);
    for (const acc of localEntries) {
      const key = getSocialAccountDedupeKey(acc.platform, acc.profileUrl, acc.username);
      if (!syncedKeys.has(key)) {
        localOnlyPending.push(acc);
      }
      pushUnique(acc, false);
    }
  }

  return {
    merged: Array.from(byKey.values()).slice(0, MAX_SOCIAL_ACCOUNTS),
    syncedKeys,
    localOnlyPending
  };
}

export interface SocialMigrationResult {
  migratedCount: number;
  skippedDuplicateCount: number;
  skippedOverLimitCount: number;
  failed: Array<{ id: string; platform: string; error: string }>;
  verified: boolean;
  clearedLocalCache: boolean;
  accounts: SocialAccountEntry[];
}

/**
 * Explicit, user-confirmed migration from per-UID localStorage cache to
 * users/{uid}/socialAccounts/{accountId}.
 *
 * SAFETY: Never removes localStorage unless EVERY local account is confirmed
 * present in Firestore on post-write verification readback and 0 writes failed.
 */
export async function migrateLocalSocialAccountsToFirestore(
  uid: string,
  options?: {
    db?: Firestore | null;
    storage?: StorageLike | null;
    syncLegacyUserDoc?: boolean;
  }
): Promise<SocialMigrationResult> {
  if (!uid) {
    throw new CommunityActionError('auth-expired', 'Migration से पहले Google Sign-In आवश्यक है।');
  }
  const db = getEffectiveDb(options?.db);
  if (!db) {
    throw new CommunityActionError(
      'network-failure',
      'कम्युनिटी सेवा अभी उपलब्ध नहीं है। आपका स्थानीय डेटा सुरक्षित रखा गया है।'
    );
  }

  const store = getSafeBrowserStorage(options?.storage);
  const localEntries = readLocalCachedSocialAccounts(uid, store);
  if (localEntries.length === 0) {
    const current = await fetchSocialAccountsFromFirestore(uid, { db });
    return {
      migratedCount: 0,
      skippedDuplicateCount: 0,
      skippedOverLimitCount: 0,
      failed: current.ok
        ? []
        : [{ id: 'fetch', platform: 'all', error: current.error?.message || 'Read failed' }],
      verified: current.ok,
      clearedLocalCache: false,
      accounts: current.accounts
    };
  }

  const initialRes = await fetchSocialAccountsFromFirestore(uid, {
    db,
    limitCount: SOCIAL_ACCOUNTS_QUERY_LIMIT
  });
  if (!initialRes.ok) {
    throw (
      initialRes.error ||
      new CommunityActionError(
        'network-failure',
        'मौजूदा Firestore खाते जाँचे नहीं जा सके। स्थानीय डेटा सुरक्षित रखा गया है।'
      )
    );
  }

  const knownAccounts = [...initialRes.accounts];
  const existingIds = new Set(initialRes.accounts.map((acc) => acc.id));
  const existingKeys = new Set(
    initialRes.accounts.map((acc) =>
      getSocialAccountDedupeKey(acc.platform, acc.profileUrl, acc.username)
    )
  );
  let totalCount = initialRes.accounts.length;
  let migratedCount = 0;
  let skippedDuplicateCount = 0;
  let skippedOverLimitCount = 0;
  const failed: Array<{ id: string; platform: string; error: string }> = [];
  const expectedKeys = new Set<string>();

  for (const localAcc of localEntries) {
    const key = getSocialAccountDedupeKey(localAcc.platform, localAcc.profileUrl, localAcc.username);
    if (existingKeys.has(key)) {
      skippedDuplicateCount += 1;
      expectedKeys.add(key);
      continue;
    }
    if (existingIds.has(localAcc.id)) {
      failed.push({
        id: localAcc.id,
        platform: localAcc.platform,
        error: 'यह सोशल अकाउंट ID पहले से किसी अन्य लिंक के साथ सहेजा जा चुका है।'
      });
      continue;
    }
    if (totalCount >= MAX_SOCIAL_ACCOUNTS) {
      skippedOverLimitCount += 1;
      continue;
    }

    try {
      const created = await createSocialAccountInFirestore(uid, localAcc, {
        db,
        existingAccounts: knownAccounts
      });
      knownAccounts.push(created);
      existingIds.add(created.id);
      existingKeys.add(key);
      expectedKeys.add(key);
      totalCount += 1;
      migratedCount += 1;
    } catch (err) {
      const formatted = formatCommunityActionError(err, 'general');
      failed.push({
        id: localAcc.id,
        platform: localAcc.platform,
        error: formatted.message
      });
    }
  }

  // Post-migration verification readback from Firestore
  const verifyRes = await fetchSocialAccountsFromFirestore(uid, {
    db,
    limitCount: SOCIAL_ACCOUNTS_QUERY_LIMIT
  });
  const verifiedKeys = new Set(
    verifyRes.accounts.map((acc) =>
      getSocialAccountDedupeKey(acc.platform, acc.profileUrl, acc.username)
    )
  );
  const allExpectedConfirmed =
    verifyRes.ok && Array.from(expectedKeys).every((key) => verifiedKeys.has(key));

  const verified =
    failed.length === 0 && skippedOverLimitCount === 0 && allExpectedConfirmed;

  if (options?.syncLegacyUserDoc !== false && migratedCount > 0 && verifyRes.ok) {
    try {
      await syncLegacySocialLinksToUserDoc(uid, verifyRes.accounts, { db });
    } catch {
      // Non-fatal: subcollection data is safely stored; legacy fields can sync on next profile save
    }
  }

  let clearedLocalCache = false;
  if (verified && store) {
    try {
      store.removeItem(`${SOCIAL_ACCOUNTS_STORAGE_PREFIX}${uid}`);
      clearedLocalCache = true;
    } catch {
      clearedLocalCache = false;
    }
  }

  return {
    migratedCount,
    skippedDuplicateCount,
    skippedOverLimitCount,
    failed,
    verified,
    clearedLocalCache,
    accounts: verifyRes.ok ? verifyRes.accounts : initialRes.accounts
  };
}
