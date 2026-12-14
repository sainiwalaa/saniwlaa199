import {
  GoogleAuthProvider,
  User,
  onAuthStateChanged,
  signInWithPopup,
  signOut
} from 'firebase/auth';
import {
  DocumentSnapshot,
  QueryDocumentSnapshot,
  addDoc,
  collection,
  deleteDoc,
  deleteField,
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
  normalizeUsername,
  validateOptionalHttpsUrl,
  validateSocialLinks,
  validateUsername
} from '../utils/communitySafeUtils';
import { getFirebaseAuthInstance, getFirestoreDbInstance } from './firebaseClient';

const CACHE_TTL_MS = 60_000;
const PROFILE_CACHE_TTL_MS = 180_000;

interface CacheEntry<T> {
  value: T;
  ts: number;
}

const userProfileCache = new Map<string, CacheEntry<CommunityUserProfile | null>>();
const usernameToUidCache = new Map<string, CacheEntry<string | null>>();
const commentsCountCache = new Map<string, CacheEntry<number>>();
const myLikedPostsCache = new Map<string, CacheEntry<Set<string>>>();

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
    throw new Error('Firebase Firestore कॉन्फ़िगर नहीं है। कृपया VITE_FIREBASE_* सेटिंग्स जोड़ें।');
  }
  return db;
}

function requireAuth() {
  const auth = getFirebaseAuthInstance();
  if (!auth) {
    throw new Error('Firebase Auth कॉन्फ़िगर नहीं है। कृपया VITE_FIREBASE_* सेटिंग्स जोड़ें।');
  }
  return auth;
}

function mapUserDoc(snap: DocumentSnapshot): CommunityUserProfile | null {
  if (!snap.exists()) return null;
  const d = snap.data() || {};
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
    tags: Array.isArray(d.tags) ? d.tags.map(String) : [],
    likesCount: typeof d.likesCount === 'number' ? Math.max(0, d.likesCount) : 0,
    status: (d.status || 'pending') as CommunityPostStatus,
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

export function subscribeCommunityAuth(callback: (user: User | null) => void): () => void {
  const auth = getFirebaseAuthInstance();
  if (!auth) {
    callback(null);
    return () => {};
  }
  return onAuthStateChanged(auth, callback);
}

export async function signInWithGoogleCommunity(): Promise<User> {
  const auth = requireAuth();
  const provider = new GoogleAuthProvider();
  provider.setCustomParameters({ prompt: 'select_account' });
  const cred = await signInWithPopup(auth, provider);
  return cred.user;
}

export async function signOutCommunity(): Promise<void> {
  const auth = getFirebaseAuthInstance();
  myLikedPostsCache.clear();
  if (auth) {
    await signOut(auth);
  }
}

export async function checkIsCommunityAdmin(uid: string): Promise<boolean> {
  if (!uid) return false;
  const db = getFirestoreDbInstance();
  if (!db) return false;
  try {
    const snap = await getDoc(doc(db, 'admins', uid));
    return snap.exists();
  } catch {
    return false;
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

export async function fetchUserProfileByUsername(rawUsername: string): Promise<CommunityUserProfile | null> {
  const normalized = normalizeUsername(rawUsername);
  if (!normalized) return null;
  const db = getFirestoreDbInstance();
  if (!db) return null;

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

  return fetchUserProfileByUid(targetUid);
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
  const unameCheck = validateUsername(input.username);
  if (!unameCheck.valid) {
    throw new Error(unameCheck.error || 'अमान्य Username');
  }

  const cleanDisplayName = input.displayName.trim();
  if (cleanDisplayName.length < 2 || cleanDisplayName.length > 50) {
    throw new Error('Display Name 2 से 50 अक्षरों का होना चाहिए।');
  }

  const avatarRes = validateOptionalHttpsUrl(input.avatarUrl, 500);
  if (!avatarRes.valid) {
    throw new Error(`Avatar URL: ${avatarRes.error}`);
  }

  const socialRes = validateSocialLinks(input.socialLinks);
  if (!socialRes.valid) {
    throw new Error(socialRes.error || 'अमान्य Social Link');
  }

  const cleanBio = input.bio.trim().slice(0, 280);
  const cleanCity = input.city.trim().slice(0, 60);
  const localNow = Date.now();

  const userRef = doc(db, 'users', input.uid);
  const unameRef = doc(db, 'usernames', unameCheck.normalized);

  const profileData: CommunityUserProfile = {
    uid: input.uid,
    username: unameCheck.normalized,
    displayName: cleanDisplayName,
    bio: cleanBio,
    city: cleanCity,
    avatarUrl: avatarRes.url,
    socialLinks: socialRes.sanitized,
    createdAt: localNow,
    updatedAt: localNow
  };

  await runTransaction(db, async (tx) => {
    const existingUname = await tx.get(unameRef);
    if (existingUname.exists()) {
      throw new Error(`@${unameCheck.normalized} पहले से किसी सदस्य द्वारा लिया जा चुका है। कृपया दूसरा Username चुनें।`);
    }
    const existingUser = await tx.get(userRef);
    if (existingUser.exists()) {
      throw new Error('आपकी प्रोफ़ाइल पहले से बनी हुई है।');
    }
    tx.set(unameRef, {
      uid: input.uid,
      username: unameCheck.normalized,
      createdAt: serverTimestamp()
    });
    tx.set(userRef, {
      ...profileData,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp()
    });
  });

  userProfileCache.set(input.uid, { value: profileData, ts: Date.now() });
  usernameToUidCache.set(profileData.username, { value: input.uid, ts: Date.now() });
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
): Promise<void> {
  const db = requireDb();
  const cleanDisplayName = updates.displayName.trim();
  if (cleanDisplayName.length < 2 || cleanDisplayName.length > 50) {
    throw new Error('Display Name 2 से 50 अक्षरों का होना चाहिए।');
  }

  const avatarRes = validateOptionalHttpsUrl(updates.avatarUrl, 500);
  if (!avatarRes.valid) {
    throw new Error(`Avatar URL: ${avatarRes.error}`);
  }

  const socialRes = validateSocialLinks(updates.socialLinks);
  if (!socialRes.valid) {
    throw new Error(socialRes.error || 'अमान्य Social Link');
  }

  await updateDoc(doc(db, 'users', uid), {
    displayName: cleanDisplayName,
    bio: updates.bio.trim().slice(0, 280),
    city: updates.city.trim().slice(0, 60),
    avatarUrl: avatarRes.url,
    socialLinks: socialRes.sanitized,
    updatedAt: serverTimestamp()
  });
  userProfileCache.delete(uid);
}

export async function fetchCommunityMembers(limitCount = 30): Promise<CommunityUserProfile[]> {
  const db = getFirestoreDbInstance();
  if (!db) return [];
  const q = query(collection(db, 'users'), orderBy('createdAt', 'desc'), limit(limitCount));
  const snap = await getDocs(q);
  const list = snap.docs.map(mapUserDoc).filter((u): u is CommunityUserProfile => Boolean(u));
  const now = Date.now();
  list.forEach(u => {
    userProfileCache.set(u.uid, { value: u, ts: now });
    usernameToUidCache.set(u.username, { value: u.uid, ts: now });
  });
  return list;
}

function validatePostFields(input: {
  title: string;
  body: string;
  category: CommunityCategoryId;
  rating: number | null;
  textColor: CommunityTextColor;
  externalLink: string;
  externalLinkLabel: string;
  tags: string[];
}) {
  const title = input.title.trim();
  const body = input.body.trim();
  if (title.length < 4 || title.length > 140) {
    throw new Error('पोस्ट का शीर्षक 4 से 140 अक्षरों का होना चाहिए।');
  }
  if (body.length < 8 || body.length > 3000) {
    throw new Error('पोस्ट का विवरण 8 से 3000 अक्षरों का होना चाहिए।');
  }

  const linkRes = validateOptionalHttpsUrl(input.externalLink, 400);
  if (!linkRes.valid) {
    throw new Error(`External Link: ${linkRes.error}`);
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
    tags: string[];
  }
): Promise<CommunityPost> {
  const db = requireDb();
  const cooldown = checkClientActionCooldown('create_post', 12000);
  if (!cooldown.allowed) {
    throw new Error(`कृपया अगली पोस्ट से पहले ${cooldown.waitSeconds} सेकंड प्रतीक्षा करें।`);
  }

  const clean = validatePostFields(input);
  const localNow = Date.now();

  const docRef = await addDoc(collection(db, 'communityPosts'), {
    authorUid: profile.uid,
    authorUsername: profile.username,
    authorDisplayName: profile.displayName,
    authorAvatarUrl: profile.avatarUrl || '',
    ...clean,
    likesCount: 0,
    status: 'pending',
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp()
  });

  return {
    id: docRef.id,
    authorUid: profile.uid,
    authorUsername: profile.username,
    authorDisplayName: profile.displayName,
    authorAvatarUrl: profile.avatarUrl || '',
    ...clean,
    likesCount: 0,
    status: 'pending',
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
    tags: string[];
  }
): Promise<CommunityPost> {
  const db = requireDb();
  const clean = validatePostFields(input);

  // Security & moderation rule: ANY author edit resets status to 'pending' and clears prior approval metadata.
  await updateDoc(doc(db, 'communityPosts', postId), {
    authorDisplayName: profile.displayName,
    authorAvatarUrl: profile.avatarUrl || '',
    ...clean,
    status: 'pending',
    moderatedBy: deleteField(),
    moderatedAt: deleteField(),
    moderationNote: deleteField(),
    updatedAt: serverTimestamp()
  });

  const localNow = Date.now();
  return {
    id: postId,
    authorUid: profile.uid,
    authorUsername: profile.username,
    authorDisplayName: profile.displayName,
    authorAvatarUrl: profile.avatarUrl || '',
    ...clean,
    status: 'pending',
    createdAt: localNow,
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

  const snap = await getDocs(query(collection(db, 'communityPosts'), ...constraints));
  const hasMore = snap.docs.length > pageSize;
  const pageDocs = hasMore ? snap.docs.slice(0, pageSize) : snap.docs;
  const posts = pageDocs.map(mapPostDoc).filter((p): p is CommunityPost => Boolean(p));
  const lastDoc = pageDocs.length > 0 ? pageDocs[pageDocs.length - 1] : null;

  return { posts, lastDoc, hasMore };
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
}

export async function fetchApprovedPostsByAuthor(
  authorUid: string,
  limitCount = 20
): Promise<CommunityPost[]> {
  const db = getFirestoreDbInstance();
  if (!db || !authorUid) return [];
  const q = query(
    collection(db, 'communityPosts'),
    where('status', '==', 'approved'),
    where('authorUid', '==', authorUid),
    orderBy('createdAt', 'desc'),
    limit(limitCount)
  );
  const snap = await getDocs(q);
  return snap.docs.map(mapPostDoc).filter((p): p is CommunityPost => Boolean(p));
}

export async function fetchMyPosts(authorUid: string, limitCount = 25): Promise<CommunityPost[]> {
  const db = getFirestoreDbInstance();
  if (!db || !authorUid) return [];
  const q = query(
    collection(db, 'communityPosts'),
    where('authorUid', '==', authorUid),
    orderBy('createdAt', 'desc'),
    limit(limitCount)
  );
  const snap = await getDocs(q);
  return snap.docs.map(mapPostDoc).filter((p): p is CommunityPost => Boolean(p));
}

export async function fetchCommunityPostById(postId: string): Promise<CommunityPost | null> {
  const db = getFirestoreDbInstance();
  if (!db || !postId) return null;
  const snap = await getDoc(doc(db, 'communityPosts', postId));
  return mapPostDoc(snap);
}

export async function fetchPendingPostsForAdmin(limitCount = 30): Promise<CommunityPost[]> {
  const db = getFirestoreDbInstance();
  if (!db) return [];
  const q = query(
    collection(db, 'communityPosts'),
    where('status', '==', 'pending'),
    orderBy('createdAt', 'desc'),
    limit(limitCount)
  );
  const snap = await getDocs(q);
  return snap.docs.map(mapPostDoc).filter((p): p is CommunityPost => Boolean(p));
}

export async function moderateCommunityPost(
  postId: string,
  adminUid: string,
  status: CommunityPostStatus,
  moderationNote = ''
): Promise<void> {
  const db = requireDb();
  await updateDoc(doc(db, 'communityPosts', postId), {
    status,
    moderatedBy: adminUid,
    moderatedAt: serverTimestamp(),
    moderationNote: moderationNote.trim().slice(0, 240),
    updatedAt: serverTimestamp()
  });
}

export async function deleteCommunityPost(postId: string): Promise<void> {
  const db = requireDb();
  await deleteDoc(doc(db, 'communityPosts', postId));
  commentsCountCache.delete(postId);
}

export async function fetchCommentsForPost(
  postId: string,
  limitCount = 60
): Promise<CommunityComment[]> {
  const db = getFirestoreDbInstance();
  if (!db || !postId) return [];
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
  const cooldown = checkClientActionCooldown('create_comment', 4000);
  if (!cooldown.allowed) {
    throw new Error(`कृपया अगले कमेंट से पहले ${cooldown.waitSeconds} सेकंड प्रतीक्षा करें।`);
  }

  const body = input.body.trim();
  if (body.length < 2 || body.length > 1200) {
    throw new Error('कमेंट 2 से 1200 अक्षरों का होना चाहिए।');
  }

  const linkRes = validateOptionalHttpsUrl(input.externalLink || '', 300);
  if (!linkRes.valid) {
    throw new Error(`Link: ${linkRes.error}`);
  }

  const rating =
    typeof input.rating === 'number' && input.rating >= 1 && input.rating <= 5
      ? Math.round(input.rating)
      : null;

  const localNow = Date.now();
  const ref = await addDoc(collection(db, 'comments'), {
    postId: input.postId,
    parentId: input.parentId || null,
    authorUid: profile.uid,
    authorUsername: profile.username,
    authorDisplayName: profile.displayName,
    authorAvatarUrl: profile.avatarUrl || '',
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
    authorUid: profile.uid,
    authorUsername: profile.username,
    authorDisplayName: profile.displayName,
    authorAvatarUrl: profile.avatarUrl || '',
    body,
    textColor: input.textColor || 'default',
    externalLink: linkRes.url,
    rating,
    createdAt: localNow,
    updatedAt: localNow
  };
}

export async function deleteCommunityComment(commentId: string, postId?: string): Promise<void> {
  const db = requireDb();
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
}

export async function fetchMyLikedPostIds(uid: string | null): Promise<Set<string>> {
  if (!uid) return new Set();
  const cached = myLikedPostsCache.get(uid);
  if (isFresh(cached, CACHE_TTL_MS)) {
    return cached.value;
  }
  const db = getFirestoreDbInstance();
  if (!db) return new Set();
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
        const agg = await getCountFromServer(
          query(collection(db, 'comments'), where('postId', '==', pid))
        );
        return [pid, agg.data().count] as const;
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
      const agg = await getCountFromServer(
        query(collection(db, 'comments'), where('postId', '==', post.id))
      );
      commentsCount = agg.data().count;
      commentsCountCache.set(post.id, { value: commentsCount, ts: Date.now() });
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
  const likeRef = doc(db, 'postLikes', `${postId}_${uid}`);
  const postRef = doc(db, 'communityPosts', postId);

  const [likeSnap, postSnap] = await Promise.all([getDoc(likeRef), getDoc(postRef)]);
  if (!postSnap.exists()) {
    throw new Error('पोस्ट उपलब्ध नहीं है।');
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
      uid,
      createdAt: serverTimestamp()
    });
    batch.update(postRef, { likesCount: increment(1) });
    nowLiked = true;
  }

  await batch.commit();

  const cachedLikes = myLikedPostsCache.get(uid);
  if (cachedLikes) {
    if (nowLiked) cachedLikes.value.add(postId);
    else cachedLikes.value.delete(postId);
    cachedLikes.ts = Date.now();
  }

  return nowLiked;
}

export async function fetchUserFollowStats(
  targetUid: string,
  currentUid: string | null
): Promise<CommunityUserFollowStats> {
  const db = getFirestoreDbInstance();
  if (!db || !targetUid) {
    return { followersCount: 0, followingCount: 0, isFollowing: false };
  }

  const [followersAgg, followingAgg, followSnap] = await Promise.all([
    getCountFromServer(query(collection(db, 'follows'), where('targetUid', '==', targetUid))),
    getCountFromServer(query(collection(db, 'follows'), where('followerUid', '==', targetUid))),
    currentUid && currentUid !== targetUid
      ? getDoc(doc(db, 'follows', `${currentUid}_${targetUid}`))
      : Promise.resolve(null)
  ]);

  return {
    followersCount: followersAgg.data().count,
    followingCount: followingAgg.data().count,
    isFollowing: Boolean(followSnap && followSnap.exists())
  };
}

export async function toggleFollowUser(
  follower: CommunityUserProfile,
  target: CommunityUserProfile
): Promise<boolean> {
  if (follower.uid === target.uid) {
    throw new Error('आप स्वयं को Follow नहीं कर सकते।');
  }
  const db = requireDb();
  const followRef = doc(db, 'follows', `${follower.uid}_${target.uid}`);
  const existing = await getDoc(followRef);
  if (existing.exists()) {
    await deleteDoc(followRef);
    return false;
  }
  await setDoc(followRef, {
    followerUid: follower.uid,
    followerUsername: follower.username,
    followerDisplayName: follower.displayName,
    targetUid: target.uid,
    targetUsername: target.username,
    targetDisplayName: target.displayName,
    createdAt: serverTimestamp()
  });
  return true;
}

export async function fetchFollowers(targetUid: string, limitCount = 40): Promise<CommunityFollow[]> {
  const db = getFirestoreDbInstance();
  if (!db || !targetUid) return [];
  const q = query(
    collection(db, 'follows'),
    where('targetUid', '==', targetUid),
    orderBy('createdAt', 'desc'),
    limit(limitCount)
  );
  const snap = await getDocs(q);
  return snap.docs.map(d => {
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
}

export async function fetchFollowing(followerUid: string, limitCount = 40): Promise<CommunityFollow[]> {
  const db = getFirestoreDbInstance();
  if (!db || !followerUid) return [];
  const q = query(
    collection(db, 'follows'),
    where('followerUid', '==', followerUid),
    orderBy('createdAt', 'desc'),
    limit(limitCount)
  );
  const snap = await getDocs(q);
  return snap.docs.map(d => {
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
}

export async function submitCommunityReport(input: {
  targetType: 'post' | 'comment' | 'user';
  targetId: string;
  reporterUid: string;
  reason: string;
}): Promise<void> {
  const db = requireDb();
  const cooldown = checkClientActionCooldown('submit_report', 8000);
  if (!cooldown.allowed) {
    throw new Error(`कृपया अगली रिपोर्ट से पहले ${cooldown.waitSeconds} सेकंड प्रतीक्षा करें।`);
  }
  const cleanReason = input.reason.trim();
  if (cleanReason.length < 4 || cleanReason.length > 400) {
    throw new Error('कृपया 4 से 400 अक्षरों के बीच रिपोर्ट का कारण लिखें।');
  }
  await addDoc(collection(db, 'reports'), {
    targetType: input.targetType,
    targetId: input.targetId,
    reporterUid: input.reporterUid,
    reason: cleanReason,
    status: 'open',
    createdAt: serverTimestamp()
  });
}

export async function fetchOpenReportsForAdmin(limitCount = 30): Promise<CommunityReport[]> {
  const db = getFirestoreDbInstance();
  if (!db) return [];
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
}

export async function resolveReportByAdmin(reportId: string, adminUid: string): Promise<void> {
  const db = requireDb();
  await updateDoc(doc(db, 'reports', reportId), {
    status: 'resolved',
    resolvedBy: adminUid,
    resolvedAt: serverTimestamp()
  });
}
