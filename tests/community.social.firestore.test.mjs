import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import assert from 'node:assert/strict';
import { pathToFileURL } from 'node:url';
import esbuild from 'esbuild';
import {
  assertFails,
  assertSucceeds,
  initializeTestEnvironment
} from '@firebase/rules-unit-testing';
import { doc, getDoc, setDoc } from 'firebase/firestore';

const ROOT = process.cwd();
const PROJECT_ID = 'demo-sainiwalaa-social-fs';
const RULES_PATH = path.resolve(ROOT, 'firestore.rules');
const TMP_DIR = fs.mkdtempSync(path.join(ROOT, '.tmp-social-fs-'));

function cleanupTmpDir() {
  try {
    fs.rmSync(TMP_DIR, { recursive: true, force: true });
  } catch {
    // Ignore cleanup errors
  }
}

process.once('exit', cleanupTmpDir);

esbuild.buildSync({
  entryPoints: {
    socialFs: path.join(ROOT, 'src/services/socialAccountsFirestore.ts'),
    socialCore: path.join(ROOT, 'src/services/socialAccountsService.ts')
  },
  outdir: TMP_DIR,
  bundle: true,
  platform: 'node',
  format: 'esm',
  outExtension: { '.js': '.mjs' },
  target: 'node20',
  external: ['firebase/firestore', 'firebase/app', 'firebase/auth'],
  logLevel: 'silent'
});

const socialFs = await import(pathToFileURL(path.join(TMP_DIR, 'socialFs.mjs')).href);
const socialCore = await import(pathToFileURL(path.join(TMP_DIR, 'socialCore.mjs')).href);

let testEnv;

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
    },
    dump() {
      return Object.fromEntries(map.entries());
    }
  };
}

async function seedProfile(uid, username, socialLinks = {}) {
  await testEnv.withSecurityRulesDisabled(async (ctx) => {
    const db = ctx.firestore();
    await setDoc(doc(db, 'usernames', username), {
      uid,
      username,
      createdAt: 1000
    });
    await setDoc(doc(db, 'users', uid), {
      uid,
      username,
      displayName: `User ${username}`,
      bio: 'Community member',
      city: 'Jaipur',
      avatarUrl: '',
      socialLinks: {
        instagram: socialLinks.instagram || '',
        facebook: socialLinks.facebook || '',
        youtube: socialLinks.youtube || '',
        website: socialLinks.website || ''
      },
      createdAt: 1000,
      updatedAt: 1000
    });
  });
}

test.before(async () => {
  const rules = fs.readFileSync(RULES_PATH, 'utf8');
  const [host, portStr] = (process.env.FIRESTORE_EMULATOR_HOST || '127.0.0.1:8085').split(':');
  testEnv = await initializeTestEnvironment({
    projectId: PROJECT_ID,
    firestore: {
      rules,
      host: host || '127.0.0.1',
      port: Number(portStr || 8085)
    }
  });
});

test.after(async () => {
  if (testEnv) {
    await testEnv.cleanup();
  }
  try {
    fs.rmSync(TMP_DIR, { recursive: true, force: true });
  } catch {
    // Ignore cleanup errors
  }
});

test.beforeEach(async () => {
  await testEnv.clearFirestore();
});

test('FS 1. CRUD with serverTimestamp(), Timestamp->number Conversion & Cross-Device Public Persistence', async () => {
  await seedProfile('uid_a', 'alice_s');
  const dbA = testEnv.authenticatedContext('uid_a').firestore();
  const guestDb = testEnv.unauthenticatedContext().firestore();

  // Create verified GitHub account + Instagram account
  const createdGh = await socialFs.createSocialAccountInFirestore(
    'uid_a',
    {
      id: 'sa_github_octo',
      platform: 'github',
      username: 'octocat',
      profileUrl: 'https://github.com/octocat',
      displayName: 'The Octocat',
      avatarUrl: 'https://avatars.githubusercontent.com/u/583231?v=4',
      discoveryStatus: 'verified',
      discoverySource: 'github-public-api',
      discoveryNote: 'GitHub Public API handle found.',
      followersCount: 15000,
      publicReposCount: 8,
      updatedAt: 123
    },
    { db: dbA }
  );
  assert.equal(createdGh.id, 'sa_github_octo');

  // Verify raw Firestore doc stores real Timestamp objects (not numbers)
  const rawSnap = await getDoc(doc(dbA, 'users', 'uid_a', 'socialAccounts', 'sa_github_octo'));
  assert.equal(typeof rawSnap.data()?.createdAt?.toMillis, 'function');
  assert.equal(typeof rawSnap.data()?.updatedAt?.toMillis, 'function');

  // Cross-device / public visitor reads back converted numeric timestamps (even with limitCount > 30 clamped to 30)
  const publicRead = await socialFs.fetchSocialAccountsFromFirestore('uid_a', {
    db: guestDb,
    limitCount: 999
  });
  assert.equal(publicRead.ok, true);
  assert.equal(publicRead.accounts.length, 1);
  assert.equal(typeof publicRead.accounts[0].createdAt, 'number');
  assert.equal(typeof publicRead.accounts[0].updatedAt, 'number');
  assert.ok(publicRead.accounts[0].createdAt > 1_600_000_000_000);
  assert.equal(publicRead.accounts[0].displayName, 'The Octocat');

  // Duplicate prevention rejects adding same platform+URL again
  await assert.rejects(
    socialFs.createSocialAccountInFirestore(
      'uid_a',
      {
        id: 'sa_github_dup',
        platform: 'github',
        username: 'octocat',
        profileUrl: 'https://github.com/octocat/',
        discoveryStatus: 'unavailable'
      },
      { db: dbA }
    )
  );

  // Update clears GitHub metadata safely via deleteField() when switching to unavailable
  const updatedGh = await socialFs.updateSocialAccountInFirestore(
    'uid_a',
    'sa_github_octo',
    {
      platform: 'github',
      username: 'octocat',
      profileUrl: 'https://github.com/octocat',
      discoveryStatus: 'unavailable',
      discoveryNote: 'Profile link ready.'
    },
    { db: dbA, existingAccounts: publicRead.accounts }
  );
  assert.equal(updatedGh.discoveryStatus, 'unavailable');
  assert.equal(updatedGh.displayName, undefined);

  const rawAfterUpdate = await getDoc(doc(guestDb, 'users', 'uid_a', 'socialAccounts', 'sa_github_octo'));
  assert.equal(rawAfterUpdate.data()?.displayName, undefined);
  assert.equal(rawAfterUpdate.data()?.avatarUrl, undefined);
  assert.equal(rawAfterUpdate.data()?.followersCount, undefined);
  assert.equal(rawAfterUpdate.data()?.createdAt?.toMillis(), rawSnap.data()?.createdAt?.toMillis());

  // Delete single account works for owner
  await socialFs.deleteSocialAccountInFirestore('uid_a', 'sa_github_octo', { db: dbA });
  const afterDelete = await socialFs.fetchSocialAccountsFromFirestore('uid_a', { db: guestDb });
  assert.equal(afterDelete.ok, true);
  assert.equal(afterDelete.accounts.length, 0);
});

test('FS 2. Legacy socialLinks Compatibility, Sync & Deduplicated Merge', async () => {
  await seedProfile('uid_a', 'alice_s', {
    instagram: 'https://www.instagram.com/alice_s/',
    website: 'https://alice.in/'
  });
  const dbA = testEnv.authenticatedContext('uid_a').firestore();
  const guestDb = testEnv.unauthenticatedContext().firestore();

  await socialFs.createSocialAccountInFirestore(
    'uid_a',
    {
      id: 'sa_ig_primary',
      platform: 'instagram',
      username: 'alice_s',
      profileUrl: 'https://www.instagram.com/alice_s/',
      discoveryStatus: 'unavailable'
    },
    { db: dbA }
  );
  await socialFs.createSocialAccountInFirestore(
    'uid_a',
    {
      id: 'sa_ig_second',
      platform: 'instagram',
      username: 'alice_deals',
      profileUrl: 'https://www.instagram.com/alice_deals/',
      discoveryStatus: 'unavailable'
    },
    { db: dbA }
  );
  await socialFs.createSocialAccountInFirestore(
    'uid_a',
    {
      id: 'sa_telegram_1',
      platform: 'telegram',
      username: 'alice_tg',
      profileUrl: 'https://t.me/alice_tg',
      discoveryStatus: 'unavailable'
    },
    { db: dbA }
  );

  const fsRes = await socialFs.fetchSocialAccountsFromFirestore('uid_a', { db: guestDb });
  assert.equal(fsRes.accounts.length, 3);

  // Merge with legacy socialLinks deduplicates instagram primary while preserving website + telegram + 2nd instagram
  const merged = socialFs.mergeSocialAccountsSources({
    uid: 'uid_a',
    firestoreAccounts: fsRes.accounts,
    legacySocialLinks: {
      instagram: 'https://www.instagram.com/alice_s/',
      facebook: '',
      youtube: '',
      website: 'https://alice.in/'
    },
    isCurrentOwner: false
  });
  assert.equal(merged.merged.length, 4);
  assert.equal(merged.merged.filter((a) => a.platform === 'instagram').length, 2);
  assert.equal(merged.localOnlyPending.length, 0);

  // Syncing legacy socialLinks writes the primary 4 keys to users/{uid}
  const syncedLinks = await socialFs.syncLegacySocialLinksToUserDoc('uid_a', merged.merged, { db: dbA });
  assert.equal(syncedLinks.instagram, 'https://www.instagram.com/alice_s/');
  assert.equal(syncedLinks.website, 'https://alice.in/');
  const userDoc = await assertSucceeds(getDoc(doc(guestDb, 'users', 'uid_a')));
  assert.equal(userDoc.data()?.socialLinks?.instagram, 'https://www.instagram.com/alice_s/');
  assert.equal(userDoc.data()?.socialLinks?.website, 'https://alice.in/');
});

test('FS 3. Explicit Local Migration (Success Verification Clears Cache; Failure/Overflow Preserves Cache)', async () => {
  await seedProfile('uid_a', 'alice_s');
  await seedProfile('uid_b', 'bob_s');
  const dbA = testEnv.authenticatedContext('uid_a').firestore();
  const dbB = testEnv.authenticatedContext('uid_b').firestore();
  const storage = createMemoryStorage();

  // Seed local cache for uid_a with 2 valid accounts (including 1 consented WhatsApp phone)
  const localSeed = [
    {
      id: 'sa_telegram_local',
      platform: 'telegram',
      username: 'alice_alerts',
      profileUrl: 'https://t.me/alice_alerts',
      discoveryStatus: 'unavailable',
      updatedAt: 500
    },
    {
      id: 'sa_whatsapp_local',
      platform: 'whatsapp',
      username: 'wa-3210',
      profileUrl: 'https://wa.me/919876543210',
      discoveryStatus: 'unavailable',
      whatsappPhoneConsent: true,
      updatedAt: 501
    }
  ];
  socialCore.saveSocialAccounts('uid_a', localSeed, { storage });
  const cacheKey = `${socialCore.SOCIAL_ACCOUNTS_STORAGE_PREFIX}uid_a`;
  assert.ok(storage.getItem(cacheKey), 'Expected local cache before migration');

  // 1. Failure case: wrong authenticated user (uid_b trying to migrate uid_a) -> localStorage MUST NOT be cleared!
  const failRes = await socialFs.migrateLocalSocialAccountsToFirestore('uid_a', {
    db: dbB,
    storage
  });
  assert.equal(failRes.verified, false);
  assert.equal(failRes.clearedLocalCache, false);
  assert.equal(failRes.failed.length, 2);
  assert.ok(storage.getItem(cacheKey), 'Local cache must remain intact after migration failure');

  // 2. Success case: uid_a migrates own local accounts -> verified readback clears localStorage!
  const okRes = await socialFs.migrateLocalSocialAccountsToFirestore('uid_a', {
    db: dbA,
    storage
  });
  assert.equal(okRes.verified, true);
  assert.equal(okRes.migratedCount, 2);
  assert.equal(okRes.failed.length, 0);
  assert.equal(okRes.clearedLocalCache, true);
  assert.equal(storage.getItem(cacheKey), null);

  // Confirm cross-device read sees both migrated accounts
  const guestRead = await socialFs.fetchSocialAccountsFromFirestore('uid_a', {
    db: testEnv.unauthenticatedContext().firestore()
  });
  assert.equal(guestRead.accounts.length, 2);

  // 3. Overflow case (20-account UX cap): existing 20 in Firestore + 1 extra in local cache preserves localStorage!
  await seedProfile('uid_cap', 'cap_user');
  const dbCap = testEnv.authenticatedContext('uid_cap').firestore();
  const capStorage = createMemoryStorage();
  for (let i = 0; i < 20; i++) {
    await socialFs.createSocialAccountInFirestore(
      'uid_cap',
      {
        id: `sa_website_cap${i}`,
        platform: 'website',
        username: `site${i}.example.com`,
        profileUrl: `https://site${i}.example.com/`,
        discoveryStatus: 'unavailable'
      },
      { db: dbCap, skipPrecheck: true }
    );
  }
  socialCore.saveSocialAccounts(
    'uid_cap',
    [
      {
        id: 'sa_github_overflow',
        platform: 'github',
        username: 'octocat',
        profileUrl: 'https://github.com/octocat',
        discoveryStatus: 'unavailable',
        updatedAt: 999
      }
    ],
    { storage: capStorage }
  );
  const capRes = await socialFs.migrateLocalSocialAccountsToFirestore('uid_cap', {
    db: dbCap,
    storage: capStorage
  });
  assert.equal(capRes.verified, false);
  assert.equal(capRes.skippedOverLimitCount, 1);
  assert.equal(capRes.clearedLocalCache, false);
  assert.ok(capStorage.getItem(`${socialCore.SOCIAL_ACCOUNTS_STORAGE_PREFIX}uid_cap`));
});

test('FS 4. Ownership Isolation, Safe Formatted Errors & Unconsented WhatsApp Rejection', async () => {
  await seedProfile('uid_a', 'alice_s');
  await seedProfile('uid_b', 'bob_s');
  const dbA = testEnv.authenticatedContext('uid_a').firestore();
  const dbB = testEnv.authenticatedContext('uid_b').firestore();
  const guestDb = testEnv.unauthenticatedContext().firestore();

  await socialFs.createSocialAccountInFirestore(
    'uid_a',
    {
      id: 'sa_x_alice',
      platform: 'x',
      username: 'alice_x',
      profileUrl: 'https://x.com/alice_x',
      discoveryStatus: 'unavailable'
    },
    { db: dbA }
  );

  // User B & guest cannot write/update/delete uid_a's accounts (and errors never leak raw Firebase strings)
  for (const [label, ctxDb] of [
    ['other user', dbB],
    ['guest', guestDb]
  ]) {
    await assert.rejects(
      socialFs.createSocialAccountInFirestore(
        'uid_a',
        {
          id: 'sa_x_hack',
          platform: 'x',
          username: 'hacker',
          profileUrl: 'https://x.com/hacker',
          discoveryStatus: 'unavailable'
        },
        { db: ctxDb, skipPrecheck: true }
      ),
      (err) => {
        assert.equal(err.kind, 'permission-denied', `${label} create should be permission-denied`);
        assert.equal(err.message.toLowerCase().includes('missing or insufficient'), false);
        return true;
      }
    );
    await assert.rejects(
      socialFs.deleteSocialAccountInFirestore('uid_a', 'sa_x_alice', { db: ctxDb }),
      (err) => {
        assert.equal(err.kind, 'permission-denied', `${label} delete should be permission-denied`);
        return true;
      }
    );
  }

  // Unconsented WhatsApp phone link is rejected both client-side and in Firestore rules
  await assert.rejects(
    socialFs.createSocialAccountInFirestore(
      'uid_a',
      {
        id: 'sa_wa_bad',
        platform: 'whatsapp',
        username: 'wa-3210',
        profileUrl: 'https://wa.me/919876543210',
        discoveryStatus: 'unavailable',
        whatsappPhoneConsent: false
      },
      { db: dbA }
    )
  );
  await assertFails(
    setDoc(doc(dbA, 'users', 'uid_a', 'socialAccounts', 'sa_wa_direct'), {
      id: 'sa_wa_direct',
      platform: 'whatsapp',
      username: 'wa-3210',
      profileUrl: 'https://wa.me/919876543210',
      discoveryStatus: 'unavailable',
      createdAt: new Date(),
      updatedAt: new Date()
    })
  );
});
