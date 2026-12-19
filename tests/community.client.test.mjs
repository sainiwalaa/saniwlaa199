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
    urlUtils: path.join(ROOT, 'src/utils/urlUtils.ts'),
    errorHelpers: path.join(ROOT, 'src/utils/communityErrorHelpers.ts'),
    photoHelpers: path.join(ROOT, 'src/utils/profilePhotoHelpers.ts')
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
const errorHelpers = require(path.join(TMP_DIR, 'errorHelpers.cjs'));
const photoHelpers = require(path.join(TMP_DIR, 'photoHelpers.cjs'));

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

test('Client 7. Username Validation Allows Dots Safely & Rejects Leading/Trailing/Double/Reserved/Dot-Impersonation', () => {
  for (const good of ['rahul.jaipur', 'saini.deals_01', 'a.b.c', 'u_1', 'a'.repeat(30)]) {
    const res = safeUtils.validateUsername(good);
    assert.equal(res.valid, true, `Expected ${good} to be valid`);
    assert.equal(safeUtils.isValidUsernameFormat(good), true);
  }

  for (const bad of [
    '.rahul',
    'rahul.',
    'rahul..jaipur',
    'rahul jaipur',
    'ab',
    'a'.repeat(31),
    'admin',
    'ad.min',
    'saini.walaa',
    'sainiwalaa',
    'user$name'
  ]) {
    const res = safeUtils.validateUsername(bad);
    assert.equal(res.valid, false, `Expected ${bad} to be invalid`);
    assert.ok(res.error && res.error.length > 0);
  }

  // Routing & local sub-path restore accept dot usernames
  assert.deepEqual(urlUtils.parseRouteFromPathname('/community/@rahul.jaipur'), {
    type: 'community',
    subRoute: { kind: 'profile', username: 'rahul.jaipur' }
  });
  assert.equal(storageHelpers.isValidCommunitySubPath('/community/@rahul.jaipur'), true);
  assert.equal(storageHelpers.isValidCommunitySubPath('/community/@.rahul'), false);
  assert.equal(storageHelpers.isValidCommunitySubPath('/community/@rahul..jaipur'), false);
});

test('Client 8. Optional Social Links (0, 1, or All 4) & Safe HTTPS Validation Never Block Profile Completion', () => {
  const emptyRes = safeUtils.validateSocialLinks({});
  assert.equal(emptyRes.valid, true);
  assert.deepEqual(emptyRes.sanitized, { instagram: '', facebook: '', youtube: '', website: '' });
  assert.deepEqual(emptyRes.fieldErrors, {});

  const oneRes = safeUtils.validateSocialLinks({ instagram: 'https://instagram.com/rahul.jaipur' });
  assert.equal(oneRes.valid, true);
  assert.equal(oneRes.sanitized.instagram, 'https://instagram.com/rahul.jaipur');
  assert.equal(oneRes.sanitized.website, '');

  const badJs = safeUtils.validateSocialLinks({ instagram: 'javascript:alert(1)' });
  assert.equal(badJs.valid, false);
  assert.ok(badJs.error?.includes('Instagram लिंक'));
  assert.ok(badJs.fieldErrors.instagram);

  const badHttp = safeUtils.validateSocialLinks({ website: 'http://insecure.example.com' });
  assert.equal(badHttp.valid, false);
  assert.ok(badHttp.error?.includes('Website लिंक'));
  assert.ok(badHttp.fieldErrors.website);

  const badData = safeUtils.validateSocialLinks({ youtube: 'data:text/html,xss' });
  assert.equal(badData.valid, false);
  assert.ok(badData.fieldErrors.youtube);

  // Profile without social links or avatar still counts as complete
  assert.equal(
    safeUtils.isProfileComplete({
      uid: 'u1',
      username: 'rahul.jaipur',
      displayName: 'Rahul S',
      bio: '',
      city: '',
      avatarUrl: '',
      socialLinks: { instagram: '', facebook: '', youtube: '', website: '' },
      createdAt: 1,
      updatedAt: 1
    }),
    true
  );
  assert.equal(
    safeUtils.isProfileComplete({
      uid: 'u1',
      username: '.bad',
      displayName: 'Rahul S',
      bio: '',
      city: '',
      avatarUrl: '',
      socialLinks: { instagram: '', facebook: '', youtube: '', website: '' },
      createdAt: 1,
      updatedAt: 1
    }),
    false
  );
});

test('Client 9. Profile Photo Metadata, Binary Magic Bytes & Fallback Avatar Resolution', () => {
  assert.equal(
    photoHelpers.validateProfilePhotoMetadata({
      name: 'avatar.jpg',
      type: 'image/jpeg',
      size: 1024 * 500
    }).valid,
    true
  );
  assert.equal(
    photoHelpers.validateProfilePhotoMetadata({
      name: 'too-big.png',
      type: 'image/png',
      size: photoHelpers.PROFILE_PHOTO_MAX_BYTES + 1
    }).valid,
    false
  );
  assert.equal(
    photoHelpers.validateProfilePhotoMetadata({
      name: 'exploit.svg',
      type: 'image/svg+xml',
      size: 512
    }).valid,
    false
  );

  const validJpeg = new Uint8Array([0xff, 0xd8, 0xff, 0xe0, 0, 16, 0x4a, 0x46, 0x49, 0x46, 0, 1]);
  const validPng = new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0, 0, 0, 13]);
  const validWebp = new Uint8Array([0x52, 0x49, 0x46, 0x46, 0x24, 0, 0, 0, 0x57, 0x45, 0x42, 0x50]);
  const spoofedHtml = new TextEncoder().encode('<html><script>alert(1)</script></html>');

  assert.equal(photoHelpers.validateProfilePhotoSignature(validJpeg, 'image/jpeg').valid, true);
  assert.equal(photoHelpers.validateProfilePhotoSignature(validPng, 'image/png').valid, true);
  assert.equal(photoHelpers.validateProfilePhotoSignature(validWebp, 'image/webp').valid, true);
  assert.equal(photoHelpers.validateProfilePhotoSignature(spoofedHtml, 'image/png').valid, false);
  assert.equal(photoHelpers.validateProfilePhotoSignature(validJpeg, 'image/png').valid, false);

  assert.deepEqual(photoHelpers.resolveAvatarFallback(''), {
    primarySrc: null,
    fallbackLogoSrc: '/logo-512.png'
  });
  assert.deepEqual(photoHelpers.resolveAvatarFallback('https://lh3.googleusercontent.com/a/photo.jpg'), {
    primarySrc: 'https://lh3.googleusercontent.com/a/photo.jpg',
    fallbackLogoSrc: '/logo-512.png'
  });
  assert.deepEqual(photoHelpers.resolveAvatarFallback('javascript:alert(1)'), {
    primarySrc: null,
    fallbackLogoSrc: '/logo-512.png'
  });
});

test('Client 10. Community Error Helpers Sanitize Raw Firestore Permissions & Map Context Cleanly', () => {
  const permErr = Object.assign(new Error('FirebaseError: Missing or insufficient permissions.'), {
    code: 'permission-denied'
  });
  const mappedPost = errorHelpers.formatCommunityActionError(permErr, 'create-post');
  assert.equal(mappedPost.kind, 'permission-denied');
  assert.equal(mappedPost.message.includes('Missing or insufficient permissions'), false);
  assert.equal(mappedPost.message.includes('FirebaseError'), false);
  assert.ok(mappedPost.message.includes('प्रोफ़ाइल'));

  const tokenErr = Object.assign(new Error('auth/id-token-expired'), { code: 'unauthenticated' });
  const mappedAuth = errorHelpers.formatCommunityActionError(tokenErr, 'comment');
  assert.equal(mappedAuth.kind, 'auth-expired');
  assert.ok(mappedAuth.message.includes('Google Sign-In'));

  const netErr = Object.assign(new Error('client is offline'), { code: 'unavailable' });
  const mappedNet = errorHelpers.formatCommunityActionError(netErr, 'load-feed');
  assert.equal(mappedNet.kind, 'network-failure');

  const cooldown = new errorHelpers.CommunityActionError('cooldown-active', 'कृपया 12 सेकंड प्रतीक्षा करें।', 12);
  const preserved = errorHelpers.formatCommunityActionError(cooldown, 'create-post');
  assert.equal(preserved.kind, 'cooldown-active');
  assert.equal(preserved.waitSeconds, 12);
});

test('Client 11. UI Copy, Guidelines Card, Tabs Strip Accessibility & Zero Raw Technical Jargon', () => {
  const workspaceSrc = fs.readFileSync(path.join(ROOT, 'src/components/community/CommunityWorkspace.tsx'), 'utf8');
  const postModalSrc = fs.readFileSync(path.join(ROOT, 'src/components/community/CommunityPostModal.tsx'), 'utf8');
  const profileModalSrc = fs.readFileSync(path.join(ROOT, 'src/components/community/CommunityProfileModal.tsx'), 'utf8');
  const communityCss = fs.readFileSync(path.join(ROOT, 'src/styles/community.css'), 'utf8');

  // No Direct Auto-Publish jargon in public Community UI
  assert.equal(workspaceSrc.includes('Direct Auto-Publish'), false);
  assert.equal(postModalSrc.includes('Direct Auto-Publish'), false);

  // Exact Hindi empty state and profile setup copy
  assert.ok(workspaceSrc.includes('इस श्रेणी में अभी कोई चर्चा उपलब्ध नहीं है।'));
  assert.ok(workspaceSrc.includes('आप इस विषय पर पहली चर्चा शुरू कर सकते हैं।'));
  assert.ok(workspaceSrc.includes('कम्युनिटी में भाग लेने के लिए पहले अपनी प्रोफ़ाइल पूरी करें।'));
  assert.ok(workspaceSrc.includes('प्रोफ़ाइल पूरी करें'));

  // Accessible tabs + guidelines card + profile photo box CSS
  assert.ok(workspaceSrc.includes('role="tablist"'));
  assert.ok(workspaceSrc.includes('role="tab"'));
  assert.ok(workspaceSrc.includes('ArrowRight'));
  assert.ok(workspaceSrc.includes('community-guidelines-card'));
  assert.ok(profileModalSrc.includes('community-photo-box'));
  assert.ok(communityCss.includes('.community-tabs-strip'));
  assert.ok(communityCss.includes('gap: 10px'));
  assert.ok(communityCss.includes('flex-wrap: wrap'));
  assert.ok(communityCss.includes('.community-tab-pill:focus-visible'));
  assert.ok(communityCss.includes('.community-guidelines-header'));
});

test('Client 12. Username Rejects Pasted URLs, Friendly Photo Copy, 3-Tier Avatar Fallback & Visible Logout Controls', () => {
  for (const urlLike of [
    'https://instagram.com/sunil.saini',
    'http://example.com',
    'www.sainiwalaa.com',
    'instagram.com/sunil'
  ]) {
    const res = safeUtils.validateUsername(urlLike);
    assert.equal(res.valid, false);
    assert.ok(res.error && res.error.includes('Username'));
    assert.ok(res.error.includes('sunil.saini'));
  }

  const okDot = safeUtils.validateUsername('sunil.saini');
  assert.equal(okDot.valid, true);
  assert.equal(okDot.normalized, 'sunil.saini');

  const profileModalSrc = fs.readFileSync(path.join(ROOT, 'src/components/community/CommunityProfileModal.tsx'), 'utf8');
  const avatarSrc = fs.readFileSync(path.join(ROOT, 'src/components/community/CommunityAvatar.tsx'), 'utf8');
  const workspaceSrc = fs.readFileSync(path.join(ROOT, 'src/components/community/CommunityWorkspace.tsx'), 'utf8');
  const communityCss = fs.readFileSync(path.join(ROOT, 'src/styles/community.css'), 'utf8');

  // Exact Hindi label, sunil.saini example, URL preview & friendly profile photo message
  assert.ok(profileModalSrc.includes('अपना Username चुनें'));
  assert.ok(profileModalSrc.includes('sunil.saini'));
  assert.ok(profileModalSrc.includes('community-username-preview'));
  assert.ok(
    profileModalSrc.includes(
      'प्रोफ़ाइल फोटो अपलोड की सुविधा जल्द उपलब्ध होगी। फिलहाल आपका Google प्रोफ़ाइल फोटो या SAINIWALAA डिफ़ॉल्ट अवतार इस्तेमाल होगा।'
    )
  );
  assert.equal(profileModalSrc.includes('Firebase Storage कॉन्फ़िगरेशन प्रतीक्षारत है'), false);

  // Ordered fields 1 -> 6
  const posUsername = profileModalSrc.indexOf('comm-prof-username');
  const posDisplay = profileModalSrc.indexOf('comm-prof-name');
  const posCity = profileModalSrc.indexOf('comm-prof-city');
  const posPhoto = profileModalSrc.indexOf('community-photo-box');
  const posBio = profileModalSrc.indexOf('comm-prof-bio');
  const posSocial = profileModalSrc.indexOf('community-social-grid');
  assert.ok(
    posUsername > 0 &&
      posUsername < posDisplay &&
      posDisplay < posCity &&
      posCity < posPhoto &&
      posPhoto < posBio &&
      posBio < posSocial
  );

  // 3-tier avatar fallback defaults to 'logo' (/logo-512.png) when primarySrc is absent
  assert.ok(avatarSrc.includes("primarySrc ? 'custom' : 'logo'"));

  // Visible Logout controls & handleLogout handler
  assert.ok(workspaceSrc.includes('handleLogout'));
  assert.ok(workspaceSrc.includes('signOutCommunity()'));
  assert.ok(workspaceSrc.includes('<span>लॉगआउट</span>'));
  assert.ok(communityCss.includes('.community-modal-actions'));
  assert.ok(communityCss.includes('.community-logout-card-btn'));
});

test('Client 13. Social UI Redesign: Quick Composer, 3-Column Desktop Layout, Trending Widget, 4 Post-Type Cards & Collapsible Optional Links', () => {
  const workspaceSrc = fs.readFileSync(path.join(ROOT, 'src/components/community/CommunityWorkspace.tsx'), 'utf8');
  const postModalSrc = fs.readFileSync(path.join(ROOT, 'src/components/community/CommunityPostModal.tsx'), 'utf8');
  const postCardSrc = fs.readFileSync(path.join(ROOT, 'src/components/community/CommunityPostCard.tsx'), 'utf8');
  const profileViewSrc = fs.readFileSync(path.join(ROOT, 'src/components/community/CommunityProfileView.tsx'), 'utf8');
  const communityCss = fs.readFileSync(path.join(ROOT, 'src/styles/community.css'), 'utf8');

  // Homepage quick composer, 3-column social rails, hero Join CTA & trending widget
  assert.ok(workspaceSrc.includes('community-quick-composer'));
  assert.ok(workspaceSrc.includes('community-left-rail'));
  assert.ok(workspaceSrc.includes('community-right-rail'));
  assert.ok(workspaceSrc.includes('Trending Discussions'));
  assert.ok(workspaceSrc.includes('Join Community (Google Sign-In)'));

  // Create Post Modal: 4 post-type cards + structured sections A-D + collapsible reference links
  assert.ok(postModalSrc.includes('POST_TYPE_CARDS'));
  assert.ok(postModalSrc.includes('community-post-type-grid'));
  assert.ok(postModalSrc.includes('Section A'));
  assert.ok(postModalSrc.includes('Section B'));
  assert.ok(postModalSrc.includes('Section C'));
  assert.ok(postModalSrc.includes('Section D'));
  assert.ok(postModalSrc.includes('aria-expanded={showReferenceSection}'));
  assert.ok(postModalSrc.includes('initialCategory'));

  // Post Card & Profile Hero polish + no false upload claims
  assert.ok(postCardSrc.includes('community-post-card'));
  assert.ok(postCardSrc.includes('community-link-preview-card'));
  assert.ok(profileViewSrc.includes('community-profile-banner'));
  assert.equal(postModalSrc.includes('Direct Auto-Publish'), false);

  // Responsive breakpoints & overflow protection in CSS
  assert.ok(communityCss.includes('@media (min-width: 1024px)'));
  assert.ok(communityCss.includes('@media (min-width: 768px)'));
  assert.ok(communityCss.includes('@media (max-width: 639px)'));
  assert.ok(communityCss.includes('@media (max-width: 479px)'));
  assert.ok(communityCss.includes('overflow-x: clip'));
  assert.ok(communityCss.includes('min-height: 44px'));
});

test('Client 14. Sitemap Audit Recognizes Pre-Rendered Community Profile/Post HTML & Flags True Orphans', async () => {
  const { classifyCommunitySnapshotPath, validateCommunitySnapshotHtml } = await import(
    '../scripts/audit-sitemap.mjs'
  );
  const fakeDist = path.join(TMP_DIR, 'dist-fixture');

  const profileRes = classifyCommunitySnapshotPath({
    filePath: path.join(fakeDist, 'community', '@sainiwalaa.in.html'),
    distDir: fakeDist,
    urlUtils
  });
  assert.equal(profileRes.isCommunitySnapshot, true);
  assert.equal(profileRes.kind, 'profile');
  assert.equal(profileRes.routePath, '/community/@sainiwalaa.in');
  assert.equal(profileRes.canonicalPath, '/community/@sainiwalaa.in');
  assert.deepEqual(profileRes.allowedRobots, ['index, follow', 'noindex, follow']);

  const postRes = classifyCommunitySnapshotPath({
    filePath: path.join(fakeDist, 'community', 'post', 'HmjW9bHJ7b7jUGQx60Tw.html'),
    distDir: fakeDist,
    urlUtils
  });
  assert.equal(postRes.isCommunitySnapshot, true);
  assert.equal(postRes.kind, 'post');
  assert.equal(postRes.routePath, '/community/post/HmjW9bHJ7b7jUGQx60Tw');
  assert.equal(postRes.canonicalPath, '/community/post/HmjW9bHJ7b7jUGQx60Tw');
  assert.deepEqual(postRes.allowedRobots, ['index, follow']);

  // Validate HTML matching prerender-seo.mjs output passes cleanly
  const validProfileHtml = `<!doctype html><html lang="hi"><head>
    <title>SAINIWALAA (@sainiwalaa.in) – SAINIWALAA</title>
    <meta name="description" content="Official SAINIWALAA Community profile" />
    <meta name="robots" content="index, follow" />
    <link rel="canonical" href="https://sainiwalaa-deals-27762.web.app/community/@sainiwalaa.in" />
    <script id="sainiwalaa-ld-json" type="application/ld+json">{"@graph":[{"@type":"Organization"}]}</script>
    <link rel="stylesheet" href="/assets/index-abc123.css" />
    <link rel="stylesheet" href="/assets/CommunityWorkspace-def456.css" />
  </head><body>
    <div id="root" data-ssr-path="/community/@sainiwalaa.in"><div>Profile Shell</div></div>
    <script type="module" src="/assets/index-abc123.js"></script>
  </body></html>`;
  assert.deepEqual(
    validateCommunitySnapshotHtml({ html: validProfileHtml, snapshotRoute: profileRes }),
    []
  );

  // Thin profile with noindex, follow is also allowed
  assert.deepEqual(
    validateCommunitySnapshotHtml({
      html: validProfileHtml.replace('content="index, follow"', 'content="noindex, follow"'),
      snapshotRoute: profileRes
    }),
    []
  );

  const validPostHtml = `<!doctype html><html lang="hi"><head>
    <title>Best Deal Alert – SAINIWALAA</title>
    <meta name="description" content="Verified post discussion summary on SAINIWALAA." />
    <meta name="robots" content="index, follow" />
    <link rel="canonical" href="https://sainiwalaa-deals-27762.web.app/community/post/HmjW9bHJ7b7jUGQx60Tw" />
    <script id="sainiwalaa-ld-json" type="application/ld+json">{"@graph":[{"@type":"WebSite"}]}</script>
    <link rel="stylesheet" href="/assets/index-abc123.css" />
    <link rel="stylesheet" href="/assets/CommunityWorkspace-def456.css" />
  </head><body>
    <div id="root" data-ssr-path="/community/post/HmjW9bHJ7b7jUGQx60Tw"><div>Post Shell</div></div>
    <script type="module" src="/assets/index-abc123.js"></script>
  </body></html>`;
  assert.deepEqual(
    validateCommunitySnapshotHtml({ html: validPostHtml, snapshotRoute: postRes }),
    []
  );

  // Tampered canonical or robots on post HTML must be caught
  assert.ok(
    validateCommunitySnapshotHtml({
      html: validPostHtml.replace('content="index, follow"', 'content="noindex, follow"'),
      snapshotRoute: postRes
    }).length > 0
  );

  // Genuinely invalid / orphaned HTML files (including inside dist/community/) must NOT be bypassed
  for (const orphanRel of [
    'community/orphan.html',
    'community/index.html',
    'community/@.sainiwalaa.html',
    'community/@saini..walaa.html',
    'community/@UpperCase.html',
    'community/post/a.html',
    'community/post/nested/HmjW9bHJ7b7jUGQx60Tw.html',
    'community/post/bad$id.html',
    'fake-page.html'
  ]) {
    const res = classifyCommunitySnapshotPath({
      filePath: path.join(fakeDist, orphanRel),
      distDir: fakeDist,
      urlUtils
    });
    assert.equal(res.isCommunitySnapshot, false, `Expected ${orphanRel} to be flagged as orphan`);
  }
});

test('Client 15. Independent Social Network Redesign: Violet/Mint Theme, Three-Dot Menu, Social Composer, Tablet 2-Col Grid & Single Logout', () => {
  const workspaceSrc = fs.readFileSync(path.join(ROOT, 'src/components/community/CommunityWorkspace.tsx'), 'utf8');
  const postCardSrc = fs.readFileSync(path.join(ROOT, 'src/components/community/CommunityPostCard.tsx'), 'utf8');
  const postModalSrc = fs.readFileSync(path.join(ROOT, 'src/components/community/CommunityPostModal.tsx'), 'utf8');
  const communityCss = fs.readFileSync(path.join(ROOT, 'src/styles/community.css'), 'utf8');

  // Independent Violet & Mint social media palette tokens in community.css
  for (const token of ['#F4F1FA', '#6D4AFF', '#5135C9', '#20BFA9', '#FFFFFF', '#24213A', '#85819A', '#EAE6F2', '#EEE9FF']) {
    assert.ok(communityCss.includes(token), `Expected social theme token ${token} in community.css`);
  }

  // Zero leftover Deals Navy/Amber palette tokens in community.css
  for (const legacyToken of ['#101D35', '#1B2B49', '#F4B942', '#F5F7FB', '#E5EAF1', '#172033']) {
    assert.equal(communityCss.includes(legacyToken), false, `Legacy Deals token ${legacyToken} should not appear in community.css`);
  }

  // Independent social network header & brand mark
  assert.ok(workspaceSrc.includes('community-brand-btn'));
  assert.ok(workspaceSrc.includes('Social Community'));

  // Prominent social composer card with Photo URL quick action & Publish button
  assert.ok(workspaceSrc.includes('क्या साझा करना चाहते हैं?'));
  assert.ok(workspaceSrc.includes('Photo URL'));
  assert.ok(workspaceSrc.includes('Publish'));
  assert.ok(postModalSrc.includes('focusImages'));

  // Three-dot post menu with permission-gated existing actions
  assert.ok(postCardSrc.includes('MoreHorizontal'));
  assert.ok(postCardSrc.includes('community-menu-popover'));

  // Tablet 2-column breakpoint between 768px and 1023px
  assert.ok(communityCss.includes('@media (min-width: 768px) and (max-width: 1023px)'));

  // Zero duplicate Logout control in topbar (Logout lives cleanly inside Account Card)
  assert.equal(workspaceSrc.includes('community-logout-nav-btn'), false);
  assert.ok(workspaceSrc.includes('community-logout-card-btn'));

  // Empty Trending Discussions placeholder removed; rendered only when trendingDiscussions.length > 0
  assert.ok(workspaceSrc.includes('trendingDiscussions.length > 0'));
  assert.equal(workspaceSrc.includes('लोकप्रिय चर्चाएँ लोड होने पर यहाँ दिखाई देंगी।'), false);

  // Sidebar Top Contributors hidden when activeTab === 'contributors' to prevent duplication
  assert.ok(workspaceSrc.includes("activeTab !== 'contributors' && contributorRanking.length > 0"));

  // Post Composer Modal renders author avatar cleanly in header
  assert.ok(postModalSrc.includes('<CommunityAvatar'));
  assert.ok(postModalSrc.includes('community-composer-identity'));
});

test('Client 16. SSR Firebase Config Detection (No window Dependency), Browser-Only SDK Init & Zero Public Technical Warnings', async () => {
  const { pathToFileURL } = await import('node:url');

  async function loadFirebaseClientWithEnv(envDefines, tag) {
    const outFile = path.join(TMP_DIR, `firebaseClient_${tag}.mjs`);
    const mockFirebasePlugin = {
      name: 'mock-firebase-sdk',
      setup(build) {
        build.onResolve({ filter: /^firebase\// }, (args) => ({
          path: args.path,
          namespace: 'mock-firebase'
        }));
        build.onLoad({ filter: /.*/, namespace: 'mock-firebase' }, (args) => {
          if (args.path === 'firebase/app') {
            return {
              contents: `
                globalThis.__fbTestInitCounts = globalThis.__fbTestInitCounts || { app: 0, auth: 0, db: 0 };
                export function getApps() { return []; }
                export function getApp() { return { name: 'mock' }; }
                export function initializeApp() {
                  globalThis.__fbTestInitCounts.app += 1;
                  return { name: 'mock' };
                }
              `,
              loader: 'js'
            };
          }
          if (args.path === 'firebase/auth') {
            return {
              contents: `
                export const browserLocalPersistence = {};
                export const browserSessionPersistence = {};
                export const indexedDBLocalPersistence = {};
                export function getAuth() {
                  globalThis.__fbTestInitCounts.auth += 1;
                  return {};
                }
                export function connectAuthEmulator() {}
                export function getRedirectResult() { return Promise.resolve(null); }
                export function setPersistence() { return Promise.resolve(); }
              `,
              loader: 'js'
            };
          }
          return {
            contents: `
              export function getFirestore() {
                globalThis.__fbTestInitCounts.db += 1;
                return {};
              }
              export function connectFirestoreEmulator() {}
            `,
            loader: 'js'
          };
        });
      }
    };

    await esbuild.build({
      entryPoints: [path.join(ROOT, 'src/services/firebaseClient.ts')],
      outfile: outFile,
      bundle: true,
      platform: 'node',
      format: 'esm',
      target: 'node20',
      plugins: [mockFirebasePlugin],
      define: envDefines,
      logLevel: 'silent'
    });

    return import(pathToFileURL(outFile).href);
  }

  globalThis.__fbTestInitCounts = { app: 0, auth: 0, db: 0 };
  const prevWindow = globalThis.window;
  delete globalThis.window;

  try {
    // Case A: Configured VITE_FIREBASE_* during SSR (typeof window === 'undefined')
    const configuredMod = await loadFirebaseClientWithEnv(
      {
        'import.meta.env.VITE_FIREBASE_API_KEY': JSON.stringify('test-api-key'),
        'import.meta.env.VITE_FIREBASE_AUTH_DOMAIN': JSON.stringify('example.firebaseapp.com'),
        'import.meta.env.VITE_FIREBASE_PROJECT_ID': JSON.stringify('demo-project'),
        'import.meta.env.VITE_FIREBASE_APP_ID': JSON.stringify('1:123:web:abc'),
        'import.meta.env.VITE_FIREBASE_STORAGE_BUCKET': JSON.stringify(''),
        'import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID': JSON.stringify(''),
        'import.meta.env.VITE_FIREBASE_USE_EMULATOR': JSON.stringify('')
      },
      'configured'
    );

    assert.equal(configuredMod.isFirebaseConfigured(), true);
    assert.deepEqual(configuredMod.getMissingFirebaseEnvKeys(), []);
    assert.equal(configuredMod.getFirebaseAppInstance(), null);
    assert.equal(configuredMod.getFirebaseAuthInstance(), null);
    assert.equal(configuredMod.getFirestoreDbInstance(), null);
    assert.deepEqual(globalThis.__fbTestInitCounts, { app: 0, auth: 0, db: 0 });

    // Case B: Missing VITE_FIREBASE_* during SSR & client
    const missingMod = await loadFirebaseClientWithEnv(
      {
        'import.meta.env.VITE_FIREBASE_API_KEY': JSON.stringify(''),
        'import.meta.env.VITE_FIREBASE_AUTH_DOMAIN': JSON.stringify(''),
        'import.meta.env.VITE_FIREBASE_PROJECT_ID': JSON.stringify(''),
        'import.meta.env.VITE_FIREBASE_APP_ID': JSON.stringify(''),
        'import.meta.env.VITE_FIREBASE_STORAGE_BUCKET': JSON.stringify(''),
        'import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID': JSON.stringify(''),
        'import.meta.env.VITE_FIREBASE_USE_EMULATOR': JSON.stringify('')
      },
      'missing'
    );

    assert.equal(missingMod.isFirebaseConfigured(), false);
    assert.deepEqual(missingMod.getMissingFirebaseEnvKeys(), [
      'VITE_FIREBASE_API_KEY',
      'VITE_FIREBASE_AUTH_DOMAIN',
      'VITE_FIREBASE_PROJECT_ID',
      'VITE_FIREBASE_APP_ID'
    ]);
    assert.equal(missingMod.getFirebaseAppInstance(), null);
    assert.deepEqual(globalThis.__fbTestInitCounts, { app: 0, auth: 0, db: 0 });
  } finally {
    delete globalThis.__fbTestInitCounts;
    if (prevWindow !== undefined) {
      globalThis.window = prevWindow;
    }
  }

  // Verify ZERO raw technical config errors remain in public Community UI or user-facing service messages
  const workspaceSrc = fs.readFileSync(path.join(ROOT, 'src/components/community/CommunityWorkspace.tsx'), 'utf8');
  const serviceSrc = fs.readFileSync(path.join(ROOT, 'src/services/communityService.ts'), 'utf8');

  for (const forbidden of [
    'Firebase Web Configuration प्रतीक्षारत है',
    'Build Secrets',
    '.env.local',
    'missingEnvKeys',
    'typeof window !== \'undefined\' ? isFirebaseConfigured() : false'
  ]) {
    assert.equal(workspaceSrc.includes(forbidden), false, `Forbidden internal string in CommunityWorkspace.tsx: ${forbidden}`);
  }

  assert.ok(
    workspaceSrc.includes('कम्युनिटी सेवा अभी उपलब्ध नहीं है। कृपया कुछ समय बाद पुनः प्रयास करें।')
  );
  assert.equal(serviceSrc.includes('कृपया VITE_FIREBASE_* सेटिंग्स जोड़ें'), false);
  assert.equal(serviceSrc.includes('VITE_FIREBASE_STORAGE_BUCKET और storage.rules'), false);
});

