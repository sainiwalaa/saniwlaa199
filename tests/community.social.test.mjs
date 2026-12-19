import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import esbuild from 'esbuild';

const require = createRequire(import.meta.url);
const ROOT = process.cwd();
const TMP_DIR = fs.mkdtempSync(path.join(os.tmpdir(), 'sainiwalaa-social-test-'));

esbuild.buildSync({
  entryPoints: {
    socialService: path.join(ROOT, 'src/services/socialAccountsService.ts'),
    safeUtils: path.join(ROOT, 'src/utils/communitySafeUtils.ts')
  },
  outdir: TMP_DIR,
  bundle: true,
  platform: 'node',
  format: 'cjs',
  outExtension: { '.js': '.cjs' },
  target: 'node20',
  logLevel: 'silent'
});

const social = require(path.join(TMP_DIR, 'socialService.cjs'));
const safeUtils = require(path.join(TMP_DIR, 'safeUtils.cjs'));

test.after(() => {
  try {
    fs.rmSync(TMP_DIR, { recursive: true, force: true });
  } catch {
    // Ignore cleanup errors
  }
});

function createMemoryStorage() {
  const map = new Map();
  return {
    getItem(k) {
      return map.has(k) ? map.get(k) : null;
    },
    setItem(k, v) {
      map.set(k, String(v));
    },
    removeItem(k) {
      map.delete(k);
    }
  };
}

test('Social 1. Detects All 12 Supported Platforms Accurately & Flags Ambiguous Handles', () => {
  const cases = [
    ['https://instagram.com/rahul.jaipur', 'instagram', 'rahul.jaipur'],
    ['https://www.facebook.com/rahul.saini', 'facebook', 'rahul.saini'],
    ['https://youtube.com/@sainiwalaa', 'youtube', '@sainiwalaa'],
    ['https://x.com/sainiwalaa', 'x', 'sainiwalaa'],
    ['https://twitter.com/SainiWalaa', 'x', 'sainiwalaa'],
    ['https://t.me/sainiwalaa_deals', 'telegram', 'sainiwalaa_deals'],
    ['https://whatsapp.com/channel/0029VaAbCdEfGh', 'whatsapp', 'channel/0029VaAbCdEfGh'],
    ['https://chat.whatsapp.com/InviteCode12345', 'whatsapp', 'group-invite'],
    ['https://www.linkedin.com/in/rahul-saini-123/', 'linkedin', 'rahul-saini-123'],
    ['https://www.pinterest.com/sainiwalaa/', 'pinterest', 'sainiwalaa'],
    ['https://github.com/octocat', 'github', 'octocat'],
    ['https://www.snapchat.com/add/rahul_snap', 'snapchat', 'rahul_snap'],
    ['https://www.threads.net/@rahul.jaipur', 'threads', 'rahul.jaipur'],
    ['https://example.org/about', 'website', 'example.org']
  ];

  for (const [input, expectedPlatform, expectedUser] of cases) {
    const res = social.detectSocialPlatform(input);
    assert.equal(res.platform, expectedPlatform, `Expected platform ${expectedPlatform} for ${input}`);
    assert.equal(res.extractedUsername, expectedUser, `Expected username ${expectedUser} for ${input}`);
    assert.equal(res.error, undefined, `Did not expect error for ${input}`);
    assert.equal(res.requiresPlatformSelection, false);
  }

  // Ambiguous @handle without selected platform MUST ask user to select platform
  const ambiguous = social.detectSocialPlatform('@rahul_saini');
  assert.equal(ambiguous.platform, null);
  assert.equal(ambiguous.inputKind, 'handle');
  assert.equal(ambiguous.requiresPlatformSelection, true);
  assert.equal(ambiguous.parsedUrl, '');

  // Same @handle WITH selected platform resolves cleanly
  const withSelected = social.detectSocialPlatform('@rahul_saini', 'x');
  assert.equal(withSelected.platform, 'x');
  assert.equal(withSelected.parsedUrl, 'https://x.com/rahul_saini');
});

test('Social 2. Platform-Specific URL Generation & Strict Non-Invention for LinkedIn/WhatsApp/Website', () => {
  assert.equal(social.generateSocialProfileUrl('instagram', '  @Rahul.Saini  ').profileUrl, 'https://www.instagram.com/rahul.saini/');
  assert.equal(social.generateSocialProfileUrl('youtube', 'MyChannel').profileUrl, 'https://www.youtube.com/@MyChannel');
  assert.equal(social.generateSocialProfileUrl('facebook', 'rahul.page').profileUrl, 'https://www.facebook.com/rahul.page');
  assert.equal(social.generateSocialProfileUrl('x', '@saini_x').profileUrl, 'https://x.com/saini_x');
  assert.equal(social.generateSocialProfileUrl('telegram', '@deals_hub').profileUrl, 'https://t.me/deals_hub');
  assert.equal(social.generateSocialProfileUrl('github', 'OctoCat').profileUrl, 'https://github.com/octocat');
  assert.equal(social.generateSocialProfileUrl('threads', '@rahul.t').profileUrl, 'https://www.threads.net/@rahul.t');
  assert.equal(social.generateSocialProfileUrl('pinterest', 'saini_pins').profileUrl, 'https://www.pinterest.com/saini_pins/');
  assert.equal(social.generateSocialProfileUrl('snapchat', 'saini_snap').profileUrl, 'https://www.snapchat.com/add/saini_snap');

  // LinkedIn must NOT invent URL from bare username
  assert.equal(social.generateSocialProfileUrl('linkedin', 'rahul-saini').valid, false);
  assert.equal(
    social.generateSocialProfileUrl('linkedin', 'https://www.linkedin.com/in/rahul-saini').profileUrl,
    'https://www.linkedin.com/in/rahul-saini'
  );

  // Website must require full HTTPS URL
  assert.equal(social.generateSocialProfileUrl('website', 'myblog').valid, false);
  assert.equal(social.generateSocialProfileUrl('website', 'https://myblog.in').profileUrl, 'https://myblog.in/');

  // WhatsApp detects phone number links and masks digits unless consented
  const waPhone = social.parseSocialProfileUrl('https://wa.me/919876543210');
  assert.equal(waPhone.valid, true);
  assert.equal(waPhone.containsPhoneNumber, true);
  assert.equal(social.isWhatsAppPhoneUrl('https://wa.me/919876543210'), true);
  assert.equal(social.maskWhatsAppDisplayLabel('https://wa.me/919876543210', false), 'WhatsApp (Consent आवश्यक)');
  assert.equal(social.maskWhatsAppDisplayLabel('https://wa.me/919876543210', true), 'WhatsApp •••3210');

  // Unconsented WhatsApp phone link is stripped during sanitization/save
  assert.equal(
    social.sanitizeSocialAccountEntry({
      platform: 'whatsapp',
      username: 'wa-3210',
      profileUrl: 'https://wa.me/919876543210',
      discoveryStatus: 'unavailable',
      whatsappPhoneConsent: false
    }),
    null
  );
  // Consented WhatsApp phone link succeeds
  assert.ok(
    social.sanitizeSocialAccountEntry({
      platform: 'whatsapp',
      username: 'wa-3210',
      profileUrl: 'https://wa.me/919876543210',
      discoveryStatus: 'unavailable',
      whatsappPhoneConsent: true
    })
  );
});

test('Social 3. Rejects Invalid, Non-HTTPS, Malicious & Mismatched-Domain URLs', () => {
  for (const bad of [
    'javascript:alert(1)',
    'data:text/html,<script>alert(1)</script>',
    'vbscript:msgbox(1)',
    'file:///etc/passwd',
    'http://instagram.com/rahul',
    'https://instagram.com/reel/ABC123',
    'https://x.com/explore',
    'https://github.com/octocat/hello-world',
    'https://www.linkedin.com/feed/'
  ]) {
    const parsed = social.parseSocialProfileUrl(bad);
    assert.equal(parsed.valid, false, `Expected ${bad} to be rejected`);
  }

  // Domain mismatch rejected by validateSocialProfileUrl
  const mismatch = social.validateSocialProfileUrl('instagram', 'https://github.com/octocat');
  assert.equal(mismatch.valid, false);
});

test('Social 4. Real GitHub Adapter Discovery (Verified, 404, Rate-Limit, Timeout & Unsafe Avatar Stripped)', async () => {
  // 200 Verified
  const okRes = await social.fetchPublicSocialProfile('github', 'octocat', {
    fetchImpl: async () => ({
      ok: true,
      status: 200,
      json: async () => ({
        login: 'octocat',
        name: 'The Octocat',
        avatar_url: 'https://avatars.githubusercontent.com/u/583231?v=4',
        html_url: 'https://github.com/octocat',
        followers: 15000,
        public_repos: 8
      })
    })
  });
  assert.equal(okRes.discoveryStatus, 'verified');
  assert.equal(okRes.displayName, 'The Octocat');
  assert.equal(okRes.avatarUrl, 'https://avatars.githubusercontent.com/u/583231?v=4');
  assert.equal(okRes.discoverySource, 'github-public-api');
  assert.equal(okRes.publicReposCount, 8);

  // Unsafe avatar_url stripped cleanly
  const unsafeAvatarRes = await social.fetchPublicSocialProfile('github', 'octocat', {
    fetchImpl: async () => ({
      ok: true,
      status: 200,
      json: async () => ({
        login: 'octocat',
        name: 'Octo',
        avatar_url: 'javascript:alert(1)',
        html_url: 'https://github.com/octocat'
      })
    })
  });
  assert.equal(unsafeAvatarRes.avatarUrl, undefined);

  // 404 Not Found
  const notFound = await social.fetchPublicSocialProfile('github', 'nonexistent-user-xyz-999', {
    fetchImpl: async () => ({ ok: false, status: 404 })
  });
  assert.equal(notFound.discoveryStatus, 'not-found');

  // 403/429 Rate Limited
  const rateLimited = await social.fetchPublicSocialProfile('github', 'octocat', {
    fetchImpl: async () => ({ ok: false, status: 429 })
  });
  assert.equal(rateLimited.discoveryStatus, 'rate-limited');

  // Abort/Timeout falls back safely
  const aborted = await social.fetchPublicSocialProfile('github', 'octocat', {
    fetchImpl: async () => {
      const e = new Error('Aborted');
      e.name = 'AbortError';
      throw e;
    }
  });
  assert.equal(aborted.discoveryStatus, 'unavailable');

  // Non-GitHub platform returns exact honest unavailable Hindi message
  const igRes = await social.fetchPublicSocialProfile('instagram', 'rahul.saini');
  assert.equal(igRes.discoveryStatus, 'unavailable');
  assert.equal(igRes.discoveryNote, social.SOCIAL_UNAVAILABLE_MESSAGE);
});

test('Social 5. Multiple Accounts Per Platform, Duplicate Prevention, Save/Reload, Edit/Delete & Backward Compatibility', () => {
  const storage = createMemoryStorage();
  const uid = 'uid_social_1';
  const otherUid = 'uid_social_2';

  const accounts = [
    {
      id: 'sa_instagram_1',
      platform: 'instagram',
      username: 'rahul.main',
      profileUrl: 'https://www.instagram.com/rahul.main/',
      discoveryStatus: 'unavailable',
      updatedAt: 100
    },
    {
      id: 'sa_instagram_dup',
      platform: 'instagram',
      username: 'rahul.main',
      profileUrl: 'https://www.instagram.com/rahul.main',
      discoveryStatus: 'unavailable',
      updatedAt: 101
    },
    {
      id: 'sa_instagram_2',
      platform: 'instagram',
      username: 'rahul.deals',
      profileUrl: 'https://www.instagram.com/rahul.deals/',
      discoveryStatus: 'unavailable',
      updatedAt: 102
    },
    {
      id: 'sa_github_1',
      platform: 'github',
      username: 'octocat',
      profileUrl: 'https://github.com/octocat',
      displayName: 'The Octocat',
      avatarUrl: 'https://avatars.githubusercontent.com/u/583231?v=4',
      discoveryStatus: 'verified',
      discoverySource: 'github-public-api',
      updatedAt: 103
    },
    {
      id: 'sa_telegram_1',
      platform: 'telegram',
      username: 'sainiwalaa_alerts',
      profileUrl: 'https://t.me/sainiwalaa_alerts',
      discoveryStatus: 'unavailable',
      updatedAt: 104
    }
  ];

  // Save sanitizes & removes accidental duplicate while keeping TWO distinct Instagram accounts
  const saved = social.saveSocialAccounts(uid, accounts, { storage });
  assert.equal(saved.sanitizedAccounts.length, 4);
  assert.equal(saved.sanitizedAccounts.filter(a => a.platform === 'instagram').length, 2);
  assert.equal(saved.extendedSyncPendingRules, true);

  // Legacy Firestore socialLinks contains ONLY the 4 rule-approved keys!
  assert.deepEqual(Object.keys(saved.legacySocialLinks).sort(), [
    'facebook',
    'instagram',
    'website',
    'youtube'
  ]);
  assert.equal(saved.legacySocialLinks.instagram, 'https://www.instagram.com/rahul.main/');
  assert.equal(safeUtils.validateSocialLinks(saved.legacySocialLinks).valid, true);

  // Reload merges owner saved entries cleanly
  const reloaded = social.loadSocialAccounts(uid, saved.legacySocialLinks, undefined, {
    isCurrentOwner: true,
    storage
  });
  assert.equal(reloaded.length, 4);

  // Public visitor / different user does NOT read uid's local extended cache — only Firestore socialLinks!
  const publicVisitorView = social.loadSocialAccounts(uid, saved.legacySocialLinks, undefined, {
    isCurrentOwner: false,
    storage
  });
  assert.equal(publicVisitorView.length, 1);
  assert.equal(publicVisitorView[0].platform, 'instagram');

  // Different UID has clean isolated storage
  const otherUserView = social.loadSocialAccounts(otherUid, { instagram: '', facebook: '', youtube: '', website: '' }, undefined, {
    isCurrentOwner: true,
    storage
  });
  assert.equal(otherUserView.length, 0);

  // Legacy profile backward compatibility (old profile with only socialLinks)
  const legacyOnly = social.loadSocialAccounts('legacy_uid', {
    instagram: 'https://instagram.com/olduser',
    facebook: '',
    youtube: 'https://youtube.com/@oldchannel',
    website: 'https://oldsite.in'
  }, undefined, { isCurrentOwner: true, storage });
  assert.equal(legacyOnly.length, 3);
  assert.deepEqual(legacyOnly.map(a => a.platform), ['instagram', 'youtube', 'website']);

  // Delete single entry leaves remaining accounts intact
  const afterDelete = social.deleteSocialAccount(uid, 'sa_instagram_1', reloaded, { storage });
  assert.equal(afterDelete.accounts.length, 3);
  assert.equal(afterDelete.legacySocialLinks.instagram, 'https://www.instagram.com/rahul.deals/');
});

test('Social 6. UI Components Wire All 12 Icons, Exact Unavailable Copy & Preserve Field Order', () => {
  const iconSrc = fs.readFileSync(path.join(ROOT, 'src/components/community/SocialBrandIcon.tsx'), 'utf8');
  const managerSrc = fs.readFileSync(path.join(ROOT, 'src/components/community/SmartSocialLinksManager.tsx'), 'utf8');
  const profileModalSrc = fs.readFileSync(path.join(ROOT, 'src/components/community/CommunityProfileModal.tsx'), 'utf8');
  const profileViewSrc = fs.readFileSync(path.join(ROOT, 'src/components/community/CommunityProfileView.tsx'), 'utf8');
  const communityCss = fs.readFileSync(path.join(ROOT, 'src/styles/community.css'), 'utf8');

  for (const pid of [
    'instagram',
    'facebook',
    'youtube',
    'x',
    'telegram',
    'whatsapp',
    'linkedin',
    'pinterest',
    'github',
    'snapchat',
    'threads',
    'website'
  ]) {
    assert.ok(iconSrc.includes(`'${pid}'`), `Missing icon entry for ${pid}`);
  }

  assert.ok(managerSrc.includes('अपना Username या Social Media Profile Link डालें'));
  assert.ok(managerSrc.includes('Add Social Account'));
  assert.ok(managerSrc.includes('Fetch Profile'));
  assert.ok(managerSrc.includes('Open Profile'));
  assert.ok(profileModalSrc.includes('<SmartSocialLinksManager'));
  assert.ok(profileViewSrc.includes('community-public-social-grid'));
  assert.ok(profileViewSrc.includes('rel="noopener noreferrer ugc"'));
  assert.ok(communityCss.includes('.community-public-social-grid'));
  assert.equal(communityCss.includes('#101D35'), false);
  assert.equal(communityCss.includes('#F4B942'), false);
});

test('Social 7. Phase 1 Security Hardening Regressions (Sanitization, Avatar Allowlist, Honest Wording, WhatsApp Consent Gate, Post-Write Cache & Local-Only Labels)', async () => {
  // 1. Strict GitHub avatar allowlist
  assert.equal(
    social.isAllowedGitHubAvatarUrl('https://avatars.githubusercontent.com/u/583231?v=4'),
    true
  );
  for (const badAvatar of [
    'https://evil.example.com/avatar.png',
    'https://avatars.githubusercontent.com.evil.com/u/1',
    'https://evilavatars.githubusercontent.com/u/1',
    'http://avatars.githubusercontent.com/u/583231?v=4',
    'https://user:pass@avatars.githubusercontent.com/u/1',
    'https://avatars.githubusercontent.com:8443/u/1',
    'javascript:alert(1)',
    'data:image/svg+xml,<svg></svg>'
  ]) {
    assert.equal(
      social.isAllowedGitHubAvatarUrl(badAvatar),
      false,
      `Expected disallowed GitHub avatar URL: ${badAvatar}`
    );
  }

  // 2. fetchGitHubPublicProfile drops non-avatars.githubusercontent.com HTTPS avatar & uses honest wording
  const thirdPartyAvatarRes = await social.fetchPublicSocialProfile('github', 'octocat', {
    fetchImpl: async () => ({
      ok: true,
      status: 200,
      json: async () => ({
        login: 'octocat',
        name: 'Octocat',
        avatar_url: 'https://evil.example.com/tracker.png',
        html_url: 'https://github.com/octocat'
      })
    })
  });
  assert.equal(thirdPartyAvatarRes.avatarUrl, undefined);
  assert.ok(thirdPartyAvatarRes.discoveryNote.includes('स्वामित्व की पुष्टि नहीं'));
  assert.equal(thirdPartyAvatarRes.discoveryNote.includes('अकाउंट की पुष्टि हुई'), false);

  // 3. sanitizeSocialAccountsList strips malformed, spoofed, non-allowlisted & unconsented entries
  const sanitizedList = social.sanitizeSocialAccountsList([
    null,
    'not-an-object',
    [],
    {
      id: 'sa_ig_bad',
      platform: 'instagram',
      username: 'spoofed',
      profileUrl: 'https://www.instagram.com/spoofed/',
      discoveryStatus: 'verified',
      displayName: 'Fake Verified',
      avatarUrl: 'https://avatars.githubusercontent.com/u/1',
      followersCount: 99999
    },
    {
      id: 'sa_gh_evil_avatar',
      platform: 'github',
      username: 'octocat',
      profileUrl: 'https://github.com/octocat',
      discoveryStatus: 'verified',
      avatarUrl: 'https://evil.example.com/pwn.png'
    },
    {
      id: 'sa_wa_noconsent',
      platform: 'whatsapp',
      username: 'wa-3210',
      profileUrl: 'https://wa.me/919876543210',
      whatsappPhoneConsent: false
    },
    {
      id: 'sa_ig_bad_domain',
      platform: 'instagram',
      username: 'evil',
      profileUrl: 'https://evil.example.com/evil'
    },
    {
      id: 'sa_tg_ok',
      platform: 'telegram',
      username: 'deals_ok',
      profileUrl: 'https://t.me/deals_ok'
    },
    {
      id: 'sa_tg_dup',
      platform: 'telegram',
      username: 'deals_ok',
      profileUrl: 'https://t.me/deals_ok/'
    }
  ]);
  assert.equal(sanitizedList.length, 3);
  const igEntry = sanitizedList.find(a => a.platform === 'instagram');
  assert.ok(igEntry);
  assert.equal(igEntry.discoveryStatus, 'url-generated');
  assert.equal(igEntry.displayName, undefined);
  assert.equal(igEntry.avatarUrl, undefined);
  assert.equal(igEntry.followersCount, undefined);
  const ghEntry = sanitizedList.find(a => a.platform === 'github');
  assert.ok(ghEntry);
  assert.equal(ghEntry.avatarUrl, undefined);
  assert.equal(sanitizedList.find(a => a.platform === 'whatsapp'), undefined);

  // 4. getLocalOnlySocialAccountIds identifies extra platforms and 2nd+ accounts on legacy platforms
  const localIds = social.getLocalOnlySocialAccountIds([
    { id: 'ig_1', platform: 'instagram', username: 'a', profileUrl: 'https://www.instagram.com/a/', discoveryStatus: 'unavailable', updatedAt: 1 },
    { id: 'ig_2', platform: 'instagram', username: 'b', profileUrl: 'https://www.instagram.com/b/', discoveryStatus: 'unavailable', updatedAt: 2 },
    { id: 'fb_1', platform: 'facebook', username: 'c', profileUrl: 'https://www.facebook.com/c', discoveryStatus: 'unavailable', updatedAt: 3 },
    { id: 'yt_1', platform: 'youtube', username: '@d', profileUrl: 'https://www.youtube.com/@d', discoveryStatus: 'unavailable', updatedAt: 4 },
    { id: 'web_1', platform: 'website', username: 'example.com', profileUrl: 'https://example.com/', discoveryStatus: 'unavailable', updatedAt: 5 },
    { id: 'gh_1', platform: 'github', username: 'octocat', profileUrl: 'https://github.com/octocat', discoveryStatus: 'verified', updatedAt: 6 }
  ]);
  assert.deepEqual(Array.from(localIds).sort(), ['gh_1', 'ig_2']);

  // 5. Source-level checks for all UI & service hardening rules
  const communityServiceSrc = fs.readFileSync(path.join(ROOT, 'src/services/communityService.ts'), 'utf8');
  const managerSrc = fs.readFileSync(path.join(ROOT, 'src/components/community/SmartSocialLinksManager.tsx'), 'utf8');
  const profileModalSrc = fs.readFileSync(path.join(ROOT, 'src/components/community/CommunityProfileModal.tsx'), 'utf8');
  const profileViewSrc = fs.readFileSync(path.join(ROOT, 'src/components/community/CommunityProfileView.tsx'), 'utf8');

  // mapUserDoc sanitizes socialAccounts
  assert.ok(communityServiceSrc.includes('sanitizeSocialAccountsList(d.socialAccounts)'));
  assert.equal(communityServiceSrc.includes('socialAccounts: d.socialAccounts'), false);

  // Honest GitHub API wording & no ownership-implying labels
  assert.ok(managerSrc.includes('Public handle found (GitHub API)'));
  assert.equal(managerSrc.includes('Confirmed via Official API'), false);
  assert.ok(profileViewSrc.includes('Public handle found (GitHub API)'));
  assert.equal(profileViewSrc.includes('Confirmed via official API'), false);

  // Avatar onError + allowlist checks
  const onErrorCount = (managerSrc.match(/onError=\{\(\) =>/g) || []).length;
  assert.ok(onErrorCount >= 2, 'Expected onError fallback on both preview and saved avatar images in SmartSocialLinksManager');
  assert.ok(managerSrc.includes('isAllowedGitHubAvatarUrl('));
  assert.ok(profileViewSrc.includes('isAllowedGitHubAvatarUrl('));

  // WhatsApp consent gate removes href when unconsented
  assert.ok(managerSrc.includes('requiresWhatsAppConsent'));
  assert.ok(managerSrc.includes('aria-disabled="true"'));
  assert.ok(profileViewSrc.includes('isWhatsAppPhoneUrl(acc.profileUrl)'));

  // Local-only label shown in both manager and own profile view
  assert.ok(managerSrc.includes('Local only — not yet public'));
  assert.ok(profileViewSrc.includes('Local only — not yet public'));

  // CommunityProfileModal saves local backup AFTER Firestore writes resolve
  // and does NOT re-save Firestore-synced accounts on ordinary existing-profile updates
  const createIdx = profileModalSrc.indexOf('await createUserProfileAtomic(');
  const updateIdx = profileModalSrc.indexOf('await updateMyUserProfile(');
  assert.ok(createIdx > 0 && updateIdx > 0);
  const createAfterIdx = profileModalSrc.indexOf('saveSocialAccounts(uid, socialAccounts)', createIdx);
  const updateFilterIdx = profileModalSrc.indexOf('saveSocialAccounts(uid, localOnlyAccounts)', updateIdx);
  const firstSaveIdx = profileModalSrc.indexOf('saveSocialAccounts(uid, socialAccounts)');
  assert.ok(firstSaveIdx > createIdx, 'saveSocialAccounts must run after createUserProfileAtomic');
  assert.ok(createAfterIdx > createIdx && createAfterIdx < updateIdx);
  assert.ok(updateFilterIdx > updateIdx, 'update branch must only persist genuinely local-only accounts');
  assert.ok(profileModalSrc.indexOf('saveSocialAccounts(uid, socialAccounts)', updateIdx) === -1);

  // Ensure localStorage is NOT cleared in these components/services
  assert.equal(profileModalSrc.includes('localStorage.clear'), false);
  assert.equal(managerSrc.includes('localStorage.clear'), false);
  assert.equal(communityServiceSrc.includes('localStorage.clear'), false);
});

