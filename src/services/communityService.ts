import {
  GoogleAuthProvider,
  User,
  onAuthStateChanged,
  signInWithPopup,
  signInWithRedirect,
  signOut
} from 'firebase/auth';
import {
  DocumentSnapshot,
  QueryDocumentSnapshot,
  addDoc,
  collection,
  deleteDoc,
  doc,
  getCountFromServer,
  getDoc,
  getDocs,
  increment,
  limit,
  orderBy,
  query,
  runTransaction,
  serverTimestamp,
  setDoc,
  startAfter,
  updateDoc,
  where,
  writeBatch
} from 'firebase/firestore';
import {
  CommunityCategoryId,
  CommunityComment,
  CommunityFollow,
  CommunityFollowListResult,
  CommunityPost,
  CommunityPostStats,
  CommunityPostStatus,
  CommunityReport,
  CommunityTextColor,
  CommunityUserFollowStats,
  CommunityUserProfile,
  SocialLinks
} from '../types/community';
import {
  checkClientActionCooldown,
  isProfileComplete,
  normalizeUsername,
  validateOptionalHttpsImageUrls,
  validateOptionalHttpsUrl,
  validateSocialLinks,
  validateUsername
} from '../utils/communitySafeUtils';
import {
  CommunityActionError,
  formatCommunityActionError,
  isAuthOrPermissionError
} from '../utils/communityErrorHelpers';
import { validateProfilePhotoFileContent } from '../utils/profilePhotoHelpers';
import {
  AdminSessionMemoryCache,
  GoogleSignInOutcome,
  formatFirebaseAuthError,
  performGoogleSignInWithFallback
} from '../utils/communityAuthHelpers';
import {
  consumeGoogleRedirectResult,
  ensureFirebaseAuthPersistence,
  getFirebaseAppInstance,
  getFirebaseAuthInstance,
  getFirestoreDbInstance,
  isFirebaseStorageConfigured,
  resetGoogleRedirectResultCache
} from './firebaseClient';
import { sanitizeSocialAccountsList } from './socialAccountsService';

const CACHE_TTL_MS = 60_000;
const PROFILE_CACHE_TTL_MS = 180_000;
const SERVER_POST_COOLDOWN_SECONDS = 30;

interface CacheEntry<T> {
  value: T;
  ts: number;
}

const userProfileCache = new Map<string, CacheEntry<CommunityUserProfile | null>>();
const usernameToUidCache = new Map<string, CacheEntry<string | null>>();
const commentsCountCache = new Map<string, CacheEntry<number>>();
const myLikedPostsCache = new Map<string, CacheEntry<Set<string>>>();
const adminSessionCache = new AdminSessionMemoryCache(5 * 60_000);

function isFresh<T>(entry: CacheEntry<T> | undefined, ttlMs: number): entry is CacheEntry<T> {
  return Boolean(entry && Date.now() - entry.ts < ttlMs);
}

function toMillis(val: unknown): number {
  if (typeof val === 'number' && Number.isFinite(val)) return val;
  if (
    val &&
    typeof val === 'object' &&
    'toMillis' in val &&
    typeof (val as { toMillis?: unknown }).toMillis === 'function'
  ) {
    return (val as { toMillis: () => number }).toMillis();
  }
  return 0;
}

function requireDb() {
  const db = getFirestoreDbInstance();
  if (!db) {
    console.warn('[SAINIWALAA Community] Firestore instance unavailable (missing Firebase Web configuration).');
    throw new CommunityActionError(
      'network-failure',
      'कम्युनिटी सेवा अभी उपलब्ध नहीं है। कृपया कुछ समय बाद पुनः प्रयास करें।'
    );
  }
  return db;
}

function requireAuth() {
  const auth = getFirebaseAuthInstance();
  if (!auth) {
    console.warn('[SAINIWALAA Community] Firebase Auth instance unavailable (missing Firebase Web configuration).');
    throw new CommunityActionError(
      'auth-expired',
      'कम्युनिटी सेवा अभी उपलब्ध नहीं है। कृपया कुछ समय बाद पुनः प्रयास करें।'
    );
  }
  return auth;
}

async function ensureFreshUidSession(expectedUid: string): Promise<string> {
  const auth = getFirebaseAuthInstance();
  const user = auth?.currentUser;
  if (!user || !user.uid || user.uid !== expectedUid) {
    throw new CommunityActionError(
      'auth-expired',
      'आपका लॉगिन सेशन सक्रिय नहीं है। कृपया दोबारा Google Sign-In करें।'
    );
  }
  try {
    if (typeof user.getIdToken === 'function') {
      await user.getIdToken(false);
    }
  } catch (err) {
    throw formatCommunityActionError(err, 'general');
  }
  return user.uid;
}

function mapUserDoc(snap: DocumentSnapshot): CommunityUserProfile | null {
  if (!snap.exists()) return null;
  const d = snap.data() || {};
  const sanitizedSocialAccounts = sanitizeSocialAccountsList(d.socialAccounts);
  return {
    uid: String(d.uid || snap.id),
    username: String(d.username || ''),
    displayName: String(d.displayName || ''),
    bio: String(d.bio || ''),
    city: String(d.city || ''),
    avatarUrl: String(d.avatarUrl || ''),
    socialLinks: {
      instagram: String(d.socialLinks?.instagram || ''),
      facebook: String(d.socialLinks?.facebook || ''),
      youtube: String(d.socialLinks?.youtube || ''),
      website: String(d.socialLinks?.website || '')
    },
    ...(sanitizedSocialAccounts.length > 0 ? { socialAccounts: sanitizedSocialAccounts } : {}),
    createdAt: toMillis(d.createdAt),
    updatedAt: toMillis(d.updatedAt)
  };
}

function mapPostDoc(snap: DocumentSnapshot): CommunityPost | null {
  if (!snap.exists()) return null;
  const d = snap.data() || {};
  return {
    id: snap.id,
    authorUid: String(d.authorUid || ''),
    authorUsername: String(d.authorUsername || ''),
    authorDisplayName: String(d.authorDisplayName || ''),
    authorAvatarUrl: String(d.authorAvatarUrl || ''),
    title: String(d.title || ''),
    body: String(d.body || ''),
    category: (d.category || 'general') as CommunityCategoryId,
    rating: typeof d.rating === 'number' ? d.rating : null,
    textColor: (d.textColor || 'default') as CommunityTextColor,
    externalLink: String(d.externalLink || ''),
    externalLinkLabel: String(d.externalLinkLabel || ''),
    imageUrls: Array.isArray(d.imageUrls) ? d.imageUrls.map(String).slice(0, 2) : [],
    tags: Array.isArray(d.tags) ? d.tags.map(String) : [],
    likesCount: typeof d.likesCount === 'number' ? Math.max(0, d.likesCount) : 0,
    status: (d.status || 'approved') as CommunityPostStatus,
    moderatedBy: d.moderatedBy ? String(d.moderatedBy) : undefined,
    moderatedAt: d.moderatedAt ? toMillis(d.moderatedAt) : null,
    moderationNote: d.moderationNote ? String(d.moderationNote) : undefined,
    createdAt: toMillis(d.createdAt),
    updatedAt: toMillis(d.updatedAt)
  };
}

function mapCommentDoc(snap: DocumentSnapshot): CommunityComment | null {
  if (!snap.exists()) return null;
  const d = snap.data() || {};
  return {
    id: snap.id,
    postId: String(d.postId || ''),
    parentId: d.parentId ? String(d.parentId) : null,
    authorUid: String(d.authorUid || ''),
    authorUsername: String(d.authorUsername || ''),
    authorDisplayName: String(d.authorDisplayName || ''),
    authorAvatarUrl: String(d.authorAvatarUrl || ''),
    body: String(d.body || ''),
    textColor: (d.textColor || 'default') as CommunityTextColor,
    externalLink: String(d.externalLink || ''),
    rating: typeof d.rating === 'number' ? d.rating : null,
    createdAt: toMillis(d.createdAt),
    updatedAt: toMillis(d.updatedAt)
  };
}

export function getAuthSnapshotSync(): {
  user: User | null;
  cachedProfile: CommunityUserProfile | null;
  cachedIsAdmin: boolean;
} {
  const auth = getFirebaseAuthInstance();
  const user = auth?.currentUser || null;
  if (!user) {
    return { user: null, cachedProfile: null, cachedIsAdmin: false };
  }
  const prof = userProfileCache.get(user.uid)?.value ?? null;
  const cachedIsAdmin = adminSessionCache.peek(user.uid);
  return { user, cachedProfile: prof, cachedIsAdmin };
}

export function subscribeCommunityAuth(
  callback: (user: User | null, redirectError?: string | null) => void
): () => void {
  const auth = getFirebaseAuthInstance();
  if (!auth) {
    callback(null, null);
    return () => {};
  }

  let active = true;
  let unsubscribe = () => {};

  const bootstrap = async () => {
    let redirectError: string | null = null;
    try {
      await ensureFirebaseAuthPersistence(auth);
      await consumeGoogleRedirectResult(auth);
    } catch (err) {
      const formatted = formatFirebaseAuthError(err);
      if (!formatted.isUserCancelled) {
        redirectError = formatted.message;
      }
    }

    if (!active) return;

    let firstEmission = true;
    unsubscribe = onAuthStateChanged(auth, (user) => {
      if (!active) return;
      const errToDeliver = firstEmission ? redirectError : null;
      firstEmission = false;
      callback(user, errToDeliver);
    });
  };

  void bootstrap();

  return () => {
    active = false;
    unsubscribe();
  };
}

export async function signInWithGoogleCommunity(): Promise<GoogleSignInOutcome> {
  const auth = requireAuth();
  const provider = new GoogleAuthProvider();
  provider.setCustomParameters({ prompt: 'select_account' });
  resetGoogleRedirectResultCache();
  return performGoogleSignInWithFallback({
    auth,
    provider,
    ensurePersistence: ensureFirebaseAuthPersistence,
    signInWithPopup,
    signInWithRedirect
  });
}

export async function signOutCommunity(): Promise<void> {
  const auth = getFirebaseAuthInstance();
  myLikedPostsCache.clear();
  adminSessionCache.clear();
  resetGoogleRedirectResultCache();
  if (auth) {
    await signOut(auth);
  }
}

export async function checkIsCommunityAdmin(uid: string, forceRefresh = false): Promise<boolean> {
  if (!uid) return false;
  if (!forceRefresh) {
    const fresh = adminSessionCache.getFresh(uid);
    if (fresh !== null) return fresh;
  }

  const db = getFirestoreDbInstance();
  if (!db) return adminSessionCache.peek(uid);
  try {
    const snap = await getDoc(doc(db, 'admins', uid));
    const verified = snap.exists();
    adminSessionCache.set(uid, verified);
    return verified;
  } catch (err) {
    if (isAuthOrPermissionError(err)) {
      adminSessionCache.set(uid, false);
      return false;
    }
    // Preserve verified in-memory admin session on transient offline/network error
    return adminSessionCache.peek(uid);
  }
}

export async function fetchUserProfileByUid(uid: string): Promise<CommunityUserProfile | null> {
  if (!uid) return null;
  const cached = userProfileCache.get(uid);
  if (isFresh(cached, PROFILE_CACHE_TTL_MS)) {
    return cached.value;
  }
  const db = getFirestoreDbInstance();
  if (!db) return null;
  const snap = await getDoc(doc(db, 'users', uid));
  const profile = mapUserDoc(snap);
  userProfileCache.set(uid, { value: profile, ts: Date.now() });
  if (profile) {
    usernameToUidCache.set(profile.username, { value: profile.uid, ts: Date.now() });
  }
  return profile;
}

export async function fetchUserProfilesBatch(
  uids: string[]
): Promise<Record<string, CommunityUserProfile | null>> {
  const result: Record<string, CommunityUserProfile | null> = {};
  const unique = Array.from(new Set(uids.filter(Boolean)));
  const missing: string[] = [];

  for (const uid of unique) {
    const cached = userProfileCache.get(uid);
    if (isFresh(cached, PROFILE_CACHE_TTL_MS)) {
      result[uid] = cached.value;
    } else {
      missing.push(uid);
    }
  }

  if (missing.length > 0) {
    const fetched = await Promise.all(missing.map(async uid => [uid, await fetchUserProfileByUid(uid)] as const));
    fetched.forEach(([uid, prof]) => {
      result[uid] = prof;
    });
  }

  return result;
}

export async function checkUsernameAvailability(rawUsername: string): Promise<{
  valid: boolean;
  available: boolean | null;
  normalized: string;
  error?: string;
}> {
  const check = validateUsername(rawUsername);
  if (!check.valid) {
    return {
      valid: false,
      available: false,
      normalized: check.normalized,
      error: check.error
    };
  }

  const cachedUidEntry = usernameToUidCache.get(check.normalized);
  if (isFresh(cachedUidEntry, PROFILE_CACHE_TTL_MS)) {
    const taken = Boolean(cachedUidEntry.value);
    return {
      valid: true,
      available: !taken,
      normalized: check.normalized,
      error: taken
        ? `@${check.normalized} पहले से किसी सदस्य द्वारा लिया जा चुका है।`
        : undefined
    };
  }

  const db = getFirestoreDbInstance();
  if (!db) {
    return {
      valid: true,
      available: null,
      normalized: check.normalized
    };
  }

  try {
    const usernameSnap = await getDoc(doc(db, 'usernames', check.normalized));
    const taken = usernameSnap.exists();
    const uid = taken ? String(usernameSnap.data()?.uid || '') || check.normalized : null;
    usernameToUidCache.set(check.normalized, { value: uid, ts: Date.now() });
    return {
      valid: true,
      available: !taken,
      normalized: check.normalized,
      error: taken
        ? `@${check.normalized} पहले से किसी सदस्य द्वारा लिया जा चुका है।`
        : undefined
    };
  } catch (err) {
    return {
      valid: true,
      available: null,
      normalized: check.normalized,
      error: formatCommunityActionError(err, 'general').message
    };
  }
}

export async function uploadMyProfilePhoto(
  uid: string,
  file: File,
  onProgress?: (percent: number) => void,
  signal?: AbortSignal
): Promise<string> {
  const verifiedUid = await ensureFreshUidSession(uid);
  const contentCheck = await validateProfilePhotoFileContent(file);
  if (!contentCheck.valid || !contentCheck.mimeType) {
    throw new CommunityActionError(
      'invalid-content',
      contentCheck.error || 'कृपया मान्य JPG, PNG या WebP फ़ोटो चुनें (अधिकतम 2 MB)।'
    );
  }

  if (!isFirebaseStorageConfigured()) {
    console.warn('[SAINIWALAA Community] Profile photo upload skipped: VITE_FIREBASE_STORAGE_BUCKET is not configured.');
    throw new CommunityActionError(
      'permission-denied',
      'प्रोफ़ाइल फ़ोटो अपलोड की सुविधा अभी उपलब्ध नहीं है। कृपया कुछ समय बाद पुनः प्रयास करें।'
    );
  }

  const app = getFirebaseAppInstance();
  if (!app) {
    console.warn('[SAINIWALAA Community] Profile photo upload skipped: Firebase App instance unavailable.');
    throw new CommunityActionError(
      'auth-expired',
      'कम्युनिटी सेवा अभी सक्रिय नहीं है। कृपया पेज रिफ्रेश करके पुनः प्रयास करें।'
    );
  }

  try {
    const { getStorage, ref, uploadBytesResumable, getDownloadURL } = await import('firebase/storage');
    const storage = getStorage(app);
    const ext = contentCheck.mimeType === 'image/png'
      ? 'png'
      : contentCheck.mimeType === 'image/webp'
        ? 'webp'
        : 'jpg';
    const objectRef = ref(storage, `avatars/${verifiedUid}/profile_${Date.now()}.${ext}`);

    return await new Promise<string>((resolve, reject) => {
      const task = uploadBytesResumable(objectRef, file, {
        contentType: contentCheck.mimeType,
        cacheControl: 'public,max-age=86400'
      });

      const handleAbort = () => {
        task.cancel();
        reject(new CommunityActionError('unknown', 'फ़ोटो अपलोड रद्द कर दिया गया।'));
      };
      if (signal) {
        if (signal.aborted) {
          handleAbort();
          return;
        }
        signal.addEventListener('abort', handleAbort, { once: true });
      }

      task.on(
        'state_changed',
        (snapshot) => {
          if (onProgress && snapshot.totalBytes > 0) {
            onProgress(Math.round((snapshot.bytesTransferred / snapshot.totalBytes) * 100));
          }
        },
        (uploadErr) => {
          signal?.removeEventListener('abort', handleAbort);
          reject(formatCommunityActionError(uploadErr, 'general'));
        },
        async () => {
          signal?.removeEventListener('abort', handleAbort);
          try {
            const url = await getDownloadURL(task.snapshot.ref);
            resolve(url);
          } catch (urlErr) {
            reject(formatCommunityActionError(urlErr, 'general'));
          }
        }
      );
    });
  } catch (err) {
    throw formatCommunityActionError(err, 'general');
  }
}

export async function fetchUserProfileByUsername(rawUsername: string): Promise<CommunityUserProfile | null> {
  const normalized = normalizeUsername(rawUsername);
  if (!normalized) return null;
  const db = getFirestoreDbInstance();
  if (!db) return null;

  try {
    const cachedUidEntry = usernameToUidCache.get(normalized);
    if (isFresh(cachedUidEntry, PROFILE_CACHE_TTL_MS)) {
      return cachedUidEntry.value ? fetchUserProfileByUid(cachedUidEntry.value) : null;
    }

    const usernameSnap = await getDoc(doc(db, 'usernames', normalized));
    if (!usernameSnap.exists()) {
      usernameToUidCache.set(normalized, { value: null, ts: Date.now() });
      return null;
    }
    const targetUid = String(usernameSnap.data()?.uid || '');
    usernameToUidCache.set(normalized, { value: targetUid || null, ts: Date.now() });
    if (!targetUid) return null;

    return await fetchUserProfileByUid(targetUid);
  } catch (err) {
    throw formatCommunityActionError(err, 'load-profile');
  }
}

export async function createUserProfileAtomic(input: {
  uid: string;
  username: string;
  displayName: string;
  bio: string;
  city: string;
  avatarUrl: string;
  socialLinks: SocialLinks;
}): Promise<CommunityUserProfile> {
  const db = requireDb();
  const verifiedUid = await ensureFreshUidSession(input.uid);

  const unameCheck = validateUsername(input.username);
  if (!unameCheck.valid) {
    throw new CommunityActionError('invalid-content', unameCheck.error || 'अमान्य Username');
  }

  const cleanDisplayName = input.displayName.trim();
  if (cleanDisplayName.length < 2 || cleanDisplayName.length > 50) {
    throw new CommunityActionError('invalid-content', 'Display Name 2 से 50 अक्षरों का होना चाहिए।');
  }

  const avatarRes = validateOptionalHttpsUrl(input.avatarUrl, 500);
  if (!avatarRes.valid) {
    throw new CommunityActionError('invalid-content', `Profile Photo URL: ${avatarRes.error}`);
  }

  const socialRes = validateSocialLinks(input.socialLinks);
  if (!socialRes.valid) {
    throw new CommunityActionError('invalid-content', socialRes.error || 'अमान्य Social Link');
  }

  const cleanBio = input.bio.trim().slice(0, 280);
  const cleanCity = input.city.trim().slice(0, 60);
  const localNow = Date.now();

  const userRef = doc(db, 'users', verifiedUid);
  const unameRef = doc(db, 'usernames', unameCheck.normalized);

  const profileData: CommunityUserProfile = {
    uid: verifiedUid,
    username: unameCheck.normalized,
    displayName: cleanDisplayName,
    bio: cleanBio,
    city: cleanCity,
    avatarUrl: avatarRes.url,
    socialLinks: socialRes.sanitized,
    createdAt: localNow,
    updatedAt: localNow
  };

  try {
    await runTransaction(db, async (tx) => {
      const existingUname = await tx.get(unameRef);
      if (existingUname.exists()) {
        throw new CommunityActionError(
          'invalid-content',
          `@${unameCheck.normalized} पहले से किसी सदस्य द्वारा लिया जा चुका है। कृपया दूसरा Username चुनें।`
        );
      }
      const existingUser = await tx.get(userRef);
      if (existingUser.exists()) {
        throw new CommunityActionError('invalid-content', 'आपकी प्रोफ़ाइल पहले से बनी हुई है।');
      }
      tx.set(unameRef, {
        uid: verifiedUid,
        username: unameCheck.normalized,
        createdAt: serverTimestamp()
      });
      tx.set(userRef, {
        ...profileData,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp()
      });
    });
  } catch (err) {
    throw formatCommunityActionError(err, 'general');
  }

  userProfileCache.set(verifiedUid, { value: profileData, ts: Date.now() });
  usernameToUidCache.set(profileData.username, { value: verifiedUid, ts: Date.now() });
  return profileData;
}

export async function updateMyUserProfile(
  uid: string,
  updates: {
    displayName: string;
    bio: string;
    city: string;
    avatarUrl: string;
    socialLinks: SocialLinks;
  }
): Promise<{
  displayName: string;
  bio: string;
  city: string;
  avatarUrl: string;
  socialLinks: SocialLinks;
}> {
  const db = requireDb();
  const verifiedUid = await ensureFreshUidSession(uid);

  const cleanDisplayName = updates.displayName.trim();
  if (cleanDisplayName.length < 2 || cleanDisplayName.length > 50) {
    throw new CommunityActionError('invalid-content', 'Display Name 2 से 50 अक्षरों का होना चाहिए।');
  }

  const avatarRes = validateOptionalHttpsUrl(updates.avatarUrl, 500);
  if (!avatarRes.valid) {
    throw new CommunityActionError('invalid-content', `Profile Photo URL: ${avatarRes.error}`);
  }

  const socialRes = validateSocialLinks(updates.socialLinks);
  if (!socialRes.valid) {
    throw new CommunityActionError('invalid-content', socialRes.error || 'अमान्य Social Link');
  }

  const cleanBio = updates.bio.trim().slice(0, 280);
  const cleanCity = updates.city.trim().slice(0, 60);

  try {
    await updateDoc(doc(db, 'users', verifiedUid), {
      displayName: cleanDisplayName,
      bio: cleanBio,
      city: cleanCity,
      avatarUrl: avatarRes.url,
      socialLinks: socialRes.sanitized,
      updatedAt: serverTimestamp()
    });
  } catch (err) {
    throw formatCommunityActionError(err, 'general');
  }
  userProfileCache.delete(verifiedUid);

  return {
    displayName: cleanDisplayName,
    bio: cleanBio,
    city: cleanCity,
    avatarUrl: avatarRes.url,
    socialLinks: socialRes.sanitized
  };
}

export async function fetchCommunityMembers(limitCount = 30): Promise<CommunityUserProfile[]> {
  const db = getFirestoreDbInstance();
  if (!db) return [];
  try {
    const q = query(collection(db, 'users'), orderBy('createdAt', 'desc'), limit(limitCount));
    const snap = await getDocs(q);
    const list = snap.docs.map(mapUserDoc).filter((u): u is CommunityUserProfile => Boolean(u));
    const now = Date.now();
    list.forEach(u => {
      userProfileCache.set(u.uid, { value: u, ts: now });
      usernameToUidCache.set(u.username, { value: u.uid, ts: now });
    });
    return list;
  } catch (err) {
    throw formatCommunityActionError(err, 'load-feed');
  }
}

function validatePostFields(input: {
  title: string;
  body: string;
  category: CommunityCategoryId;
  rating: number | null;
  textColor: CommunityTextColor;
  externalLink: string;
  externalLinkLabel: string;
  imageUrls?: string[];
  tags: string[];
}) {
  const title = input.title.trim();
  const body = input.body.trim();
  if (title.length < 4 || title.length > 140) {
    throw new CommunityActionError('invalid-content', 'पोस्ट का शीर्षक 4 से 140 अक्षरों का होना चाहिए।');
  }
  if (body.length < 8 || body.length > 3000) {
    throw new CommunityActionError('invalid-content', 'पोस्ट का विवरण 8 से 3000 अक्षरों का होना चाहिए।');
  }

  const linkRes = validateOptionalHttpsUrl(input.externalLink, 400);
  if (!linkRes.valid) {
    throw new CommunityActionError('invalid-content', `Reference Link: ${linkRes.error}`);
  }

  const imagesRes = validateOptionalHttpsImageUrls(input.imageUrls || [], 2, 500);
  if (!imagesRes.valid) {
    throw new CommunityActionError('invalid-content', imagesRes.error || 'अमान्य इमेज URL');
  }

  const cleanTags = input.tags
    .map(t => t.trim().replace(/^#/, '').slice(0, 24))
    .filter(Boolean)
    .slice(0, 5);

  const rating =
    typeof input.rating === 'number' && input.rating >= 1 && input.rating <= 5
      ? Math.round(input.rating)
      : null;

  return {
    title,
    body,
    category: input.category,
    rating,
    textColor: input.textColor || 'default',
    externalLink: linkRes.url,
    externalLinkLabel: linkRes.url ? input.externalLinkLabel.trim().slice(0, 60) : '',
    imageUrls: imagesRes.urls,
    tags: cleanTags
  };
}

export async function createCommunityPost(
  profile: CommunityUserProfile,
  input: {
    title: string;
    body: string;
    category: CommunityCategoryId;
    rating: number | null;
    textColor: CommunityTextColor;
    externalLink: string;
    externalLinkLabel: string;
    imageUrls?: string[];
    tags: string[];
  }
): Promise<CommunityPost> {
  const db = requireDb();
  const verifiedUid = await ensureFreshUidSession(profile.uid);
  const clean = validatePostFields(input);
  const localNow = Date.now();
  const userRef = doc(db, 'users', verifiedUid);
  const rateLimitRef = doc(db, 'userRateLimits', verifiedUid);
  const postRef = doc(collection(db, 'communityPosts'));
  let resolvedAuthor: CommunityUserProfile = profile;

  try {
    await runTransaction(db, async (tx) => {
      // Perform all Firestore reads BEFORE any writes in the transaction
      const [userSnap, rateSnap] = await Promise.all([
        tx.get(userRef),
        tx.get(rateLimitRef)
      ]);

      const canonicalProfile = mapUserDoc(userSnap);
      if (!canonicalProfile || !isProfileComplete(canonicalProfile)) {
        throw new CommunityActionError(
          'profile-incomplete',
          'कम्युनिटी में भाग लेने के लिए पहले अपनी प्रोफ़ाइल पूरी करें।'
        );
      }
      resolvedAuthor = canonicalProfile;

      if (rateSnap.exists()) {
        const prevMs = toMillis(rateSnap.data()?.lastPostAt);
        if (prevMs > 0) {
          const elapsedMs = Date.now() - prevMs;
          // Guard against device clock skew slightly behind server request.time
          if (elapsedMs > -120_000 && elapsedMs < SERVER_POST_COOLDOWN_SECONDS * 1000) {
            const remainingMs = SERVER_POST_COOLDOWN_SECONDS * 1000 - Math.max(0, elapsedMs);
            const waitSec = Math.max(
              1,
              Math.min(SERVER_POST_COOLDOWN_SECONDS, Math.ceil(remainingMs / 1000))
            );
            throw new CommunityActionError(
              'cooldown-active',
              `कृपया अगली पोस्ट से पहले ${waitSec} सेकंड प्रतीक्षा करें।`,
              waitSec
            );
          }
        }
        tx.update(rateLimitRef, {
          lastPostAt: serverTimestamp(),
          updatedAt: serverTimestamp()
        });
      } else {
        tx.set(rateLimitRef, {
          uid: canonicalProfile.uid,
          lastPostAt: serverTimestamp(),
          updatedAt: serverTimestamp()
        });
      }

      // Use fresh canonical author profile fields from users/{uid} so Firestore rules match reliably
      tx.set(postRef, {
        authorUid: canonicalProfile.uid,
        authorUsername: canonicalProfile.username,
        authorDisplayName: canonicalProfile.displayName,
        authorAvatarUrl: canonicalProfile.avatarUrl || '',
        ...clean,
        likesCount: 0,
        status: 'approved',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp()
      });
    });
  } catch (err) {
    throw formatCommunityActionError(err, 'create-post');
  }

  userProfileCache.set(resolvedAuthor.uid, { value: resolvedAuthor, ts: Date.now() });
  usernameToUidCache.set(resolvedAuthor.username, { value: resolvedAuthor.uid, ts: Date.now() });

  return {
    id: postRef.id,
    authorUid: resolvedAuthor.uid,
    authorUsername: resolvedAuthor.username,
    authorDisplayName: resolvedAuthor.displayName,
    authorAvatarUrl: resolvedAuthor.avatarUrl || '',
    ...clean,
    likesCount: 0,
    status: 'approved',
    createdAt: localNow,
    updatedAt: localNow
  };
}

export async function updateMyCommunityPost(
  postId: string,
  profile: CommunityUserProfile,
  input: {
    title: string;
    body: string;
    category: CommunityCategoryId;
    rating: number | null;
    textColor: CommunityTextColor;
    externalLink: string;
    externalLinkLabel: string;
    imageUrls?: string[];
    tags: string[];
  },
  existingPost?: CommunityPost | null
): Promise<CommunityPost> {
  const db = requireDb();
  const verifiedUid = await ensureFreshUidSession(profile.uid);
  const clean = validatePostFields(input);
  const preservedStatus: CommunityPostStatus = existingPost?.status || 'approved';
  let resolvedAuthor = profile;

  try {
    const userSnap = await getDoc(doc(db, 'users', verifiedUid));
    const canonicalProfile = mapUserDoc(userSnap);
    if (!canonicalProfile || !isProfileComplete(canonicalProfile)) {
      throw new CommunityActionError(
        'profile-incomplete',
        'कम्युनिटी में भाग लेने के लिए पहले अपनी प्रोफ़ाइल पूरी करें।'
      );
    }
    resolvedAuthor = canonicalProfile;
    userProfileCache.set(canonicalProfile.uid, { value: canonicalProfile, ts: Date.now() });

    // Preserve existing status & moderation metadata:
    // approved stays approved immediately; pending/rejected remain unapproved for admin review.
    await updateDoc(doc(db, 'communityPosts', postId), {
      authorDisplayName: canonicalProfile.displayName,
      authorAvatarUrl: canonicalProfile.avatarUrl || '',
      ...clean,
      updatedAt: serverTimestamp()
    });
  } catch (err) {
    throw formatCommunityActionError(err, 'edit-post');
  }

  const localNow = Date.now();
  return {
    id: postId,
    authorUid: resolvedAuthor.uid,
    authorUsername: resolvedAuthor.username,
    authorDisplayName: resolvedAuthor.displayName,
    authorAvatarUrl: resolvedAuthor.avatarUrl || '',
    ...clean,
    likesCount: existingPost?.likesCount ?? 0,
    status: preservedStatus,
    moderatedBy: existingPost?.moderatedBy,
    moderatedAt: existingPost?.moderatedAt,
    moderationNote: existingPost?.moderationNote,
    createdAt: existingPost?.createdAt || localNow,
    updatedAt: localNow
  };
}

export async function fetchApprovedPostsPage(options: {
  category?: CommunityCategoryId;
  limitCount?: number;
  cursor?: QueryDocumentSnapshot | null;
}): Promise<{
  posts: CommunityPost[];
  lastDoc: QueryDocumentSnapshot | null;
  hasMore: boolean;
}> {
  const db = getFirestoreDbInstance();
  if (!db) return { posts: [], lastDoc: null, hasMore: false };

  const pageSize = Math.min(Math.max(options.limitCount || 15, 1), 50);
  const constraints = [
    where('status', '==', 'approved'),
    ...(options.category ? [where('category', '==', options.category)] : []),
    orderBy('createdAt', 'desc'),
    ...(options.cursor ? [startAfter(options.cursor)] : []),
    limit(pageSize + 1)
  ];

  try {
    const snap = await getDocs(query(collection(db, 'communityPosts'), ...constraints));
    const hasMore = snap.docs.length > pageSize;
    const pageDocs = hasMore ? snap.docs.slice(0, pageSize) : snap.docs;
    const posts = pageDocs.map(mapPostDoc).filter((p): p is CommunityPost => Boolean(p));
    const lastDoc = pageDocs.length > 0 ? pageDocs[pageDocs.length - 1] : null;

    return { posts, lastDoc, hasMore };
  } catch (err) {
    throw formatCommunityActionError(err, 'load-feed');
  }
}

/**
 * Fetches approved posts authored ONLY by the UIDs the user follows.
 * Batches `in` queries in chunks of 10 so Firestore limits are respected and
 * returns 0 reads immediately when followingUids is empty.
 */
export async function fetchFollowingPosts(
  followingUids: string[],
  limitCount = 15
): Promise<CommunityPost[]> {
  const db = getFirestoreDbInstance();
  const cleanUids = Array.from(new Set(followingUids.filter(Boolean)));
  if (!db || cleanUids.length === 0) return [];

  const chunks: string[][] = [];
  for (let i = 0; i < cleanUids.length; i += 10) {
    chunks.push(cleanUids.slice(i, i + 10));
  }

  try {
    const snaps = await Promise.all(
      chunks.map(chunk =>
        getDocs(
          query(
            collection(db, 'communityPosts'),
            where('status', '==', 'approved'),
            where('authorUid', 'in', chunk),
            orderBy('createdAt', 'desc'),
            limit(limitCount)
          )
        )
      )
    );

    const byId = new Map<string, CommunityPost>();
    snaps.forEach(s => {
      s.docs.forEach(d => {
        const mapped = mapPostDoc(d);
        if (mapped) byId.set(mapped.id, mapped);
      });
    });

    return Array.from(byId.values())
      .sort((a, b) => b.createdAt - a.createdAt)
      .slice(0, limitCount);
  } catch (err) {
    throw formatCommunityActionError(err, 'load-feed');
  }
}

export async function fetchApprovedPostsByAuthor(
  authorUid: string,
  limitCount = 20
): Promise<CommunityPost[]> {
  const db = getFirestoreDbInstance();
  if (!db || !authorUid) return [];
  try {
    const q = query(
      collection(db, 'communityPosts'),
      where('status', '==', 'approved'),
      where('authorUid', '==', authorUid),
      orderBy('createdAt', 'desc'),
      limit(limitCount)
    );
    const snap = await getDocs(q);
    return snap.docs.map(mapPostDoc).filter((p): p is CommunityPost => Boolean(p));
  } catch (err) {
    throw formatCommunityActionError(err, 'load-profile');
  }
}

export async function fetchMyPosts(authorUid: string, limitCount = 25): Promise<CommunityPost[]> {
  const db = getFirestoreDbInstance();
  if (!db || !authorUid) return [];
  await ensureFreshUidSession(authorUid);
  try {
    const q = query(
      collection(db, 'communityPosts'),
      where('authorUid', '==', authorUid),
      orderBy('createdAt', 'desc'),
      limit(limitCount)
    );
    const snap = await getDocs(q);
    return snap.docs.map(mapPostDoc).filter((p): p is CommunityPost => Boolean(p));
  } catch (err) {
    throw formatCommunityActionError(err, 'load-feed');
  }
}

export async function fetchCommunityPostById(postId: string): Promise<CommunityPost | null> {
  const db = getFirestoreDbInstance();
  if (!db || !postId) return null;
  try {
    const snap = await getDoc(doc(db, 'communityPosts', postId));
    return mapPostDoc(snap);
  } catch (err) {
    throw formatCommunityActionError(err, 'load-post');
  }
}

export async function fetchPendingPostsForAdmin(limitCount = 30): Promise<CommunityPost[]> {
  const db = getFirestoreDbInstance();
  if (!db) return [];
  try {
    const q = query(
      collection(db, 'communityPosts'),
      where('status', '==', 'pending'),
      orderBy('createdAt', 'desc'),
      limit(limitCount)
    );
    const snap = await getDocs(q);
    return snap.docs.map(mapPostDoc).filter((p): p is CommunityPost => Boolean(p));
  } catch (err) {
    throw formatCommunityActionError(err, 'admin');
  }
}

export async function moderateCommunityPost(
  postId: string,
  adminUid: string,
  status: CommunityPostStatus,
  moderationNote = ''
): Promise<void> {
  const db = requireDb();
  const verifiedUid = await ensureFreshUidSession(adminUid);
  try {
    await updateDoc(doc(db, 'communityPosts', postId), {
      status,
      moderatedBy: verifiedUid,
      moderatedAt: serverTimestamp(),
      moderationNote: moderationNote.trim().slice(0, 240),
      updatedAt: serverTimestamp()
    });
  } catch (err) {
    throw formatCommunityActionError(err, 'admin');
  }
}

export async function deleteCommunityPost(postId: string): Promise<void> {
  const db = requireDb();
  const auth = getFirebaseAuthInstance();
  if (!auth?.currentUser?.uid) {
    throw new CommunityActionError(
      'auth-expired',
      'पोस्ट हटाने के लिए Google Sign-In सक्रिय होना आवश्यक है।'
    );
  }
  try {
    await deleteDoc(doc(db, 'communityPosts', postId));
    commentsCountCache.delete(postId);
  } catch (err) {
    throw formatCommunityActionError(err, 'delete-post');
  }
}

export async function fetchCommentsForPost(
  postId: string,
  limitCount = 60
): Promise<CommunityComment[]> {
  const db = getFirestoreDbInstance();
  if (!db || !postId) return [];
  try {
    const q = query(
      collection(db, 'comments'),
      where('postId', '==', postId),
      orderBy('createdAt', 'asc'),
      limit(limitCount)
    );
    const snap = await getDocs(q);
    const list = snap.docs.map(mapCommentDoc).filter((c): c is CommunityComment => Boolean(c));
    if (list.length < limitCount) {
      commentsCountCache.set(postId, { value: list.length, ts: Date.now() });
    }
    return list;
  } catch (err) {
    throw formatCommunityActionError(err, 'load-post');
  }
}

export async function createCommunityComment(
  profile: CommunityUserProfile,
  input: {
    postId: string;
    parentId?: string | null;
    body: string;
    textColor?: CommunityTextColor;
    externalLink?: string;
    rating?: number | null;
  }
): Promise<CommunityComment> {
  const db = requireDb();
  const verifiedUid = await ensureFreshUidSession(profile.uid);
  const cooldown = checkClientActionCooldown('create_comment', 4000);
  if (!cooldown.allowed) {
    throw new CommunityActionError(
      'cooldown-active',
      `कृपया अगले कमेंट से पहले ${cooldown.waitSeconds} सेकंड प्रतीक्षा करें।`,
      cooldown.waitSeconds
    );
  }

  const body = input.body.trim();
  if (body.length < 2 || body.length > 1200) {
    throw new CommunityActionError('invalid-content', 'कमेंट 2 से 1200 अक्षरों का होना चाहिए।');
  }

  const linkRes = validateOptionalHttpsUrl(input.externalLink || '', 300);
  if (!linkRes.valid) {
    throw new CommunityActionError('invalid-content', `Link: ${linkRes.error}`);
  }

  const rating =
    typeof input.rating === 'number' && input.rating >= 1 && input.rating <= 5
      ? Math.round(input.rating)
      : null;

  const localNow = Date.now();
  let resolvedAuthor = profile;

  try {
    const userSnap = await getDoc(doc(db, 'users', verifiedUid));
    const canonicalProfile = mapUserDoc(userSnap);
    if (!canonicalProfile || !isProfileComplete(canonicalProfile)) {
      throw new CommunityActionError(
        'profile-incomplete',
        'कम्युनिटी में भाग लेने के लिए पहले अपनी प्रोफ़ाइल पूरी करें।'
      );
    }
    resolvedAuthor = canonicalProfile;
    userProfileCache.set(canonicalProfile.uid, { value: canonicalProfile, ts: Date.now() });

    const ref = await addDoc(collection(db, 'comments'), {
      postId: input.postId,
      parentId: input.parentId || null,
      authorUid: canonicalProfile.uid,
      authorUsername: canonicalProfile.username,
      authorDisplayName: canonicalProfile.displayName,
      authorAvatarUrl: canonicalProfile.avatarUrl || '',
      body,
      textColor: input.textColor || 'default',
      externalLink: linkRes.url,
      rating,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp()
    });

    const cachedCount = commentsCountCache.get(input.postId);
    if (cachedCount) {
      commentsCountCache.set(input.postId, { value: cachedCount.value + 1, ts: Date.now() });
    }

    return {
      id: ref.id,
      postId: input.postId,
      parentId: input.parentId || null,
      authorUid: canonicalProfile.uid,
      authorUsername: canonicalProfile.username,
      authorDisplayName: canonicalProfile.displayName,
      authorAvatarUrl: canonicalProfile.avatarUrl || '',
      body,
      textColor: input.textColor || 'default',
      externalLink: linkRes.url,
      rating,
      createdAt: localNow,
      updatedAt: localNow
    };
  } catch (err) {
    throw formatCommunityActionError(err, 'comment');
  }
}

export async function deleteCommunityComment(commentId: string, postId?: string): Promise<void> {
  const db = requireDb();
  const auth = getFirebaseAuthInstance();
  if (!auth?.currentUser?.uid) {
    throw new CommunityActionError(
      'auth-expired',
      'कमेंट हटाने के लिए Google Sign-In आवश्यक है।'
    );
  }
  try {
    await deleteDoc(doc(db, 'comments', commentId));
    if (postId) {
      const cachedCount = commentsCountCache.get(postId);
      if (cachedCount) {
        commentsCountCache.set(postId, {
          value: Math.max(0, cachedCount.value - 1),
          ts: Date.now()
        });
      }
    }
  } catch (err) {
    throw formatCommunityActionError(err, 'comment');
  }
}

export async function fetchMyLikedPostIds(uid: string | null): Promise<Set<string>> {
  const auth = getFirebaseAuthInstance();
  if (!uid || !auth?.currentUser?.uid || auth.currentUser.uid !== uid) {
    return new Set();
  }
  const cached = myLikedPostsCache.get(uid);
  if (isFresh(cached, CACHE_TTL_MS)) {
    return cached.value;
  }
  const db = getFirestoreDbInstance();
  if (!db) return new Set();
  try {
    const snap = await getDocs(
      query(collection(db, 'postLikes'), where('uid', '==', uid), limit(200))
    );
    const likedIds = new Set<string>();
    snap.docs.forEach(d => {
      const pid = String(d.data()?.postId || '');
      if (pid) likedIds.add(pid);
    });
    myLikedPostsCache.set(uid, { value: likedIds, ts: Date.now() });
    return likedIds;
  } catch (err) {
    if (isAuthOrPermissionError(err)) {
      myLikedPostsCache.delete(uid);
      return new Set();
    }
    return new Set();
  }
}

/**
 * Spark-Plan-optimized batch stats resolver:
 * - Reads `likesCount` directly from each `communityPosts` doc (0 extra reads!).
 * - Uses 1 cached session query (`where('uid', '==', currentUid)`) for `isLikedByMe` (0 per-post getDoc!).
 * - Fetches `comments` count ONLY for posts not in `commentsCountCache`.
 */
export async function fetchPostStatsBatch(
  posts: CommunityPost[],
  currentUid: string | null
): Promise<Record<string, CommunityPostStats>> {
  const db = getFirestoreDbInstance();
  const statsMap: Record<string, CommunityPostStats> = {};
  if (!db || posts.length === 0) return statsMap;

  const myLikedIds = await fetchMyLikedPostIds(currentUid);

  const missingCommentCountIds: string[] = [];
  for (const p of posts) {
    const cachedComment = commentsCountCache.get(p.id);
    if (!isFresh(cachedComment, CACHE_TTL_MS)) {
      missingCommentCountIds.push(p.id);
    }
  }

  if (missingCommentCountIds.length > 0) {
    const counts = await Promise.all(
      missingCommentCountIds.map(async pid => {
        try {
          const agg = await getCountFromServer(
            query(collection(db, 'comments'), where('postId', '==', pid))
          );
          return [pid, agg.data().count] as const;
        } catch {
          return [pid, 0] as const;
        }
      })
    );
    const now = Date.now();
    counts.forEach(([pid, count]) => {
      commentsCountCache.set(pid, { value: count, ts: now });
    });
  }

  for (const p of posts) {
    statsMap[p.id] = {
      likesCount: typeof p.likesCount === 'number' ? Math.max(0, p.likesCount) : 0,
      commentsCount: commentsCountCache.get(p.id)?.value ?? 0,
      isLikedByMe: myLikedIds.has(p.id)
    };
  }

  return statsMap;
}

export async function fetchPostStats(
  post: CommunityPost,
  currentUid: string | null,
  knownCommentsCount?: number
): Promise<CommunityPostStats> {
  const db = getFirestoreDbInstance();
  if (!db) return { likesCount: 0, commentsCount: 0, isLikedByMe: false };

  const myLikedIds = await fetchMyLikedPostIds(currentUid);

  let commentsCount =
    typeof knownCommentsCount === 'number'
      ? knownCommentsCount
      : commentsCountCache.get(post.id)?.value;

  if (typeof commentsCount !== 'number' || !isFresh(commentsCountCache.get(post.id), CACHE_TTL_MS)) {
    if (typeof knownCommentsCount === 'number') {
      commentsCount = knownCommentsCount;
      commentsCountCache.set(post.id, { value: knownCommentsCount, ts: Date.now() });
    } else {
      try {
        const agg = await getCountFromServer(
          query(collection(db, 'comments'), where('postId', '==', post.id))
        );
        commentsCount = agg.data().count;
        commentsCountCache.set(post.id, { value: commentsCount, ts: Date.now() });
      } catch {
        commentsCount = 0;
      }
    }
  }

  return {
    likesCount: typeof post.likesCount === 'number' ? Math.max(0, post.likesCount) : 0,
    commentsCount,
    isLikedByMe: myLikedIds.has(post.id)
  };
}

export async function togglePostLike(postId: string, uid: string): Promise<boolean> {
  const db = requireDb();
  const verifiedUid = await ensureFreshUidSession(uid);
  const likeRef = doc(db, 'postLikes', `${postId}_${verifiedUid}`);
  const postRef = doc(db, 'communityPosts', postId);

  try {
    const [likeSnap, postSnap] = await Promise.all([getDoc(likeRef), getDoc(postRef)]);
    if (!postSnap.exists()) {
      throw new CommunityActionError('invalid-content', 'यह पोस्ट अब उपलब्ध नहीं है।');
    }

    const batch = writeBatch(db);
    let nowLiked = false;

    if (likeSnap.exists()) {
      batch.delete(likeRef);
      batch.update(postRef, { likesCount: increment(-1) });
      nowLiked = false;
    } else {
      batch.set(likeRef, {
        postId,
        uid: verifiedUid,
        createdAt: serverTimestamp()
      });
      batch.update(postRef, { likesCount: increment(1) });
      nowLiked = true;
    }

    await batch.commit();

    const cachedLikes = myLikedPostsCache.get(verifiedUid);
    if (cachedLikes) {
      if (nowLiked) cachedLikes.value.add(postId);
      else cachedLikes.value.delete(postId);
      cachedLikes.ts = Date.now();
    }

    return nowLiked;
  } catch (err) {
    throw formatCommunityActionError(err, 'like');
  }
}

export async function fetchUserFollowStats(
  targetUid: string,
  currentUid: string | null
): Promise<CommunityUserFollowStats> {
  const db = getFirestoreDbInstance();
  const auth = getFirebaseAuthInstance();
  const signedInUid = auth?.currentUser?.uid || null;

  // Option B: Guest visitors MUST NOT issue any Firestore follows query or count call.
  if (!db || !targetUid || !currentUid || !signedInUid) {
    return {
      followersCount: 0,
      followingCount: 0,
      isFollowing: false,
      requiresAuth: !currentUid || !signedInUid
    };
  }

  try {
    const [followersAgg, followingAgg, followSnap] = await Promise.all([
      getCountFromServer(query(collection(db, 'follows'), where('targetUid', '==', targetUid))),
      getCountFromServer(query(collection(db, 'follows'), where('followerUid', '==', targetUid))),
      signedInUid !== targetUid
        ? getDoc(doc(db, 'follows', `${signedInUid}_${targetUid}`))
        : Promise.resolve(null)
    ]);

    return {
      followersCount: followersAgg.data().count,
      followingCount: followingAgg.data().count,
      isFollowing: Boolean(followSnap && followSnap.exists()),
      requiresAuth: false
    };
  } catch (err) {
    if (isAuthOrPermissionError(err)) {
      return {
        followersCount: 0,
        followingCount: 0,
        isFollowing: false,
        requiresAuth: true
      };
    }
    throw formatCommunityActionError(err, 'follow');
  }
}

export async function toggleFollowUser(
  follower: CommunityUserProfile,
  target: CommunityUserProfile
): Promise<boolean> {
  if (follower.uid === target.uid) {
    throw new CommunityActionError('invalid-content', 'आप स्वयं को Follow नहीं कर सकते।');
  }
  const db = requireDb();
  const verifiedUid = await ensureFreshUidSession(follower.uid);

  const followRef = doc(db, 'follows', `${verifiedUid}_${target.uid}`);
  try {
    const existing = await getDoc(followRef);
    if (existing.exists()) {
      await deleteDoc(followRef);
      return false;
    }

    // Fetch fresh canonical user docs directly from Firestore (bypassing 3-min cache)
    // so followerDisplayName / targetDisplayName match strict security rules.
    const [freshFollowerSnap, freshTargetSnap] = await Promise.all([
      getDoc(doc(db, 'users', verifiedUid)),
      getDoc(doc(db, 'users', target.uid))
    ]);
    const freshFollower = mapUserDoc(freshFollowerSnap);
    const freshTarget = mapUserDoc(freshTargetSnap);

    if (!freshFollower) {
      throw new CommunityActionError(
        'profile-incomplete',
        'कम्युनिटी में भाग लेने के लिए पहले अपनी प्रोफ़ाइल पूरी करें।'
      );
    }
    if (!freshTarget) {
      throw new CommunityActionError('invalid-content', 'लक्ष्य सदस्य प्रोफ़ाइल उपलब्ध नहीं है।');
    }

    const now = Date.now();
    userProfileCache.set(freshFollower.uid, { value: freshFollower, ts: now });
    userProfileCache.set(freshTarget.uid, { value: freshTarget, ts: now });

    await setDoc(followRef, {
      followerUid: freshFollower.uid,
      followerUsername: freshFollower.username,
      followerDisplayName: freshFollower.displayName,
      targetUid: freshTarget.uid,
      targetUsername: freshTarget.username,
      targetDisplayName: freshTarget.displayName,
      createdAt: serverTimestamp()
    });
    return true;
  } catch (err) {
    throw formatCommunityActionError(err, 'follow');
  }
}

export async function fetchFollowers(
  targetUid: string,
  limitCount = 40
): Promise<CommunityFollowListResult> {
  const db = getFirestoreDbInstance();
  const auth = getFirebaseAuthInstance();
  if (!auth?.currentUser?.uid) {
    return {
      items: [],
      requiresAuth: true,
      error: 'Followers सूची देखने के लिए Google Sign-In आवश्यक है।'
    };
  }
  if (!db || !targetUid) {
    return { items: [], requiresAuth: false };
  }

  try {
    const q = query(
      collection(db, 'follows'),
      where('targetUid', '==', targetUid),
      orderBy('createdAt', 'desc'),
      limit(limitCount)
    );
    const snap = await getDocs(q);
    const items = snap.docs.map(d => {
      const data = d.data();
      return {
        id: d.id,
        followerUid: String(data.followerUid || ''),
        followerUsername: String(data.followerUsername || ''),
        followerDisplayName: String(data.followerDisplayName || ''),
        targetUid: String(data.targetUid || ''),
        targetUsername: String(data.targetUsername || ''),
        targetDisplayName: String(data.targetDisplayName || ''),
        createdAt: toMillis(data.createdAt)
      };
    });
    return { items, requiresAuth: false };
  } catch (err) {
    if (isAuthOrPermissionError(err)) {
      return {
        items: [],
        requiresAuth: true,
        error: 'Followers सूची देखने के लिए कृपया Google Sign-In करें।'
      };
    }
    throw formatCommunityActionError(err, 'follow');
  }
}

export async function fetchFollowing(
  followerUid: string,
  limitCount = 40
): Promise<CommunityFollowListResult> {
  const db = getFirestoreDbInstance();
  const auth = getFirebaseAuthInstance();
  if (!auth?.currentUser?.uid) {
    return {
      items: [],
      requiresAuth: true,
      error: 'Following सूची देखने के लिए Google Sign-In आवश्यक है।'
    };
  }
  if (!db || !followerUid) {
    return { items: [], requiresAuth: false };
  }

  try {
    const q = query(
      collection(db, 'follows'),
      where('followerUid', '==', followerUid),
      orderBy('createdAt', 'desc'),
      limit(limitCount)
    );
    const snap = await getDocs(q);
    const items = snap.docs.map(d => {
      const data = d.data();
      return {
        id: d.id,
        followerUid: String(data.followerUid || ''),
        followerUsername: String(data.followerUsername || ''),
        followerDisplayName: String(data.followerDisplayName || ''),
        targetUid: String(data.targetUid || ''),
        targetUsername: String(data.targetUsername || ''),
        targetDisplayName: String(data.targetDisplayName || ''),
        createdAt: toMillis(data.createdAt)
      };
    });
    return { items, requiresAuth: false };
  } catch (err) {
    if (isAuthOrPermissionError(err)) {
      return {
        items: [],
        requiresAuth: true,
        error: 'Following सूची देखने के लिए कृपया Google Sign-In करें।'
      };
    }
    throw formatCommunityActionError(err, 'follow');
  }
}

export async function submitCommunityReport(input: {
  targetType: 'post' | 'comment' | 'user';
  targetId: string;
  reporterUid: string;
  reason: string;
}): Promise<void> {
  const db = requireDb();
  const verifiedUid = await ensureFreshUidSession(input.reporterUid);
  const cleanTargetId = String(input.targetId || '').trim();
  if (!/^[a-zA-Z0-9_-]{2,120}$/.test(cleanTargetId)) {
    throw new CommunityActionError('invalid-content', 'अमान्य सामग्री ID।');
  }
  const cleanReason = input.reason.trim();
  if (cleanReason.length < 4 || cleanReason.length > 400) {
    throw new CommunityActionError(
      'invalid-content',
      'कृपया 4 से 400 अक्षरों के बीच रिपोर्ट का कारण लिखें।'
    );
  }

  const reportId = `${input.targetType}_${cleanTargetId}_${verifiedUid}`;
  const reportRef = doc(db, 'reports', reportId);

  try {
    const existing = await getDoc(reportRef);
    if (existing.exists()) {
      throw new CommunityActionError(
        'invalid-content',
        'आप इस सामग्री की रिपोर्ट पहले ही सबमिट कर चुके हैं। हमारी टीम इसकी समीक्षा कर रही है।'
      );
    }
  } catch (err) {
    if (err instanceof CommunityActionError && err.message.includes('पहले ही सबमिट')) {
      throw err;
    }
    if (!isAuthOrPermissionError(err)) {
      throw formatCommunityActionError(err, 'report');
    }
  }

  const cooldown = checkClientActionCooldown('submit_report', 8000);
  if (!cooldown.allowed) {
    throw new CommunityActionError(
      'cooldown-active',
      `कृपया अगली रिपोर्ट से पहले ${cooldown.waitSeconds} सेकंड प्रतीक्षा करें।`,
      cooldown.waitSeconds
    );
  }

  try {
    await setDoc(reportRef, {
      targetType: input.targetType,
      targetId: cleanTargetId,
      reporterUid: verifiedUid,
      reason: cleanReason,
      status: 'open',
      createdAt: serverTimestamp()
    });
  } catch (err) {
    throw formatCommunityActionError(err, 'report');
  }
}

export async function fetchOpenReportsForAdmin(limitCount = 30): Promise<CommunityReport[]> {
  const db = getFirestoreDbInstance();
  if (!db) return [];
  try {
    const q = query(
      collection(db, 'reports'),
      where('status', '==', 'open'),
      orderBy('createdAt', 'desc'),
      limit(limitCount)
    );
    const snap = await getDocs(q);
    return snap.docs.map(d => {
      const data = d.data();
      return {
        id: d.id,
        targetType: (data.targetType || 'post') as 'post' | 'comment' | 'user',
        targetId: String(data.targetId || ''),
        reporterUid: String(data.reporterUid || ''),
        reason: String(data.reason || ''),
        status: (data.status || 'open') as 'open' | 'resolved',
        createdAt: toMillis(data.createdAt)
      };
    });
  } catch (err) {
    throw formatCommunityActionError(err, 'admin');
  }
}

export async function resolveReportByAdmin(reportId: string, adminUid: string): Promise<void> {
  const db = requireDb();
  const verifiedUid = await ensureFreshUidSession(adminUid);
  try {
    await updateDoc(doc(db, 'reports', reportId), {
      status: 'resolved',
      resolvedBy: verifiedUid,
      resolvedAt: serverTimestamp()
    });
  } catch (err) {
    throw formatCommunityActionError(err, 'admin');
  }
}
