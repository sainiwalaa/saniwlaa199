import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import esbuild from 'esbuild';

const require = createRequire(import.meta.url);
const ROOT = process.cwd();
const TMP_DIR = fs.mkdtempSync(path.join(os.tmpdir(), 'sainiwalaa-client-test-'));

esbuild.buildSync({
  entryPoints: {
    authHelpers: path.join(ROOT, 'src/utils/communityAuthHelpers.ts'),
    storageHelpers: path.join(ROOT, 'src/utils/communityStorage.ts'),
    safeUtils: path.join(ROOT, 'src/utils/communitySafeUtils.ts'),
    urlUtils: path.join(ROOT, 'src/utils/urlUtils.ts')
  },
  outdir: TMP_DIR,
  bundle: true,
  platform: 'node',
  format: 'cjs',
  outExtension: { '.js': '.cjs' },
  target: 'node20',
  logLevel: 'silent'
});

const authHelpers = require(path.join(TMP_DIR, 'authHelpers.cjs'));
const storageHelpers = require(path.join(TMP_DIR, 'storageHelpers.cjs'));
const safeUtils = require(path.join(TMP_DIR, 'safeUtils.cjs'));
const urlUtils = require(path.join(TMP_DIR, 'urlUtils.cjs'));

test.after(() => {
  try {
    fs.rmSync(TMP_DIR, { recursive: true, force: true });
  } catch {
    // Ignore cleanup error
  }
});

function createMemoryStorage({ failOnSet = false, quotaError = false } = {}) {
  const map = new Map();
  return {
    map,
    getItem(key) {
      return map.has(key) ? map.get(key) : null;
    },
    setItem(key, value) {
      if (failOnSet) {
        const err = new Error(quotaError ? 'QuotaExceededError: storage limit reached' : 'Write failed');
        err.name = quotaError ? 'QuotaExceededError' : 'StorageError';
        throw err;
      }
      map.set(key, String(value));
    },
    removeItem(key) {
      map.delete(key);
    }
  };
}

test('Client 1. Google Sign-In Popup Success & Automatic Redirect Fallback on auth/popup-blocked', async () => {
  let persistenceCalls = 0;
  let popupCalls = 0;
  let redirectCalls = 0;
  const fakeAuth = {};
  const fakeProvider = {};

  // Case A: Popup succeeds cleanly after setting persistence
  const okOutcome = await authHelpers.performGoogleSignInWithFallback({
    auth: fakeAuth,
    provider: fakeProvider,
    ensurePersistence: async () => {
      persistenceCalls += 1;
    },
    signInWithPopup: async () => {
      popupCalls += 1;
      return { user: { uid: 'uid_google_1' } };
    },
    signInWithRedirect: async () => {
      redirectCalls += 1;
    }
  });
  assert.equal(persistenceCalls, 1);
  assert.equal(popupCalls, 1);
  assert.equal(redirectCalls, 0);
  assert.equal(okOutcome.redirected, false);
  assert.equal(okOutcome.user?.uid, 'uid_google_1');

  // Case B: auth/popup-blocked triggers signInWithRedirect fallback automatically
  const redirectOutcome = await authHelpers.performGoogleSignInWithFallback({
    auth: fakeAuth,
    provider: fakeProvider,
    ensurePersistence: async () => {
      persistenceCalls += 1;
    },
    signInWithPopup: async () => {
      popupCalls += 1;
      const err = new Error('Firebase: Error (auth/popup-blocked).');
      err.code = 'auth/popup-blocked';
      throw err;
    },
    signInWithRedirect: async () => {
      redirectCalls += 1;
    }
  });
  assert.equal(persistenceCalls, 2);
  assert.equal(popupCalls, 2);
  assert.equal(redirectCalls, 1);
  assert.equal(redirectOutcome.redirected, true);
  assert.equal(redirectOutcome.user, null);

  // Case C: Non-popup-blocked errors throw readable message without calling redirect
  for (const [code, expectedSnippet] of [
    ['auth/popup-closed-by-user', 'पॉपअप बंद'],
    ['auth/cancelled-popup-request', 'प्रक्रिया में है'],
    ['auth/unauthorized-domain', 'Authorized Domains'],
    ['auth/network-request-failed', 'नेटवर्क'],
    ['auth/requires-recent-login', 'दोबारा Google Sign-In'],
    ['auth/web-storage-unsupported', 'स्टोरेज']
  ]) {
    let callsBefore = redirectCalls;
    await assert.rejects(
      () =>
        authHelpers.performGoogleSignInWithFallback({
          auth: fakeAuth,
          provider: fakeProvider,
          ensurePersistence: async () => {},
          signInWithPopup: async () => {
            const err = new Error(`Firebase: (${code})`);
            err.code = code;
            throw err;
          },
          signInWithRedirect: async () => {
            redirectCalls += 1;
          }
        }),
      (err) => err instanceof Error && err.message.includes(expectedSnippet)
    );
    assert.equal(redirectCalls, callsBefore);
  }
});

test('Client 2. In-Memory Admin Session Cache (No localStorage, Per-UID TTL, Cleared on Sign-Out)', () => {
  const cache = new authHelpers.AdminSessionMemoryCache(60_000);
  const t0 = 1_700_000_000_000;

  assert.equal(cache.getFresh('admin_1', t0), null);
  assert.equal(cache.peek('admin_1'), false);

  cache.set('admin_1', true, t0);
  cache.set('member_1', false, t0);

  assert.equal(cache.getFresh('admin_1', t0 + 10_000), true);
  assert.equal(cache.getFresh('member_1', t0 + 10_000), false);

  // Expired after TTL -> must re-verify from Firestore admins/{uid}
  assert.equal(cache.getFresh('admin_1', t0 + 61_000), null);

  // Clearing clears in-memory verification cleanly
  cache.clear('admin_1');
  assert.equal(cache.peek('admin_1'), false);
  assert.equal(cache.getFresh('admin_1', t0 + 1_000), null);

  cache.clear();
  assert.equal(cache.getFresh('member_1', t0 + 1_000), null);
});

test('Client 3. Draft Autosave Isolation (Create vs Edit), Restore, Discard, Expiry & Quota Error', () => {
  const storage = createMemoryStorage();
  const now = 1_700_000_000_000;

  // Save create draft and edit draft separately
  const saveCreate = storageHelpers.savePostDraft(
    {
      mode: 'create',
      postId: null,
      uid: 'uid_a',
      category: 'shopping-deals',
      title: 'Amazon Festive Deal 40% Off',
      body: 'Full verified details on bank discount and coupon code.',
      textColor: 'navy',
      rating: 5,
      externalLink: 'https://amazon.in/deal',
      externalLinkLabel: 'Open Offer',
      imageUrls: ['https://example.com/deal.jpg', 'data:image/png;base64,STRIPPED'],
      tagsInput: 'amazon, laptop'
    },
    storage,
    now
  );
  assert.equal(saveCreate.ok, true);

  const saveEdit = storageHelpers.savePostDraft(
    {
      mode: 'edit',
      postId: 'post_xyz',
      uid: 'uid_a',
      category: 'sarkari-naukri',
      title: 'Edited Sarkari Result Update',
      body: 'Updated admit card link and exam schedule.',
      textColor: 'emerald',
      rating: null,
      externalLink: 'https://ssc.gov.in',
      externalLinkLabel: 'Official Portal',
      imageUrls: [],
      tagsInput: 'ssc'
    },
    storage,
    now
  );
  assert.equal(saveEdit.ok, true);

  // Verify create vs edit isolation and data: URI stripping
  const restoredCreate = storageHelpers.loadPostDraft('uid_a', null, storage, now + 5000);
  const restoredEdit = storageHelpers.loadPostDraft('uid_a', 'post_xyz', storage, now + 5000);
  assert.equal(restoredCreate?.title, 'Amazon Festive Deal 40% Off');
  assert.deepEqual(restoredCreate?.imageUrls, ['https://example.com/deal.jpg']);
  assert.equal(restoredEdit?.title, 'Edited Sarkari Result Update');

  // Different UID cannot restore uid_a's draft
  assert.equal(storageHelpers.loadPostDraft('uid_other', null, storage, now + 5000), null);

  // Failed publish keeps draft intact; explicit discard removes only that key
  storageHelpers.discardPostDraft(null, storage);
  assert.equal(storageHelpers.loadPostDraft('uid_a', null, storage, now + 5000), null);
  assert.equal(storageHelpers.loadPostDraft('uid_a', 'post_xyz', storage, now + 5000)?.title, 'Edited Sarkari Result Update');

  // Expired draft self-cleans
  const afterExpiry = now + storageHelpers.COMMUNITY_DRAFT_TTL_MS + 10_000;
  assert.equal(storageHelpers.loadPostDraft('uid_a', 'post_xyz', storage, afterExpiry), null);

  // QuotaExceededError fails gracefully with localized error
  const fullStorage = createMemoryStorage({ failOnSet: true, quotaError: true });
  const quotaRes = storageHelpers.savePostDraft(
    {
      mode: 'create',
      postId: null,
      uid: 'uid_a',
      category: 'general',
      title: 'Quota check',
      body: 'Checking graceful handling on storage quota limit.',
      textColor: 'default',
      rating: null,
      externalLink: '',
      externalLinkLabel: '',
      imageUrls: [],
      tagsInput: ''
    },
    fullStorage,
    now
  );
  assert.equal(quotaRes.ok, false);
  assert.ok(quotaRes.error && quotaRes.error.includes('स्टोरेज'));
});

test('Client 4. Last Working Location State Restore & Auth-Aware Tab Sanitization', () => {
  const storage = createMemoryStorage();
  const now = 1_700_000_000_000;

  assert.equal(storageHelpers.isValidCommunitySubPath('/community'), true);
  assert.equal(storageHelpers.isValidCommunitySubPath('/community/@rahul_s'), true);
  assert.equal(storageHelpers.isValidCommunitySubPath('/community/post/post_123'), true);
  assert.equal(storageHelpers.isValidCommunitySubPath('/community/javascript:alert(1)'), false);
  assert.equal(storageHelpers.isValidCommunitySubPath('/other-route'), false);

  storageHelpers.saveCommunityUiState(
    {
      activeTab: 'admin',
      lastSubPath: '/community/post/post_42',
      scrollY: 640
    },
    storage,
    now
  );

  // Guest / non-admin cannot restore protected tabs; admin can
  const nonAdminSnap = storageHelpers.loadCommunityUiState(
    { isSignedIn: false, isAdmin: false },
    storage,
    now + 1000
  );
  assert.equal(nonAdminSnap?.activeTab, 'all');
  assert.equal(nonAdminSnap?.lastSubPath, '/community/post/post_42');
  assert.equal(nonAdminSnap?.scrollY, 640);

  const adminSnap = storageHelpers.loadCommunityUiState(
    { isSignedIn: true, isAdmin: true },
    storage,
    now + 1000
  );
  assert.equal(adminSnap?.activeTab, 'admin');

  // Explicit Back to Hub clears lastSubPath while preserving activeTab
  storageHelpers.clearCommunityLastSubPath(storage, now + 2000);
  const afterBack = storageHelpers.loadCommunityUiState(
    { isSignedIn: true, isAdmin: true },
    storage,
    now + 2000
  );
  assert.equal(afterBack?.lastSubPath, '/community');
  assert.equal(afterBack?.activeTab, 'admin');

  // Corrupt JSON self-heals
  storage.setItem(storageHelpers.COMMUNITY_UI_STATE_KEY, '{bad_json');
  assert.equal(storageHelpers.loadCommunityUiState({ isSignedIn: true, isAdmin: true }, storage, now), null);
});

test('Client 5. Categories Include General & validateOptionalHttpsImageUrls Enforces <= 2 HTTPS URLs', () => {
  const categoryIds = safeUtils.COMMUNITY_CATEGORIES.map(c => c.id);
  assert.deepEqual(categoryIds, [
    'sarkari-naukri',
    'shopping-deals',
    'gyan-tech',
    'questions-answers',
    'general'
  ]);

  assert.equal(safeUtils.validateOptionalHttpsImageUrls(['https://cdn.example.com/a.jpg', 'https://cdn.example.com/b.webp']).valid, true);
  assert.equal(safeUtils.validateOptionalHttpsImageUrls(['http://example.com/a.jpg']).valid, false);
  assert.equal(safeUtils.validateOptionalHttpsImageUrls(['data:image/png;base64,AAA']).valid, false);
  assert.equal(
    safeUtils.validateOptionalHttpsImageUrls([
      'https://a.com/1.jpg',
      'https://a.com/2.jpg',
      'https://a.com/3.jpg'
    ]).valid,
    false
  );
});

test('Client 6. Footer Portals Navigation Buttons (Unique Anchors, Legal Links Preserved, Route Resolution & Focus CSS)', () => {
  const footerSrc = fs.readFileSync(path.join(ROOT, 'src/components/Footer.tsx'), 'utf8');
  const cssSrc = fs.readFileSync(path.join(ROOT, 'src/styles/index.css'), 'utf8');

  // Check routes in urlUtils
  assert.deepEqual(urlUtils.parseRouteFromPathname('/resources'), { type: 'resources' });
  assert.deepEqual(urlUtils.parseRouteFromPathname('/sarkari-kaam'), { type: 'sarkari-kaam' });
  assert.deepEqual(urlUtils.parseRouteFromPathname('/community'), { type: 'community', subRoute: { kind: 'hub' } });

  // Verify Footer.tsx renders the three portal links in footer-portals-strip and zero duplicate portal nav links
  assert.ok(footerSrc.includes('EXPLORE SAINIWALAA PORTALS'));
  assert.ok(footerSrc.includes('हिंदी ब्लॉग'));
  assert.ok(footerSrc.includes('सरकारी काम'));
  assert.ok(footerSrc.includes('Community'));

  const resourcesMatches = footerSrc.match(/getResourcesPath\(\)/g) || [];
  const sarkariMatches = footerSrc.match(/getSarkariKaamPath\(\)/g) || [];
  const communityMatches = footerSrc.match(/getCommunityPath\(\)/g) || [];
  // 1 in FOOTER_PORTAL_BUTTONS metadata + 1 in the <a href={...}> button = 2 occurrences each (only 1 rendered link each)
  assert.equal(resourcesMatches.length, 2);
  assert.equal(sarkariMatches.length, 2);
  assert.equal(communityMatches.length, 2);

  // Verify legal links remain intact in COMPANY & POLICIES
  assert.ok(footerSrc.includes('INFO_PAGE_SLUGS.map'));

  // Verify keyboard :focus-visible and responsive wrap rules exist
  assert.ok(cssSrc.includes('.footer-portal-btn'));
  assert.ok(cssSrc.includes('.footer-portal-btn:focus-visible'));
  assert.ok(cssSrc.includes('.footer-portals-buttons'));
});
