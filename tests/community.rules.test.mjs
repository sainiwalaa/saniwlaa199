import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import assert from 'node:assert/strict';
import {
  assertFails,
  assertSucceeds,
  initializeTestEnvironment
} from '@firebase/rules-unit-testing';
import {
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
  Timestamp,
  updateDoc,
  where,
  writeBatch
} from 'firebase/firestore';

const PROJECT_ID = 'demo-sainiwalaa-test';
const RULES_PATH = path.resolve(process.cwd(), 'firestore.rules');

let testEnv;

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
});

test.beforeEach(async () => {
  await testEnv.clearFirestore();
});

async function seedAdmin(uid) {
  await testEnv.withSecurityRulesDisabled(async (ctx) => {
    await setDoc(doc(ctx.firestore(), 'admins', uid), { role: 'admin', createdAt: 1000 });
  });
}

async function seedUser(uid, username, displayName) {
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
      displayName,
      bio: 'Verified member',
      city: 'Jaipur',
      avatarUrl: 'https://example.com/avatar.png',
      socialLinks: {
        instagram: 'https://instagram.com/testuser',
        facebook: '',
        youtube: '',
        website: 'https://sainiwalaa-deals-27762.web.app'
      },
      createdAt: 1000,
      updatedAt: 1000
    });
  });
}

async function seedPost(postId, authorUid, authorUsername, status, extra = {}) {
  await testEnv.withSecurityRulesDisabled(async (ctx) => {
    await setDoc(doc(ctx.firestore(), 'communityPosts', postId), {
      authorUid,
      authorUsername,
      authorDisplayName: 'Seed User',
      authorAvatarUrl: '',
      title: 'Best Deal Alert on Electronics',
      body: 'Sharing a helpful verified shopping deal with community members.',
      category: 'shopping-deals',
      rating: 5,
      textColor: 'default',
      externalLink: 'https://example.com/deal',
      externalLinkLabel: 'View Deal',
      tags: ['deals'],
      likesCount: 0,
      status,
      createdAt: 1000,
      updatedAt: 1000,
      ...extra
    });
  });
}

test('1. Unauthenticated Read Access (approved post & public profile allowed)', async () => {
  await seedUser('user_a', 'user_a', 'User A');
  await seedPost('post_pub', 'user_a', 'user_a', 'approved');

  const guestDb = testEnv.unauthenticatedContext().firestore();
  await assertSucceeds(getDoc(doc(guestDb, 'communityPosts', 'post_pub')));
  await assertSucceeds(getDoc(doc(guestDb, 'users', 'user_a')));
  await assertSucceeds(getDoc(doc(guestDb, 'usernames', 'user_a')));
});

test('2. Unauthenticated Write Denied across all collections', async () => {
  const guestDb = testEnv.unauthenticatedContext().firestore();
  await assertFails(setDoc(doc(guestDb, 'users', 'guest1'), { uid: 'guest1' }));
  await assertFails(setDoc(doc(guestDb, 'usernames', 'guest1'), { uid: 'guest1', username: 'guest1', createdAt: serverTimestamp() }));
  await assertFails(setDoc(doc(guestDb, 'communityPosts', 'p1'), { title: 'Spam' }));
  await assertFails(setDoc(doc(guestDb, 'comments', 'c1'), { body: 'Spam' }));
  await assertFails(setDoc(doc(guestDb, 'follows', 'a_b'), { followerUid: 'a', targetUid: 'b' }));
  await assertFails(setDoc(doc(guestDb, 'postLikes', 'p1_a'), { postId: 'p1', uid: 'a' }));
  await assertFails(setDoc(doc(guestDb, 'reports', 'r1'), { reason: 'Spam' }));
  await assertFails(setDoc(doc(guestDb, 'admins', 'guest1'), { role: 'admin' }));
});

test('3. Direct Auto-Publish (Approved + userRateLimits batch allowed); Pending/Bypass/Unprofiled/Spam denied', async () => {
  await seedUser('user_a', 'rahul_s', 'Rahul S');
  const db = testEnv.authenticatedContext('user_a').firestore();
  const guestDb = testEnv.unauthenticatedContext().firestore();
  const noProfileDb = testEnv.authenticatedContext('user_noprofile').firestore();

  const validApproved = {
    authorUid: 'user_a',
    authorUsername: 'rahul_s',
    authorDisplayName: 'Rahul S',
    authorAvatarUrl: 'https://example.com/avatar.png',
    title: 'SSC CGL Form Correction Date Guide',
    body: 'Friends, please check official portal before submitting correction form.',
    category: 'sarkari-naukri',
    rating: 4,
    textColor: 'navy',
    externalLink: 'https://ssc.gov.in',
    externalLinkLabel: 'SSC Official',
    imageUrls: ['https://example.com/ssc-guide.jpg'],
    tags: ['ssc', 'sarkari'],
    likesCount: 0,
    status: 'approved',
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp()
  };

  // Creating without atomic userRateLimits/{uid} write MUST FAIL
  await assertFails(setDoc(doc(db, 'communityPosts', 'post_no_ratelimit'), validApproved));

  // Direct status: 'pending' or 'rejected' on create MUST FAIL even with batch
  for (const badStatus of ['pending', 'rejected']) {
    const bBadStatus = writeBatch(db);
    bBadStatus.set(doc(db, 'userRateLimits', 'user_a'), {
      uid: 'user_a',
      lastPostAt: serverTimestamp(),
      updatedAt: serverTimestamp()
    });
    bBadStatus.set(doc(db, 'communityPosts', `post_bad_${badStatus}`), {
      ...validApproved,
      status: badStatus
    });
    await assertFails(bBadStatus.commit());
  }

  // Guest & user without completed profile cannot create posts
  await assertFails(setDoc(doc(guestDb, 'communityPosts', 'post_guest'), validApproved));
  const noProfileBatch = writeBatch(noProfileDb);
  noProfileBatch.set(doc(noProfileDb, 'userRateLimits', 'user_noprofile'), {
    uid: 'user_noprofile',
    lastPostAt: serverTimestamp(),
    updatedAt: serverTimestamp()
  });
  noProfileBatch.set(doc(noProfileDb, 'communityPosts', 'post_noprofile'), {
    ...validApproved,
    authorUid: 'user_noprofile'
  });
  await assertFails(noProfileBatch.commit());

  // Impersonating another author or setting moderation metadata on create DENIED
  const impBatch = writeBatch(db);
  impBatch.set(doc(db, 'userRateLimits', 'user_a'), {
    uid: 'user_a',
    lastPostAt: serverTimestamp(),
    updatedAt: serverTimestamp()
  });
  impBatch.set(doc(db, 'communityPosts', 'post_imp'), {
    ...validApproved,
    authorDisplayName: 'Admin Fake'
  });
  await assertFails(impBatch.commit());

  // Bad timestamps, likesCount != 0, bad tags DENIED even in batch
  for (const [id, override] of [
    ['post_future_ts', { createdAt: 9999999999999 }],
    ['post_bad_likes', { likesCount: 50 }],
    ['post_bad_tags', { tags: [12345] }]
  ]) {
    const bBad = writeBatch(db);
    bBad.set(doc(db, 'userRateLimits', 'user_a'), {
      uid: 'user_a',
      lastPostAt: serverTimestamp(),
      updatedAt: serverTimestamp()
    });
    bBad.set(doc(db, 'communityPosts', id), { ...validApproved, ...override });
    await assertFails(bBad.commit());
  }

  // Valid member atomic batch (userRateLimits + approved post) SUCCEEDS and is immediately public
  const okBatch = writeBatch(db);
  okBatch.set(doc(db, 'userRateLimits', 'user_a'), {
    uid: 'user_a',
    lastPostAt: serverTimestamp(),
    updatedAt: serverTimestamp()
  });
  okBatch.set(doc(db, 'communityPosts', 'post_new_1'), validApproved);
  await assertSucceeds(okBatch.commit());

  const publicRead = await assertSucceeds(getDoc(doc(guestDb, 'communityPosts', 'post_new_1')));
  assert.equal(publicRead.data()?.status, 'approved');
});

test('4 & 5. Pending Post Public Read Denied, Approved Post Public Read Allowed', async () => {
  await seedUser('user_a', 'author_a', 'Author A');
  await seedPost('post_pending', 'user_a', 'author_a', 'pending');
  await seedPost('post_approved', 'user_a', 'author_a', 'approved');

  const guestDb = testEnv.unauthenticatedContext().firestore();
  const otherDb = testEnv.authenticatedContext('user_b').firestore();
  const authorDb = testEnv.authenticatedContext('user_a').firestore();

  await assertFails(getDoc(doc(guestDb, 'communityPosts', 'post_pending')));
  await assertFails(getDoc(doc(otherDb, 'communityPosts', 'post_pending')));
  await assertSucceeds(getDoc(doc(authorDb, 'communityPosts', 'post_pending')));
  await assertSucceeds(getDoc(doc(guestDb, 'communityPosts', 'post_approved')));
});

test('6. Unauthorized Edit/Delete Denied, Self-Approval Denied, & Author Edits Preserve Status', async () => {
  await seedUser('user_a', 'author_a', 'Author A');
  await seedUser('user_b', 'other_b', 'Other B');
  await seedPost('post_pending_edit', 'user_a', 'author_a', 'pending');
  await seedPost('post_rejected_edit', 'user_a', 'author_a', 'rejected', {
    moderatedBy: 'admin_1',
    moderatedAt: 1500,
    moderationNote: 'Off-topic'
  });
  await seedPost('post_approved_edit', 'user_a', 'author_a', 'approved', {
    moderatedBy: 'admin_1',
    moderatedAt: 2000,
    moderationNote: 'Verified'
  });

  const authorDb = testEnv.authenticatedContext('user_a').firestore();
  const otherDb = testEnv.authenticatedContext('user_b').firestore();

  // Other user cannot edit or delete
  await assertFails(updateDoc(doc(otherDb, 'communityPosts', 'post_pending_edit'), { title: 'Hacked Title', updatedAt: serverTimestamp() }));
  await assertFails(deleteDoc(doc(otherDb, 'communityPosts', 'post_pending_edit')));

  // Author CANNOT self-approve a pending or rejected post, or inject arbitrary extra fields
  await assertFails(updateDoc(doc(authorDb, 'communityPosts', 'post_pending_edit'), {
    authorDisplayName: 'Author A',
    authorAvatarUrl: 'https://example.com/avatar.png',
    status: 'approved',
    updatedAt: serverTimestamp()
  }));
  await assertFails(updateDoc(doc(authorDb, 'communityPosts', 'post_rejected_edit'), {
    authorDisplayName: 'Author A',
    authorAvatarUrl: 'https://example.com/avatar.png',
    status: 'approved',
    updatedAt: serverTimestamp()
  }));
  await assertFails(updateDoc(doc(authorDb, 'communityPosts', 'post_pending_edit'), { injectedField: true, updatedAt: serverTimestamp() }));

  // Author can edit pending post while keeping status 'pending'
  await assertSucceeds(updateDoc(doc(authorDb, 'communityPosts', 'post_pending_edit'), {
    authorDisplayName: 'Author A',
    authorAvatarUrl: 'https://example.com/avatar.png',
    title: 'Updated Helpful Deal Title',
    updatedAt: serverTimestamp()
  }));

  // Author editing an APPROVED post WITHOUT altering moderation metadata keeps status 'approved' immediately
  await assertSucceeds(updateDoc(doc(authorDb, 'communityPosts', 'post_approved_edit'), {
    authorDisplayName: 'Author A',
    authorAvatarUrl: 'https://example.com/avatar.png',
    title: 'Updated Verified Deal Title',
    imageUrls: ['https://example.com/deal-banner.png'],
    updatedAt: serverTimestamp()
  }));

  // Author CANNOT tamper with moderationNote or change status during approved post edit
  await assertFails(updateDoc(doc(authorDb, 'communityPosts', 'post_approved_edit'), {
    authorDisplayName: 'Author A',
    authorAvatarUrl: 'https://example.com/avatar.png',
    moderationNote: 'Fake Note',
    updatedAt: serverTimestamp()
  }));
  await assertFails(updateDoc(doc(authorDb, 'communityPosts', 'post_approved_edit'), {
    authorDisplayName: 'Author A',
    authorAvatarUrl: 'https://example.com/avatar.png',
    status: 'pending',
    moderatedBy: deleteField(),
    moderatedAt: deleteField(),
    moderationNote: deleteField(),
    updatedAt: serverTimestamp()
  }));
});

test('7. Admin Approval allowed without content mutation & admins/{uid} client writes locked', async () => {
  await seedAdmin('admin_1');
  await seedUser('user_a', 'author_a', 'Author A');
  await seedPost('post_pending_2', 'user_a', 'author_a', 'pending');

  const userDb = testEnv.authenticatedContext('user_a').firestore();
  const adminDb = testEnv.authenticatedContext('admin_1').firestore();

  // Client cannot create or update admins collection
  await assertFails(setDoc(doc(userDb, 'admins', 'user_a'), { role: 'admin' }));
  await assertFails(setDoc(doc(adminDb, 'admins', 'user_a'), { role: 'admin' }));
  await assertSucceeds(getDoc(doc(adminDb, 'admins', 'admin_1')));
  await assertFails(getDoc(doc(userDb, 'admins', 'admin_1')));

  // Admin cannot tamper with post title during moderation
  await assertFails(
    updateDoc(doc(adminDb, 'communityPosts', 'post_pending_2'), {
      title: 'Modified By Admin',
      status: 'approved',
      moderatedBy: 'admin_1',
      moderatedAt: serverTimestamp(),
      moderationNote: 'Verified',
      updatedAt: serverTimestamp()
    })
  );

  // Admin can approve pending post cleanly
  await assertSucceeds(
    updateDoc(doc(adminDb, 'communityPosts', 'post_pending_2'), {
      status: 'approved',
      moderatedBy: 'admin_1',
      moderatedAt: serverTimestamp(),
      moderationNote: 'Verified',
      updatedAt: serverTimestamp()
    })
  );
});

test('8. Atomic Username Claim, Duplicate Username Denied & Reserved Usernames Denied in Rules', async () => {
  const dbA = testEnv.authenticatedContext('uid_a').firestore();
  const batchA = writeBatch(dbA);
  batchA.set(doc(dbA, 'usernames', 'saini_deals'), {
    uid: 'uid_a',
    username: 'saini_deals',
    createdAt: serverTimestamp()
  });
  batchA.set(doc(dbA, 'users', 'uid_a'), {
    uid: 'uid_a',
    username: 'saini_deals',
    displayName: 'Saini Deals',
    bio: '',
    city: 'Delhi',
    avatarUrl: '',
    socialLinks: { instagram: '', facebook: '', youtube: '', website: '' },
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp()
  });
  await assertSucceeds(batchA.commit());

  // Duplicate username denied
  const dbB = testEnv.authenticatedContext('uid_b').firestore();
  const batchB = writeBatch(dbB);
  batchB.set(doc(dbB, 'usernames', 'saini_deals'), {
    uid: 'uid_b',
    username: 'saini_deals',
    createdAt: serverTimestamp()
  });
  batchB.set(doc(dbB, 'users', 'uid_b'), {
    uid: 'uid_b',
    username: 'saini_deals',
    displayName: 'Imposter',
    bio: '',
    city: '',
    avatarUrl: '',
    socialLinks: { instagram: '', facebook: '', youtube: '', website: '' },
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp()
  });
  await assertFails(batchB.commit());

  // Reserved usernames ('admin', 'sainiwalaa') MUST be denied by Firestore rules
  for (const reservedName of ['admin', 'sainiwalaa']) {
    const resBatch = writeBatch(dbB);
    resBatch.set(doc(dbB, 'usernames', reservedName), {
      uid: 'uid_b',
      username: reservedName,
      createdAt: serverTimestamp()
    });
    resBatch.set(doc(dbB, 'users', 'uid_b'), {
      uid: 'uid_b',
      username: reservedName,
      displayName: 'Fake Official',
      bio: '',
      city: '',
      avatarUrl: '',
      socialLinks: { instagram: '', facebook: '', youtube: '', website: '' },
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp()
    });
    await assertFails(resBatch.commit());
  }
});

test('9 & 10. Follow Ownership, Spoofed Target Username Denied, Duplicate & Self-Follow Denied', async () => {
  await seedUser('uid_a', 'member_a', 'Member A');
  await seedUser('uid_b', 'member_b', 'Member B');
  const dbA = testEnv.authenticatedContext('uid_a').firestore();

  // Self follow denied
  await assertFails(
    setDoc(doc(dbA, 'follows', 'uid_a_uid_a'), {
      followerUid: 'uid_a',
      followerUsername: 'member_a',
      followerDisplayName: 'Member A',
      targetUid: 'uid_a',
      targetUsername: 'member_a',
      targetDisplayName: 'Member A',
      createdAt: serverTimestamp()
    })
  );

  // Spoofed targetUsername denied
  await assertFails(
    setDoc(doc(dbA, 'follows', 'uid_a_uid_b'), {
      followerUid: 'uid_a',
      followerUsername: 'member_a',
      followerDisplayName: 'Member A',
      targetUid: 'uid_b',
      targetUsername: 'admin_fake',
      targetDisplayName: 'Member B',
      createdAt: serverTimestamp()
    })
  );

  // First follow allowed
  const followPayload = {
    followerUid: 'uid_a',
    followerUsername: 'member_a',
    followerDisplayName: 'Member A',
    targetUid: 'uid_b',
    targetUsername: 'member_b',
    targetDisplayName: 'Member B',
    createdAt: serverTimestamp()
  };
  await assertSucceeds(setDoc(doc(dbA, 'follows', 'uid_a_uid_b'), followPayload));

  // Duplicate follow denied
  await assertFails(setDoc(doc(dbA, 'follows', 'uid_a_uid_b'), followPayload));
});

test('11. Comment Depth-1 Reply Allowed, Depth-2 Reply Denied, Pending Post Denied, Delete Ownership Enforced', async () => {
  await seedUser('uid_a', 'member_a', 'Member A');
  await seedUser('uid_b', 'member_b', 'Member B');
  await seedPost('post_app', 'uid_a', 'member_a', 'approved');
  await seedPost('post_pend', 'uid_a', 'member_a', 'pending');

  const dbB = testEnv.authenticatedContext('uid_b').firestore();
  const dbA = testEnv.authenticatedContext('uid_a').firestore();

  // Comment on pending post denied
  await assertFails(
    setDoc(doc(dbB, 'comments', 'c_pending'), {
      postId: 'post_pend',
      parentId: null,
      authorUid: 'uid_b',
      authorUsername: 'member_b',
      authorDisplayName: 'Member B',
      authorAvatarUrl: 'https://example.com/avatar.png',
      body: 'Trying to comment on pending post',
      textColor: 'default',
      externalLink: '',
      rating: null,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp()
    })
  );

  // Top-level comment on approved post allowed
  await assertSucceeds(
    setDoc(doc(dbB, 'comments', 'c_top'), {
      postId: 'post_app',
      parentId: null,
      authorUid: 'uid_b',
      authorUsername: 'member_b',
      authorDisplayName: 'Member B',
      authorAvatarUrl: 'https://example.com/avatar.png',
      body: 'Very useful deal information!',
      textColor: 'emerald',
      externalLink: 'https://example.com',
      rating: null,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp()
    })
  );

  // Level-1 reply allowed
  await assertSucceeds(
    setDoc(doc(dbA, 'comments', 'c_reply_1'), {
      postId: 'post_app',
      parentId: 'c_top',
      authorUid: 'uid_a',
      authorUsername: 'member_a',
      authorDisplayName: 'Member A',
      authorAvatarUrl: 'https://example.com/avatar.png',
      body: 'Thank you for reading!',
      textColor: 'default',
      externalLink: '',
      rating: null,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp()
    })
  );

  // Level-2 reply-to-reply DENIED
  await assertFails(
    setDoc(doc(dbB, 'comments', 'c_reply_2'), {
      postId: 'post_app',
      parentId: 'c_reply_1',
      authorUid: 'uid_b',
      authorUsername: 'member_b',
      authorDisplayName: 'Member B',
      authorAvatarUrl: 'https://example.com/avatar.png',
      body: 'Nested level 2 reply',
      textColor: 'default',
      externalLink: '',
      rating: null,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp()
    })
  );

  // User A cannot delete User B comment
  await assertFails(deleteDoc(doc(dbA, 'comments', 'c_top')));
});

test('12. Zero-Trust Atomic likesCount Sync & Report Admin Resolution', async () => {
  await seedAdmin('admin_1');
  await seedUser('uid_a', 'member_a', 'Member A');
  await seedUser('uid_b', 'member_b', 'Member B');
  await seedPost('post_app', 'uid_a', 'member_a', 'approved', { likesCount: 0 });

  const dbB = testEnv.authenticatedContext('uid_b').firestore();
  const adminDb = testEnv.authenticatedContext('admin_1').firestore();

  // Direct spoofed likesCount increment WITHOUT creating postLikes/{postId}_{uid} MUST FAIL
  await assertFails(updateDoc(doc(dbB, 'communityPosts', 'post_app'), { likesCount: 99 }));
  await assertFails(updateDoc(doc(dbB, 'communityPosts', 'post_app'), { likesCount: 1 }));

  // Atomic like batch (create postLikes + increment likesCount by +1) SUCCEEDS
  const likeBatch = writeBatch(dbB);
  likeBatch.set(doc(dbB, 'postLikes', 'post_app_uid_b'), {
    postId: 'post_app',
    uid: 'uid_b',
    createdAt: serverTimestamp()
  });
  likeBatch.update(doc(dbB, 'communityPosts', 'post_app'), {
    likesCount: increment(1)
  });
  await assertSucceeds(likeBatch.commit());

  // Atomic unlike batch (delete postLikes + decrement likesCount by -1) SUCCEEDS
  const unlikeBatch = writeBatch(dbB);
  unlikeBatch.delete(doc(dbB, 'postLikes', 'post_app_uid_b'));
  unlikeBatch.update(doc(dbB, 'communityPosts', 'post_app'), {
    likesCount: increment(-1)
  });
  await assertSucceeds(unlikeBatch.commit());

  // Reports: user creates deterministic open report; cannot self-resolve; admin resolves cleanly
  const deterministicRepId = 'post_post_app_uid_b';
  await assertSucceeds(
    setDoc(doc(dbB, 'reports', deterministicRepId), {
      targetType: 'post',
      targetId: 'post_app',
      reporterUid: 'uid_b',
      reason: 'Potential affiliate check needed',
      status: 'open',
      createdAt: serverTimestamp()
    })
  );
  await assertFails(updateDoc(doc(dbB, 'reports', deterministicRepId), { status: 'resolved' }));
  await assertSucceeds(
    updateDoc(doc(adminDb, 'reports', deterministicRepId), {
      status: 'resolved',
      resolvedBy: 'admin_1',
      resolvedAt: serverTimestamp()
    })
  );
});

test('13. Profile & Social Links Validation rejects javascript:/http: URLs and enforces serverTimestamp()', async () => {
  await seedUser('uid_a', 'member_a', 'Member A');
  const dbA = testEnv.authenticatedContext('uid_a').firestore();

  await assertFails(
    updateDoc(doc(dbA, 'users', 'uid_a'), {
      socialLinks: {
        instagram: 'javascript:alert(1)',
        facebook: '',
        youtube: '',
        website: ''
      },
      updatedAt: serverTimestamp()
    })
  );

  await assertFails(
    updateDoc(doc(dbA, 'users', 'uid_a'), {
      socialLinks: {
        instagram: '',
        facebook: '',
        youtube: '',
        website: 'http://insecure.example.com'
      },
      updatedAt: serverTimestamp()
    })
  );

  await assertSucceeds(
    updateDoc(doc(dbA, 'users', 'uid_a'), {
      displayName: 'Member A Updated',
      socialLinks: {
        instagram: 'https://instagram.com/member_a',
        facebook: 'https://facebook.com/membera',
        youtube: 'https://youtube.com/@membera',
        website: 'https://example.in/profile'
      },
      updatedAt: serverTimestamp()
    })
  );
});

test('14. Duplicate Like Denied (deterministic postLikes/{postId}_{uid} & atomic rule)', async () => {
  await seedUser('uid_a', 'member_a', 'Member A');
  await seedUser('uid_b', 'member_b', 'Member B');
  await seedPost('post_dup', 'uid_a', 'member_a', 'approved', { likesCount: 0 });

  const dbB = testEnv.authenticatedContext('uid_b').firestore();

  const firstLike = writeBatch(dbB);
  firstLike.set(doc(dbB, 'postLikes', 'post_dup_uid_b'), {
    postId: 'post_dup',
    uid: 'uid_b',
    createdAt: serverTimestamp()
  });
  firstLike.update(doc(dbB, 'communityPosts', 'post_dup'), {
    likesCount: increment(1)
  });
  await assertSucceeds(firstLike.commit());

  // Duplicate standalone like doc or duplicate batch MUST FAIL
  await assertFails(
    setDoc(doc(dbB, 'postLikes', 'post_dup_uid_b'), {
      postId: 'post_dup',
      uid: 'uid_b',
      createdAt: serverTimestamp()
    })
  );

  const dupBatch = writeBatch(dbB);
  dupBatch.set(doc(dbB, 'postLikes', 'post_dup_uid_b'), {
    postId: 'post_dup',
    uid: 'uid_b',
    createdAt: serverTimestamp()
  });
  dupBatch.update(doc(dbB, 'communityPosts', 'post_dup'), {
    likesCount: increment(1)
  });
  await assertFails(dupBatch.commit());
});

test('15. likesCount 0 to -1 Denied (never negative even with seeded postLikes doc)', async () => {
  await seedUser('uid_a', 'member_a', 'Member A');
  await seedUser('uid_b', 'member_b', 'Member B');
  await seedPost('post_zero', 'uid_a', 'member_a', 'approved', { likesCount: 0 });
  await testEnv.withSecurityRulesDisabled(async (ctx) => {
    await setDoc(doc(ctx.firestore(), 'postLikes', 'post_zero_uid_b'), {
      postId: 'post_zero',
      uid: 'uid_b',
      createdAt: 1000
    });
  });

  const dbB = testEnv.authenticatedContext('uid_b').firestore();
  const negBatch = writeBatch(dbB);
  negBatch.delete(doc(dbB, 'postLikes', 'post_zero_uid_b'));
  negBatch.update(doc(dbB, 'communityPosts', 'post_zero'), {
    likesCount: -1
  });
  await assertFails(negBatch.commit());
});

test('16. Direct likesCount Modification Denied (user, author, admin & mismatched delta)', async () => {
  await seedAdmin('admin_1');
  await seedUser('uid_a', 'member_a', 'Member A');
  await seedUser('uid_b', 'member_b', 'Member B');
  await seedPost('post_lock', 'uid_a', 'member_a', 'approved', { likesCount: 3 });

  const dbA = testEnv.authenticatedContext('uid_a').firestore();
  const dbB = testEnv.authenticatedContext('uid_b').firestore();
  const adminDb = testEnv.authenticatedContext('admin_1').firestore();

  await assertFails(updateDoc(doc(dbB, 'communityPosts', 'post_lock'), { likesCount: 4 }));
  await assertFails(updateDoc(doc(dbA, 'communityPosts', 'post_lock'), { likesCount: 100 }));
  await assertFails(
    updateDoc(doc(adminDb, 'communityPosts', 'post_lock'), {
      likesCount: 50,
      status: 'approved',
      moderatedBy: 'admin_1',
      moderatedAt: serverTimestamp(),
      updatedAt: serverTimestamp()
    })
  );

  // Batch trying to jump +2 with only one postLikes doc MUST FAIL
  const badDeltaBatch = writeBatch(dbB);
  badDeltaBatch.set(doc(dbB, 'postLikes', 'post_lock_uid_b'), {
    postId: 'post_lock',
    uid: 'uid_b',
    createdAt: serverTimestamp()
  });
  badDeltaBatch.update(doc(dbB, 'communityPosts', 'post_lock'), {
    likesCount: 5
  });
  await assertFails(badDeltaBatch.commit());
});

test('17. Concurrent Like/Unlike Requests stay atomic and accurate', async () => {
  await seedUser('uid_a', 'member_a', 'Member A');
  await seedUser('uid_b', 'member_b', 'Member B');
  await seedUser('uid_c', 'member_c', 'Member C');
  await seedUser('uid_d', 'member_d', 'Member D');
  await seedPost('post_race', 'uid_a', 'member_a', 'approved', { likesCount: 0 });

  const dbA = testEnv.authenticatedContext('uid_a').firestore();
  const dbB = testEnv.authenticatedContext('uid_b').firestore();
  const dbC = testEnv.authenticatedContext('uid_c').firestore();
  const dbD = testEnv.authenticatedContext('uid_d').firestore();

  const toggleAtomic = async (db, postId, uid) => {
    const likeRef = doc(db, 'postLikes', `${postId}_${uid}`);
    const postRef = doc(db, 'communityPosts', postId);
    const likeSnap = await getDoc(likeRef);
    const batch = writeBatch(db);
    if (likeSnap.exists()) {
      batch.delete(likeRef);
      batch.update(postRef, { likesCount: increment(-1) });
    } else {
      batch.set(likeRef, { postId, uid, createdAt: serverTimestamp() });
      batch.update(postRef, { likesCount: increment(1) });
    }
    return batch.commit();
  };

  // Two users like concurrently using atomic writeBatch + increment(1)
  await assertSucceeds(
    Promise.all([toggleAtomic(dbB, 'post_race', 'uid_b'), toggleAtomic(dbC, 'post_race', 'uid_c')])
  );
  const afterTwoLikes = await getDoc(doc(dbB, 'communityPosts', 'post_race'));
  assert.equal(afterTwoLikes.data()?.likesCount, 2);

  // Concurrent like by author + unlike by B -> net count stays 2
  await assertSucceeds(
    Promise.all([toggleAtomic(dbA, 'post_race', 'uid_a'), toggleAtomic(dbB, 'post_race', 'uid_b')])
  );
  const afterMixed = await getDoc(doc(dbA, 'communityPosts', 'post_race'));
  assert.equal(afterMixed.data()?.likesCount, 2);

  // Concurrent duplicate-like race by the same user (uid_d): exactly 1 succeeds, 1 denied
  const sendDirectLike = (db, postId, uid) => {
    const b = writeBatch(db);
    b.set(doc(db, 'postLikes', `${postId}_${uid}`), {
      postId,
      uid,
      createdAt: serverTimestamp()
    });
    b.update(doc(db, 'communityPosts', postId), { likesCount: increment(1) });
    return b.commit();
  };
  const raceResults = await Promise.allSettled([
    sendDirectLike(dbD, 'post_race', 'uid_d'),
    sendDirectLike(dbD, 'post_race', 'uid_d')
  ]);
  const fulfilled = raceResults.filter((r) => r.status === 'fulfilled').length;
  const rejected = raceResults.filter((r) => r.status === 'rejected').length;
  assert.equal(fulfilled, 1);
  assert.equal(rejected, 1);
  const afterSameUserRace = await getDoc(doc(dbD, 'communityPosts', 'post_race'));
  assert.equal(afterSameUserRace.data()?.likesCount, 3);
});

test('18. data: URL Denied across profile avatar, socialLinks, post externalLink & comment link', async () => {
  await seedUser('uid_a', 'member_a', 'Member A');
  await seedPost('post_urls', 'uid_a', 'member_a', 'approved');
  const dbA = testEnv.authenticatedContext('uid_a').firestore();

  await assertFails(
    updateDoc(doc(dbA, 'users', 'uid_a'), {
      avatarUrl: 'data:text/html,<script>alert(1)</script>',
      updatedAt: serverTimestamp()
    })
  );
  await assertFails(
    updateDoc(doc(dbA, 'users', 'uid_a'), {
      socialLinks: {
        instagram: '',
        facebook: '',
        youtube: '',
        website: 'data:text/plain;base64,SGVsbG8='
      },
      updatedAt: serverTimestamp()
    })
  );
  const postBatch = writeBatch(dbA);
  postBatch.set(doc(dbA, 'userRateLimits', 'uid_a'), {
    uid: 'uid_a',
    lastPostAt: serverTimestamp(),
    updatedAt: serverTimestamp()
  });
  postBatch.set(doc(dbA, 'communityPosts', 'post_data_uri'), {
    authorUid: 'uid_a',
    authorUsername: 'member_a',
    authorDisplayName: 'Member A',
    authorAvatarUrl: 'https://example.com/avatar.png',
    title: 'Checking data URL block',
    body: 'Attempting to attach a data URI external link in post.',
    category: 'general',
    rating: null,
    textColor: 'default',
    externalLink: 'data:text/html;base64,PHNjcmlwdD4=',
    externalLinkLabel: 'Click',
    tags: [],
    likesCount: 0,
    status: 'approved',
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp()
  });
  await assertFails(postBatch.commit());

  const imgBatch = writeBatch(dbA);
  imgBatch.set(doc(dbA, 'userRateLimits', 'uid_a'), {
    uid: 'uid_a',
    lastPostAt: serverTimestamp(),
    updatedAt: serverTimestamp()
  });
  imgBatch.set(doc(dbA, 'communityPosts', 'post_data_img'), {
    authorUid: 'uid_a',
    authorUsername: 'member_a',
    authorDisplayName: 'Member A',
    authorAvatarUrl: 'https://example.com/avatar.png',
    title: 'Checking data image URL block',
    body: 'Attempting to attach a data URI inside imageUrls array.',
    category: 'general',
    rating: null,
    textColor: 'default',
    externalLink: '',
    externalLinkLabel: '',
    imageUrls: ['data:image/png;base64,AAAA'],
    tags: [],
    likesCount: 0,
    status: 'approved',
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp()
  });
  await assertFails(imgBatch.commit());
  await assertFails(
    setDoc(doc(dbA, 'comments', 'c_data_uri'), {
      postId: 'post_urls',
      parentId: null,
      authorUid: 'uid_a',
      authorUsername: 'member_a',
      authorDisplayName: 'Member A',
      authorAvatarUrl: 'https://example.com/avatar.png',
      body: 'Comment with data URI link',
      textColor: 'default',
      externalLink: 'data:application/javascript,alert(1)',
      rating: null,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp()
    })
  );
});

test('19. Admin-on-Admin Unauthorized Read/Update/Create/Delete Denied', async () => {
  await seedAdmin('admin_1');
  await seedAdmin('admin_2');
  const admin1Db = testEnv.authenticatedContext('admin_1').firestore();

  await assertSucceeds(getDoc(doc(admin1Db, 'admins', 'admin_1')));
  await assertFails(getDoc(doc(admin1Db, 'admins', 'admin_2')));
  await assertFails(updateDoc(doc(admin1Db, 'admins', 'admin_2'), { role: 'revoked' }));
  await assertFails(setDoc(doc(admin1Db, 'admins', 'admin_2'), { role: 'superadmin' }));
  await assertFails(deleteDoc(doc(admin1Db, 'admins', 'admin_2')));
  await assertFails(updateDoc(doc(admin1Db, 'admins', 'admin_1'), { role: 'superadmin' }));
});

test('20. Fake Timestamp Denied across all collections', async () => {
  await seedAdmin('admin_1');
  await seedUser('uid_a', 'member_a', 'Member A');
  await seedUser('uid_b', 'member_b', 'Member B');
  await seedPost('post_ts', 'uid_a', 'member_a', 'pending');
  await seedPost('post_ts_app', 'uid_a', 'member_a', 'approved');

  const dbA = testEnv.authenticatedContext('uid_a').firestore();
  const dbB = testEnv.authenticatedContext('uid_b').firestore();
  const adminDb = testEnv.authenticatedContext('admin_1').firestore();

  // Fake updatedAt on profile
  await assertFails(
    updateDoc(doc(dbA, 'users', 'uid_a'), {
      displayName: 'Spoof Time',
      updatedAt: 9999999999999
    })
  );

  // Fake updatedAt on post edit
  await assertFails(
    updateDoc(doc(dbA, 'communityPosts', 'post_ts'), {
      title: 'Updated Title With Fake Time',
      updatedAt: 123456
    })
  );

  // Fake moderatedAt on admin moderation
  await assertFails(
    updateDoc(doc(adminDb, 'communityPosts', 'post_ts'), {
      status: 'approved',
      moderatedBy: 'admin_1',
      moderatedAt: 1000,
      updatedAt: serverTimestamp()
    })
  );

  // Fake createdAt on comment, follow, postLike, report
  await assertFails(
    setDoc(doc(dbB, 'comments', 'c_fake_ts'), {
      postId: 'post_ts_app',
      parentId: null,
      authorUid: 'uid_b',
      authorUsername: 'member_b',
      authorDisplayName: 'Member B',
      authorAvatarUrl: 'https://example.com/avatar.png',
      body: 'Comment with spoofed timestamp',
      textColor: 'default',
      externalLink: '',
      rating: null,
      createdAt: 1000,
      updatedAt: 1000
    })
  );
  await assertFails(
    setDoc(doc(dbB, 'follows', 'uid_b_uid_a'), {
      followerUid: 'uid_b',
      followerUsername: 'member_b',
      followerDisplayName: 'Member B',
      targetUid: 'uid_a',
      targetUsername: 'member_a',
      targetDisplayName: 'Member A',
      createdAt: 9999999999999
    })
  );
  await assertFails(
    setDoc(doc(dbB, 'postLikes', 'post_ts_app_uid_b'), {
      postId: 'post_ts_app',
      uid: 'uid_b',
      createdAt: 1000
    })
  );
  await assertFails(
    setDoc(doc(dbB, 'reports', 'post_post_ts_app_uid_b'), {
      targetType: 'post',
      targetId: 'post_ts_app',
      reporterUid: 'uid_b',
      reason: 'Fake timestamp check',
      status: 'open',
      createdAt: 1000
    })
  );
});

test('21. postLikes Standalone Create/Delete, Mismatched Delta & Counter Inflation Blocked; Parent Delete Cleanup Allowed', async () => {
  await seedUser('uid_a', 'member_a', 'Member A');
  await seedUser('uid_b', 'member_b', 'Member B');
  await seedUser('uid_c', 'member_c', 'Member C');
  await seedPost('post_inf', 'uid_a', 'member_a', 'approved', { likesCount: 2 });

  await testEnv.withSecurityRulesDisabled(async (ctx) => {
    const adminCtxDb = ctx.firestore();
    await setDoc(doc(adminCtxDb, 'postLikes', 'post_inf_uid_b'), {
      postId: 'post_inf',
      uid: 'uid_b',
      createdAt: 1000
    });
    await setDoc(doc(adminCtxDb, 'postLikes', 'post_inf_deleted_post_uid_b'), {
      postId: 'non_existent_post',
      uid: 'uid_b',
      createdAt: 1000
    });
  });

  const dbA = testEnv.authenticatedContext('uid_a').firestore();
  const dbB = testEnv.authenticatedContext('uid_b').firestore();
  const dbC = testEnv.authenticatedContext('uid_c').firestore();

  // Standalone postLikes delete without atomic -1 decrement MUST FAIL (blocks likesCount inflation)
  await assertFails(deleteDoc(doc(dbB, 'postLikes', 'post_inf_uid_b')));

  // Batch deleting postLikes while modifying title or keeping/deflating -2 MUST FAIL
  const badUnlikeTwo = writeBatch(dbB);
  badUnlikeTwo.delete(doc(dbB, 'postLikes', 'post_inf_uid_b'));
  badUnlikeTwo.update(doc(dbB, 'communityPosts', 'post_inf'), { likesCount: 0 });
  await assertFails(badUnlikeTwo.commit());

  const badUnlikeTitle = writeBatch(dbB);
  badUnlikeTitle.delete(doc(dbB, 'postLikes', 'post_inf_uid_b'));
  badUnlikeTitle.update(doc(dbB, 'communityPosts', 'post_inf'), { likesCount: 1, title: 'Hijacked' });
  await assertFails(badUnlikeTitle.commit());

  // Standalone postLikes create without atomic +1 increment MUST FAIL (blocks deflation cycles)
  await assertFails(
    setDoc(doc(dbC, 'postLikes', 'post_inf_uid_c'), {
      postId: 'post_inf',
      uid: 'uid_c',
      createdAt: serverTimestamp()
    })
  );

  // Other user cannot delete uid_b's postLike even in a batch
  const otherUnlike = writeBatch(dbC);
  otherUnlike.delete(doc(dbC, 'postLikes', 'post_inf_uid_b'));
  otherUnlike.update(doc(dbC, 'communityPosts', 'post_inf'), { likesCount: increment(-1) });
  await assertFails(otherUnlike.commit());

  // Valid atomic unlike (-1) SUCCEEDS and decrements likesCount by 1
  const validUnlike = writeBatch(dbB);
  validUnlike.delete(doc(dbB, 'postLikes', 'post_inf_uid_b'));
  validUnlike.update(doc(dbB, 'communityPosts', 'post_inf'), { likesCount: increment(-1) });
  await assertSucceeds(validUnlike.commit());
  const postSnap = await getDoc(doc(dbA, 'communityPosts', 'post_inf'));
  assert.equal(postSnap.data()?.likesCount, 1);

  // Re-like atomically (+1) SUCCEEDS
  const reLike = writeBatch(dbB);
  reLike.set(doc(dbB, 'postLikes', 'post_inf_uid_b'), {
    postId: 'post_inf',
    uid: 'uid_b',
    createdAt: serverTimestamp()
  });
  reLike.update(doc(dbB, 'communityPosts', 'post_inf'), { likesCount: increment(1) });
  await assertSucceeds(reLike.commit());

  // Orphaned postLikes cleanup when parent post is already deleted SUCCEEDS
  await assertSucceeds(deleteDoc(doc(dbB, 'postLikes', 'post_inf_deleted_post_uid_b')));

  // Atomic batch where author deletes parent post + postLikes doc cleanup SUCCEEDS
  await assertSucceeds(deleteDoc(doc(dbA, 'communityPosts', 'post_inf')));
  await assertSucceeds(deleteDoc(doc(dbB, 'postLikes', 'post_inf_uid_b')));
});

test('22. postLikes Owner-Only Privacy + First-Time getDoc on Non-Existent Doc', async () => {
  await seedUser('uid_a', 'member_a', 'Member A');
  await seedUser('uid_b', 'member_b', 'Member B');
  await seedUser('uid_c', 'member_c', 'Member C');
  await seedPost('post_priv', 'uid_a', 'member_a', 'approved', { likesCount: 1 });

  await testEnv.withSecurityRulesDisabled(async (ctx) => {
    await setDoc(doc(ctx.firestore(), 'postLikes', 'post_priv_uid_b'), {
      postId: 'post_priv',
      uid: 'uid_b',
      createdAt: 1000
    });
  });

  const guestDb = testEnv.unauthenticatedContext().firestore();
  const dbB = testEnv.authenticatedContext('uid_b').firestore();
  const dbC = testEnv.authenticatedContext('uid_c').firestore();

  // Owner CAN get existing own like, first-time non-existent own like, and list own likes
  await assertSucceeds(getDoc(doc(dbB, 'postLikes', 'post_priv_uid_b')));
  await assertSucceeds(getDoc(doc(dbB, 'postLikes', 'post_other_uid_b')));
  await assertSucceeds(getDocs(query(collection(dbB, 'postLikes'), where('uid', '==', 'uid_b'), limit(200))));

  // Owner CANNOT get malformed empty-postId doc '_uid_b'
  await assertFails(getDoc(doc(dbB, 'postLikes', '_uid_b')));

  // Guest and another user CANNOT read existing or non-existent postLikes of uid_b, nor enumerate
  await assertFails(getDoc(doc(guestDb, 'postLikes', 'post_priv_uid_b')));
  await assertFails(getDoc(doc(guestDb, 'postLikes', 'post_other_uid_b')));
  await assertFails(getDocs(collection(guestDb, 'postLikes')));

  await assertFails(getDoc(doc(dbC, 'postLikes', 'post_priv_uid_b')));
  await assertFails(getDoc(doc(dbC, 'postLikes', 'post_other_uid_b')));
  await assertFails(getDocs(collection(dbC, 'postLikes')));
  await assertFails(getDocs(query(collection(dbC, 'postLikes'), where('uid', '==', 'uid_b'), limit(50))));
});

test('23. Option B follows Privacy (Guests Denied, Signed-In Allowed) & Canonical DisplayName Enforcement', async () => {
  await seedUser('uid_a', 'member_a', 'Member A');
  await seedUser('uid_b', 'member_b', 'Member B');
  await seedUser('uid_c', 'member_c', 'Member C');

  const guestDb = testEnv.unauthenticatedContext().firestore();
  const dbA = testEnv.authenticatedContext('uid_a').firestore();
  const dbC = testEnv.authenticatedContext('uid_c').firestore();

  // Spoofed displayName on follow create MUST FAIL
  await assertFails(
    setDoc(doc(dbA, 'follows', 'uid_a_uid_b'), {
      followerUid: 'uid_a',
      followerUsername: 'member_a',
      followerDisplayName: 'Fake Name',
      targetUid: 'uid_b',
      targetUsername: 'member_b',
      targetDisplayName: 'Member B',
      createdAt: serverTimestamp()
    })
  );
  await assertFails(
    setDoc(doc(dbA, 'follows', 'uid_a_uid_b'), {
      followerUid: 'uid_a',
      followerUsername: 'member_a',
      followerDisplayName: 'Member A',
      targetUid: 'uid_b',
      targetUsername: 'member_b',
      targetDisplayName: 'Imposter Target',
      createdAt: serverTimestamp()
    })
  );

  // Valid canonical follow SUCCEEDS
  await assertSucceeds(
    setDoc(doc(dbA, 'follows', 'uid_a_uid_b'), {
      followerUid: 'uid_a',
      followerUsername: 'member_a',
      followerDisplayName: 'Member A',
      targetUid: 'uid_b',
      targetUsername: 'member_b',
      targetDisplayName: 'Member B',
      createdAt: serverTimestamp()
    })
  );

  // Option B: Guest CANNOT get, list, or count follows
  await assertFails(getDoc(doc(guestDb, 'follows', 'uid_a_uid_b')));
  await assertFails(getDocs(collection(guestDb, 'follows')));
  await assertFails(getDocs(query(collection(guestDb, 'follows'), where('targetUid', '==', 'uid_b'), orderBy('createdAt', 'desc'), limit(40))));
  await assertFails(getCountFromServer(query(collection(guestDb, 'follows'), where('targetUid', '==', 'uid_b'))));

  // Signed-in users CAN read follows, list followers/following, and aggregate counts
  await assertSucceeds(getDoc(doc(dbC, 'follows', 'uid_a_uid_b')));
  await assertSucceeds(getDocs(query(collection(dbC, 'follows'), where('targetUid', '==', 'uid_b'), orderBy('createdAt', 'desc'), limit(40))));
  await assertSucceeds(getCountFromServer(query(collection(dbC, 'follows'), where('targetUid', '==', 'uid_b'))));

  // Other user cannot delete uid_a's follow; owner uid_a can delete
  await assertFails(deleteDoc(doc(dbC, 'follows', 'uid_a_uid_b')));
  await assertSucceeds(deleteDoc(doc(dbA, 'follows', 'uid_a_uid_b')));
});

test('24. users Public Get + Bounded List (<= 100) + Unbounded/Over-Limit List Denied', async () => {
  await seedUser('uid_a', 'member_a', 'Member A');
  await seedUser('uid_b', 'member_b', 'Member B');

  const guestDb = testEnv.unauthenticatedContext().firestore();
  const dbA = testEnv.authenticatedContext('uid_a').firestore();

  // Public single-doc get and bounded list (36 / 100) SUCCEED
  await assertSucceeds(getDoc(doc(guestDb, 'users', 'uid_a')));
  await assertSucceeds(getDocs(query(collection(guestDb, 'users'), orderBy('createdAt', 'desc'), limit(36))));
  await assertSucceeds(getDocs(query(collection(guestDb, 'users'), limit(100))));

  // Unbounded or over-100 list queries DENIED
  await assertFails(getDocs(collection(guestDb, 'users')));
  await assertFails(getDocs(query(collection(guestDb, 'users'), limit(101))));

  // Unauthorized user modification / deletion DENIED
  await assertFails(updateDoc(doc(dbA, 'users', 'uid_b'), { bio: 'Hacked', updatedAt: serverTimestamp() }));
  await assertFails(deleteDoc(doc(dbA, 'users', 'uid_a')));
});

test('25. Canonical Author Profile Enforcement & Admin Moderation After Author Rename', async () => {
  await seedAdmin('admin_1');
  await seedUser('uid_a', 'member_a', 'Member A');
  const dbA = testEnv.authenticatedContext('uid_a').firestore();
  const adminDb = testEnv.authenticatedContext('admin_1').firestore();

  // Spoofed authorDisplayName on post create DENIED
  const spoofBatch = writeBatch(dbA);
  spoofBatch.set(doc(dbA, 'userRateLimits', 'uid_a'), {
    uid: 'uid_a',
    lastPostAt: serverTimestamp(),
    updatedAt: serverTimestamp()
  });
  spoofBatch.set(doc(dbA, 'communityPosts', 'post_spoof_name'), {
    authorUid: 'uid_a',
    authorUsername: 'member_a',
    authorDisplayName: 'Admin Imposter',
    authorAvatarUrl: 'https://example.com/avatar.png',
    title: 'Valid Looking Title',
    body: 'Attempting to spoof authorDisplayName on creation.',
    category: 'general',
    rating: null,
    textColor: 'default',
    externalLink: '',
    externalLinkLabel: '',
    tags: [],
    likesCount: 0,
    status: 'approved',
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp()
  });
  await assertFails(spoofBatch.commit());

  // Valid auto-published post SUCCEEDS
  const validBatch = writeBatch(dbA);
  validBatch.set(doc(dbA, 'userRateLimits', 'uid_a'), {
    uid: 'uid_a',
    lastPostAt: serverTimestamp(),
    updatedAt: serverTimestamp()
  });
  validBatch.set(doc(dbA, 'communityPosts', 'post_rename_compat'), {
    authorUid: 'uid_a',
    authorUsername: 'member_a',
    authorDisplayName: 'Member A',
    authorAvatarUrl: 'https://example.com/avatar.png',
    title: 'Post Created Before Profile Rename',
    body: 'Testing that admin moderation still works after user renames displayName.',
    category: 'general',
    rating: null,
    textColor: 'default',
    externalLink: '',
    externalLinkLabel: '',
    tags: [],
    likesCount: 0,
    status: 'approved',
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp()
  });
  await assertSucceeds(validBatch.commit());

  // Author updates their profile displayName & avatarUrl
  await assertSucceeds(
    updateDoc(doc(dbA, 'users', 'uid_a'), {
      displayName: 'Member A Renamed',
      avatarUrl: 'https://example.com/new-avatar.png',
      updatedAt: serverTimestamp()
    })
  );

  // Admin can STILL moderate the post without hitting author profile mismatch
  await assertSucceeds(
    updateDoc(doc(adminDb, 'communityPosts', 'post_rename_compat'), {
      status: 'rejected',
      moderatedBy: 'admin_1',
      moderatedAt: serverTimestamp(),
      moderationNote: 'Moderated after rename',
      updatedAt: serverTimestamp()
    })
  );
});

test('26. Comments Privacy (Pending/Rejected), Update Rules & Atomic Post-Unapproval Batch Protection', async () => {
  await seedAdmin('admin_1');
  await seedUser('uid_a', 'member_a', 'Member A');
  await seedUser('uid_b', 'member_b', 'Member B');
  await seedUser('uid_c', 'member_c', 'Member C');
  await seedPost('post_app', 'uid_a', 'member_a', 'approved');
  await seedPost('post_pend', 'uid_a', 'member_a', 'pending');
  await seedPost('post_rej', 'uid_a', 'member_a', 'rejected');

  await testEnv.withSecurityRulesDisabled(async (ctx) => {
    const adminCtxDb = ctx.firestore();
    await setDoc(doc(adminCtxDb, 'comments', 'c_on_pend'), {
      postId: 'post_pend',
      parentId: null,
      authorUid: 'uid_b',
      authorUsername: 'member_b',
      authorDisplayName: 'Member B',
      authorAvatarUrl: 'https://example.com/avatar.png',
      body: 'Comment left before unapproval',
      textColor: 'default',
      externalLink: '',
      rating: null,
      createdAt: 1000,
      updatedAt: 1000
    });
    await setDoc(doc(adminCtxDb, 'comments', 'c_on_rej'), {
      postId: 'post_rej',
      parentId: null,
      authorUid: 'uid_b',
      authorUsername: 'member_b',
      authorDisplayName: 'Member B',
      authorAvatarUrl: 'https://example.com/avatar.png',
      body: 'Comment on rejected post',
      textColor: 'default',
      externalLink: '',
      rating: null,
      createdAt: 1000,
      updatedAt: 1000
    });
  });

  const guestDb = testEnv.unauthenticatedContext().firestore();
  const dbA = testEnv.authenticatedContext('uid_a').firestore();
  const dbB = testEnv.authenticatedContext('uid_b').firestore();
  const dbC = testEnv.authenticatedContext('uid_c').firestore();
  const adminDb = testEnv.authenticatedContext('admin_1').firestore();

  // Guest & third user CANNOT read pending/rejected posts OR their comments
  await assertFails(getDocs(query(collection(guestDb, 'communityPosts'), orderBy('createdAt', 'desc'), limit(15))));
  await assertFails(getDoc(doc(guestDb, 'comments', 'c_on_pend')));
  await assertFails(getDoc(doc(dbC, 'comments', 'c_on_pend')));
  await assertFails(getDoc(doc(guestDb, 'comments', 'c_on_rej')));
  await assertFails(getDocs(query(collection(guestDb, 'comments'), where('postId', '==', 'post_pend'))));
  await assertFails(getDocs(query(collection(dbC, 'comments'), where('postId', '==', 'post_pend'))));
  await assertSucceeds(getDoc(doc(adminDb, 'comments', 'c_on_pend')));

  // Author CANNOT update own comment when parent post is pending or rejected
  await assertFails(updateDoc(doc(dbB, 'comments', 'c_on_pend'), { body: 'Edited on pending', updatedAt: serverTimestamp() }));
  await assertFails(updateDoc(doc(dbB, 'comments', 'c_on_rej'), { body: 'Edited on rejected', updatedAt: serverTimestamp() }));

  // Author CAN create & update own comment on approved post with canonical author fields
  await assertSucceeds(
    setDoc(doc(dbB, 'comments', 'c_on_app'), {
      postId: 'post_app',
      parentId: null,
      authorUid: 'uid_b',
      authorUsername: 'member_b',
      authorDisplayName: 'Member B',
      authorAvatarUrl: 'https://example.com/avatar.png',
      body: 'Initial valid comment',
      textColor: 'default',
      externalLink: '',
      rating: null,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp()
    })
  );
  await assertSucceeds(
    updateDoc(doc(dbB, 'comments', 'c_on_app'), {
      body: 'Updated valid comment body',
      updatedAt: serverTimestamp()
    })
  );

  // Atomic batch where admin rejects post while adding a comment MUST FAIL (existsAfter/getAfter)
  await seedUser('admin_1', 'admin_handle', 'Admin User');
  const raceBatch = writeBatch(adminDb);
  raceBatch.update(doc(adminDb, 'communityPosts', 'post_app'), {
    status: 'rejected',
    moderatedBy: 'admin_1',
    moderatedAt: serverTimestamp(),
    moderationNote: 'Rejected in race batch',
    updatedAt: serverTimestamp()
  });
  raceBatch.set(doc(adminDb, 'comments', 'c_race'), {
    postId: 'post_app',
    parentId: null,
    authorUid: 'admin_1',
    authorUsername: 'admin_handle',
    authorDisplayName: 'Admin User',
    authorAvatarUrl: 'https://example.com/avatar.png',
    body: 'Sneaky comment during post rejection',
    textColor: 'default',
    externalLink: '',
    rating: null,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp()
  });
  await assertFails(raceBatch.commit());

  // Author self-like (+1) & full 5-tag + imageUrls author edit preserving 'approved' status passes cleanly
  const selfLikeBatch = writeBatch(dbA);
  selfLikeBatch.set(doc(dbA, 'postLikes', 'post_app_uid_a'), {
    postId: 'post_app',
    uid: 'uid_a',
    createdAt: serverTimestamp()
  });
  selfLikeBatch.update(doc(dbA, 'communityPosts', 'post_app'), {
    likesCount: increment(1)
  });
  await assertSucceeds(selfLikeBatch.commit());

  await assertSucceeds(
    updateDoc(doc(dbA, 'communityPosts', 'post_app'), {
      authorDisplayName: 'Member A',
      authorAvatarUrl: 'https://example.com/avatar.png',
      title: 'Full Five Tag Approved Post Edit Check',
      body: 'Verifying author update with all optional fields, imageUrls, and 5 tags passes cleanly.',
      category: 'shopping-deals',
      rating: 5,
      textColor: 'emerald',
      externalLink: 'https://example.com/verified-offer',
      externalLinkLabel: 'Check Offer',
      imageUrls: ['https://example.com/offer1.jpg', 'https://example.com/offer2.jpg'],
      tags: ['deals', 'verified', 'tech', 'india', 'save'],
      updatedAt: serverTimestamp()
    })
  );
});

test('27. Deterministic Reports Anti-Spam, Target Validation & Duplicate Prevention', async () => {
  await seedUser('uid_a', 'member_a', 'Member A');
  await seedUser('uid_b', 'member_b', 'Member B');
  await seedUser('uid_c', 'member_c', 'Member C');
  await seedPost('post_app', 'uid_a', 'member_a', 'approved');
  await seedPost('post_pend', 'uid_a', 'member_a', 'pending');

  const dbB = testEnv.authenticatedContext('uid_b').firestore();
  const dbC = testEnv.authenticatedContext('uid_c').firestore();

  // Owner CAN check existence of deterministic non-existent reportId (resource == null)
  await assertSucceeds(getDoc(doc(dbB, 'reports', 'post_post_app_uid_b')));
  // Another user CANNOT probe uid_b's reportId
  await assertFails(getDoc(doc(dbC, 'reports', 'post_post_app_uid_b')));

  // Random non-deterministic reportId DENIED
  await assertFails(
    setDoc(doc(dbB, 'reports', 'random_report_id'), {
      targetType: 'post',
      targetId: 'post_app',
      reporterUid: 'uid_b',
      reason: 'Random doc ID spam test',
      status: 'open',
      createdAt: serverTimestamp()
    })
  );

  // Invalid targetId characters (dots/traversal) or pending/non-existent target DENIED
  await assertFails(
    setDoc(doc(dbB, 'reports', 'post_..evil_uid_b'), {
      targetType: 'post',
      targetId: '..evil',
      reporterUid: 'uid_b',
      reason: 'Traversal characters test',
      status: 'open',
      createdAt: serverTimestamp()
    })
  );
  await assertFails(
    setDoc(doc(dbB, 'reports', 'post_badtarget_uid_b'), {
      targetType: 'post',
      targetId: '../evil',
      reporterUid: 'uid_b',
      reason: 'Traversal slash targetId test',
      status: 'open',
      createdAt: serverTimestamp()
    })
  );
  await assertFails(
    setDoc(doc(dbB, 'reports', 'post_post_pend_uid_b'), {
      targetType: 'post',
      targetId: 'post_pend',
      reporterUid: 'uid_b',
      reason: 'Reporting pending post',
      status: 'open',
      createdAt: serverTimestamp()
    })
  );

  // Valid approved post report & existing user report SUCCEED
  await assertSucceeds(
    setDoc(doc(dbB, 'reports', 'post_post_app_uid_b'), {
      targetType: 'post',
      targetId: 'post_app',
      reporterUid: 'uid_b',
      reason: 'Potential spam link check',
      status: 'open',
      createdAt: serverTimestamp()
    })
  );
  await assertSucceeds(
    setDoc(doc(dbB, 'reports', 'user_uid_a_uid_b'), {
      targetType: 'user',
      targetId: 'uid_a',
      reporterUid: 'uid_b',
      reason: 'Suspicious profile claim check',
      status: 'open',
      createdAt: serverTimestamp()
    })
  );

  // Duplicate report by same user for same target DENIED
  await assertFails(
    setDoc(doc(dbB, 'reports', 'post_post_app_uid_b'), {
      targetType: 'post',
      targetId: 'post_app',
      reporterUid: 'uid_b',
      reason: 'Duplicate spam report',
      status: 'open',
      createdAt: serverTimestamp()
    })
  );
});

test('28. All 20 Reserved Usernames Enforced in Firestore Rules', async () => {
  const reservedList = [
    'admin', 'administrator', 'sainiwalaa', 'support', 'moderator',
    'mod', 'staff', 'official', 'post', 'posts',
    'null', 'undefined', 'system', 'root', 'api',
    'community', 'deals', 'blog', 'resources', 'sarkari_kaam'
  ];
  const dbB = testEnv.authenticatedContext('uid_b').firestore();
  for (const name of reservedList) {
    const b = writeBatch(dbB);
    b.set(doc(dbB, 'usernames', name), { uid: 'uid_b', username: name, createdAt: serverTimestamp() });
    b.set(doc(dbB, 'users', 'uid_b'), {
      uid: 'uid_b',
      username: name,
      displayName: 'Test Member',
      bio: '',
      city: '',
      avatarUrl: '',
      socialLinks: { instagram: '', facebook: '', youtube: '', website: '' },
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp()
    });
    await assertFails(b.commit());
  }
});

test('29. Server-Enforced 30s Post Rate Limit (userRateLimits/{uid} Cooldown & Tamper Prevention)', async () => {
  await seedUser('uid_a', 'member_a', 'Member A');
  await seedUser('uid_b', 'member_b', 'Member B');
  const dbA = testEnv.authenticatedContext('uid_a').firestore();
  const dbB = testEnv.authenticatedContext('uid_b').firestore();

  const makePost = (title) => ({
    authorUid: 'uid_a',
    authorUsername: 'member_a',
    authorDisplayName: 'Member A',
    authorAvatarUrl: 'https://example.com/avatar.png',
    title,
    body: 'Testing server-enforced rate limit cooldown in Firestore rules.',
    category: 'general',
    rating: null,
    textColor: 'default',
    externalLink: '',
    externalLinkLabel: '',
    imageUrls: [],
    tags: [],
    likesCount: 0,
    status: 'approved',
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp()
  });

  // 1st post batch SUCCEEDS and writes userRateLimits/uid_a
  const b1 = writeBatch(dbA);
  b1.set(doc(dbA, 'userRateLimits', 'uid_a'), {
    uid: 'uid_a',
    lastPostAt: serverTimestamp(),
    updatedAt: serverTimestamp()
  });
  b1.set(doc(dbA, 'communityPosts', 'post_rl_1'), makePost('Rate Limit First Post'));
  await assertSucceeds(b1.commit());

  // Other user cannot read uid_a rate limit; uid_a can read own rate limit; neither can delete or backdate it
  await assertSucceeds(getDoc(doc(dbA, 'userRateLimits', 'uid_a')));
  await assertFails(getDoc(doc(dbB, 'userRateLimits', 'uid_a')));
  await assertFails(deleteDoc(doc(dbA, 'userRateLimits', 'uid_a')));
  await assertFails(
    updateDoc(doc(dbA, 'userRateLimits', 'uid_a'), {
      lastPostAt: Timestamp.fromMillis(Date.now() - 120_000),
      updatedAt: serverTimestamp()
    })
  );

  // Immediate 2nd post within 30s cooldown MUST FAIL
  const b2 = writeBatch(dbA);
  b2.set(doc(dbA, 'userRateLimits', 'uid_a'), {
    uid: 'uid_a',
    lastPostAt: serverTimestamp(),
    updatedAt: serverTimestamp()
  });
  b2.set(doc(dbA, 'communityPosts', 'post_rl_2'), makePost('Immediate Rapid Spam Post'));
  await assertFails(b2.commit());

  // Once >= 30s have elapsed since lastPostAt, 2nd post batch SUCCEEDS
  await testEnv.withSecurityRulesDisabled(async (ctx) => {
    await setDoc(doc(ctx.firestore(), 'userRateLimits', 'uid_a'), {
      uid: 'uid_a',
      lastPostAt: Timestamp.fromMillis(Date.now() - 35_000),
      updatedAt: Timestamp.fromMillis(Date.now() - 35_000)
    });
  });
  const b3 = writeBatch(dbA);
  b3.set(doc(dbA, 'userRateLimits', 'uid_a'), {
    uid: 'uid_a',
    lastPostAt: serverTimestamp(),
    updatedAt: serverTimestamp()
  });
  b3.set(doc(dbA, 'communityPosts', 'post_rl_3'), makePost('Post After Cooldown Expired'));
  await assertSucceeds(b3.commit());
});

test('30. Post imageUrls Validation (>2, non-HTTPS denied) & Title/Body Length Bounds', async () => {
  await seedUser('uid_a', 'member_a', 'Member A');
  const dbA = testEnv.authenticatedContext('uid_a').firestore();

  const tryCreate = async (postId, override) => {
    const b = writeBatch(dbA);
    b.set(doc(dbA, 'userRateLimits', 'uid_a'), {
      uid: 'uid_a',
      lastPostAt: serverTimestamp(),
      updatedAt: serverTimestamp()
    });
    b.set(doc(dbA, 'communityPosts', postId), {
      authorUid: 'uid_a',
      authorUsername: 'member_a',
      authorDisplayName: 'Member A',
      authorAvatarUrl: 'https://example.com/avatar.png',
      title: 'Valid Post Title Length',
      body: 'Valid post body content longer than minimum characters required.',
      category: 'shopping-deals',
      rating: null,
      textColor: 'default',
      externalLink: '',
      externalLinkLabel: '',
      imageUrls: ['https://example.com/1.jpg', 'https://example.com/2.jpg'],
      tags: ['deals'],
      likesCount: 0,
      status: 'approved',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
      ...override
    });
    return b.commit();
  };

  // >2 imageUrls, non-HTTPS URL, title > 140 chars, body > 3000 chars DENIED
  await assertFails(
    tryCreate('post_3_imgs', {
      imageUrls: ['https://example.com/1.jpg', 'https://example.com/2.jpg', 'https://example.com/3.jpg']
    })
  );
  await assertFails(tryCreate('post_http_img', { imageUrls: ['http://insecure.example.com/1.jpg'] }));
  await assertFails(tryCreate('post_long_title', { title: 'A'.repeat(141) }));
  await assertFails(tryCreate('post_long_body', { body: 'B'.repeat(3001) }));

  // Valid 2 HTTPS imageUrls SUCCEEDS
  await assertSucceeds(tryCreate('post_2_imgs', {}));
  const saved = await getDoc(doc(dbA, 'communityPosts', 'post_2_imgs'));
  assert.deepEqual(saved.data()?.imageUrls, ['https://example.com/1.jpg', 'https://example.com/2.jpg']);

  // Maxed-out create (140-char title, 3000-char body, 5 tags, 2 imageUrls, externalLink) + full update SUCCEEDS
  await testEnv.withSecurityRulesDisabled(async (ctx) => {
    await setDoc(doc(ctx.firestore(), 'userRateLimits', 'uid_a'), {
      uid: 'uid_a',
      lastPostAt: Timestamp.fromMillis(Date.now() - 40_000),
      updatedAt: Timestamp.fromMillis(Date.now() - 40_000)
    });
  });
  await assertSucceeds(
    tryCreate('post_max_fields', {
      title: 'T'.repeat(140),
      body: 'B'.repeat(3000),
      rating: 5,
      textColor: 'indigo',
      externalLink: 'https://example.com/full-offer-details',
      externalLinkLabel: 'Official Offer',
      imageUrls: ['https://cdn.example.com/img1.webp', 'https://cdn.example.com/img2.png'],
      tags: ['tag_one', 'tag_two', 'tag_three', 'tag_four', 'tag_five']
    })
  );
  await assertSucceeds(
    updateDoc(doc(dbA, 'communityPosts', 'post_max_fields'), {
      authorDisplayName: 'Member A',
      authorAvatarUrl: 'https://example.com/avatar.png',
      title: 'U'.repeat(140),
      body: 'C'.repeat(3000),
      category: 'gyan-tech',
      rating: 4,
      textColor: 'rose',
      externalLink: 'https://example.com/updated-offer',
      externalLinkLabel: 'Updated Link',
      imageUrls: ['https://cdn.example.com/u1.jpg', 'https://cdn.example.com/u2.jpg'],
      tags: ['alpha', 'beta', 'gamma', 'delta', 'epsilon'],
      updatedAt: serverTimestamp()
    })
  );
});

test('31. Dot Usernames Allowed Safely & Dot-Edge / Impersonation Usernames Denied in Rules', async () => {
  const createProfile = async (uid, username) => {
    const db = testEnv.authenticatedContext(uid).firestore();
    const b = writeBatch(db);
    b.set(doc(db, 'usernames', username), {
      uid,
      username,
      createdAt: serverTimestamp()
    });
    b.set(doc(db, 'users', uid), {
      uid,
      username,
      displayName: 'Dot Member',
      bio: '',
      city: 'Jaipur',
      avatarUrl: '',
      socialLinks: { instagram: '', facebook: '', youtube: '', website: '' },
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp()
    });
    return b.commit();
  };

  // Valid dot usernames succeed
  await assertSucceeds(createProfile('uid_dot_1', 'rahul.jaipur'));
  await assertSucceeds(createProfile('uid_dot_2', 'saini.deals_01'));
  await assertSucceeds(createProfile('uid_dot_3', 'a.b.c'));

  // Leading dot, trailing dot, consecutive dots, spaces, and dot-impersonation of reserved words MUST FAIL
  for (const [idx, badName] of [
    '.rahul',
    'rahul.',
    'rahul..jaipur',
    'rahul jaipur',
    'saini.walaa',
    'ad.min'
  ].entries()) {
    await assertFails(createProfile(`uid_bad_dot_${idx}`, badName));
  }
});

test('32. Optional Social Links (0 links, empty map {}, 1 link) & Empty Avatar Succeed Without Blocking Profile', async () => {
  const dbEmptyMap = testEnv.authenticatedContext('uid_empty_map').firestore();
  const b1 = writeBatch(dbEmptyMap);
  b1.set(doc(dbEmptyMap, 'usernames', 'zero.links'), {
    uid: 'uid_empty_map',
    username: 'zero.links',
    createdAt: serverTimestamp()
  });
  b1.set(doc(dbEmptyMap, 'users', 'uid_empty_map'), {
    uid: 'uid_empty_map',
    username: 'zero.links',
    displayName: 'Zero Links User',
    bio: '',
    city: '',
    avatarUrl: '',
    socialLinks: {},
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp()
  });
  await assertSucceeds(b1.commit());

  // Updating with only 1 social link succeeds, while javascript:/http: still fails
  await assertSucceeds(
    updateDoc(doc(dbEmptyMap, 'users', 'uid_empty_map'), {
      socialLinks: {
        instagram: 'https://instagram.com/zero.links',
        facebook: '',
        youtube: '',
        website: ''
      },
      updatedAt: serverTimestamp()
    })
  );
  await assertFails(
    updateDoc(doc(dbEmptyMap, 'users', 'uid_empty_map'), {
      socialLinks: {
        instagram: 'javascript:alert(1)'
      },
      updatedAt: serverTimestamp()
    })
  );
});

test('33. Concurrent Post Creation Race Enforces 30s userRateLimits Cooldown & Profile Requirement', async () => {
  await seedUser('uid_race', 'race.member', 'Race Member');
  const dbRace = testEnv.authenticatedContext('uid_race').firestore();

  const submitPost = (postId) => {
    const b = writeBatch(dbRace);
    b.set(doc(dbRace, 'userRateLimits', 'uid_race'), {
      uid: 'uid_race',
      lastPostAt: serverTimestamp(),
      updatedAt: serverTimestamp()
    });
    b.set(doc(dbRace, 'communityPosts', postId), {
      authorUid: 'uid_race',
      authorUsername: 'race.member',
      authorDisplayName: 'Race Member',
      authorAvatarUrl: 'https://example.com/avatar.png',
      title: `Concurrent Post Check ${postId}`,
      body: 'Testing concurrent post creation race condition against userRateLimits.',
      category: 'general',
      rating: null,
      textColor: 'default',
      externalLink: '',
      externalLinkLabel: '',
      imageUrls: [],
      tags: [],
      likesCount: 0,
      status: 'approved',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp()
    });
    return b.commit();
  };

  const results = await Promise.allSettled([submitPost('race_p1'), submitPost('race_p2')]);
  const succeeded = results.filter((r) => r.status === 'fulfilled').length;
  const rejected = results.filter((r) => r.status === 'rejected').length;
  assert.equal(succeeded, 1);
  assert.equal(rejected, 1);
});

async function createSocialAtomicForTest(db, uid, accountId, data) {
  const accountRef = doc(db, 'users', uid, 'socialAccounts', accountId);
  const quotaRef = doc(db, 'users', uid, 'meta', 'socialQuota');
  return runTransaction(db, async (tx) => {
    const quotaSnap = await tx.get(quotaRef);
    const nextCount = quotaSnap.exists() ? quotaSnap.data().count + 1 : 1;
    tx.set(accountRef, data);
    if (quotaSnap.exists()) {
      tx.update(quotaRef, {
        count: nextCount,
        lastOp: 'create',
        lastAccountId: accountId,
        updatedAt: serverTimestamp()
      });
    } else {
      tx.set(quotaRef, {
        count: 1,
        lastOp: 'create',
        lastAccountId: accountId,
        updatedAt: serverTimestamp()
      });
    }
  });
}

async function deleteSocialAtomicForTest(db, uid, accountId) {
  const accountRef = doc(db, 'users', uid, 'socialAccounts', accountId);
  const quotaRef = doc(db, 'users', uid, 'meta', 'socialQuota');
  return runTransaction(db, async (tx) => {
    const quotaSnap = await tx.get(quotaRef);
    const nextCount = quotaSnap.exists() ? quotaSnap.data().count - 1 : -1;
    tx.delete(accountRef);
    tx.update(quotaRef, {
      count: nextCount,
      lastOp: 'delete',
      lastAccountId: accountId,
      updatedAt: serverTimestamp()
    });
  });
}

test('34. socialAccounts Public Get, Bounded List (<= 30) & Strict Owner-Only Writes/Deletes', async () => {
  await seedAdmin('admin_1');
  await seedUser('uid_a', 'social_a', 'Social A');
  await seedUser('uid_b', 'social_b', 'Social B');

  const guestDb = testEnv.unauthenticatedContext().firestore();
  const dbA = testEnv.authenticatedContext('uid_a').firestore();
  const dbB = testEnv.authenticatedContext('uid_b').firestore();
  const adminDb = testEnv.authenticatedContext('admin_1').firestore();
  const noProfDb = testEnv.authenticatedContext('uid_noprof').firestore();

  const validIg = {
    id: 'sa_instagram_main',
    platform: 'instagram',
    username: 'social_a',
    profileUrl: 'https://www.instagram.com/social_a/',
    discoveryStatus: 'unavailable',
    discoveryNote: 'Profile link ready.',
    isLegacySynced: true,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp()
  };

  // Unprofiled user cannot create socialAccounts entry (with or without quota)
  await assertFails(createSocialAtomicForTest(noProfDb, 'uid_noprof', 'sa_instagram_main', validIg));
  // Guest, other user, and admin cannot create
  await assertFails(createSocialAtomicForTest(guestDb, 'uid_a', 'sa_instagram_main', validIg));
  await assertFails(createSocialAtomicForTest(dbB, 'uid_a', 'sa_instagram_main', validIg));
  await assertFails(createSocialAtomicForTest(adminDb, 'uid_a', 'sa_instagram_main', validIg));

  // Standalone create without quota counter fails
  await assertFails(setDoc(doc(dbA, 'users', 'uid_a', 'socialAccounts', 'sa_instagram_main'), validIg));

  // Owner creates first account + quota counter atomically
  await assertSucceeds(createSocialAtomicForTest(dbA, 'uid_a', 'sa_instagram_main', validIg));
  const quotaAfterFirst = await assertSucceeds(getDoc(doc(dbA, 'users', 'uid_a', 'meta', 'socialQuota')));
  assert.equal(quotaAfterFirst.data()?.count, 1);
  assert.equal(quotaAfterFirst.data()?.lastOp, 'create');
  assert.equal(quotaAfterFirst.data()?.lastAccountId, 'sa_instagram_main');

  // Public get & bounded list (<= 30) allowed on socialAccounts, while meta/socialQuota is owner-only
  await assertSucceeds(getDoc(doc(guestDb, 'users', 'uid_a', 'socialAccounts', 'sa_instagram_main')));
  await assertSucceeds(getDocs(query(collection(guestDb, 'users', 'uid_a', 'socialAccounts'), limit(20))));
  await assertSucceeds(getDocs(query(collection(guestDb, 'users', 'uid_a', 'socialAccounts'), limit(30))));
  await assertFails(getDoc(doc(guestDb, 'users', 'uid_a', 'meta', 'socialQuota')));
  await assertFails(getDoc(doc(dbB, 'users', 'uid_a', 'meta', 'socialQuota')));
  await assertFails(getDoc(doc(adminDb, 'users', 'uid_a', 'meta', 'socialQuota')));
  await assertFails(getDocs(collection(dbA, 'users', 'uid_a', 'meta')));

  // Unbounded list & over-30 list denied
  await assertFails(getDocs(collection(guestDb, 'users', 'uid_a', 'socialAccounts')));
  await assertFails(getDocs(query(collection(guestDb, 'users', 'uid_a', 'socialAccounts'), limit(31))));

  // Non-owner, guest, and admin cannot update or delete
  await assertFails(updateDoc(doc(guestDb, 'users', 'uid_a', 'socialAccounts', 'sa_instagram_main'), { username: 'hack', updatedAt: serverTimestamp() }));
  await assertFails(updateDoc(doc(dbB, 'users', 'uid_a', 'socialAccounts', 'sa_instagram_main'), { username: 'hack', updatedAt: serverTimestamp() }));
  await assertFails(updateDoc(doc(adminDb, 'users', 'uid_a', 'socialAccounts', 'sa_instagram_main'), { username: 'hack', updatedAt: serverTimestamp() }));
  await assertFails(deleteSocialAtomicForTest(guestDb, 'uid_a', 'sa_instagram_main'));
  await assertFails(deleteSocialAtomicForTest(dbB, 'uid_a', 'sa_instagram_main'));
  await assertFails(deleteSocialAtomicForTest(adminDb, 'uid_a', 'sa_instagram_main'));

  // Standalone delete without quota decrement MUST FAIL
  await assertFails(deleteDoc(doc(dbA, 'users', 'uid_a', 'socialAccounts', 'sa_instagram_main')));

  // Owner can update allowed fields without touching quota, and delete atomically with quota decrement
  await assertSucceeds(
    updateDoc(doc(dbA, 'users', 'uid_a', 'socialAccounts', 'sa_instagram_main'), {
      username: 'social_a_new',
      profileUrl: 'https://www.instagram.com/social_a_new/',
      updatedAt: serverTimestamp()
    })
  );
  await assertSucceeds(deleteSocialAtomicForTest(dbA, 'uid_a', 'sa_instagram_main'));
  const quotaAfterDelete = await assertSucceeds(getDoc(doc(dbA, 'users', 'uid_a', 'meta', 'socialQuota')));
  assert.equal(quotaAfterDelete.data()?.count, 0);
  assert.equal(quotaAfterDelete.data()?.lastOp, 'delete');
  assert.equal(quotaAfterDelete.data()?.lastAccountId, 'sa_instagram_main');
});

test('35. socialAccounts Rejects Bad IDs, Extra Fields, Immutable Mutations, Unsafe URLs & Forged Timestamps', async () => {
  await seedUser('uid_a', 'social_a', 'Social A');
  const dbA = testEnv.authenticatedContext('uid_a').firestore();

  const base = {
    id: 'sa_telegram_1',
    platform: 'telegram',
    username: 'sainiwalaa_hub',
    profileUrl: 'https://t.me/sainiwalaa_hub',
    discoveryStatus: 'unavailable',
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp()
  };

  // Bad accountId format / mismatched id
  await assertFails(createSocialAtomicForTest(dbA, 'uid_a', 'badid', { ...base, id: 'badid' }));
  await assertFails(createSocialAtomicForTest(dbA, 'uid_a', 'sa_telegram_1', { ...base, id: 'sa_telegram_other' }));
  // Unknown platform, extra field, blank username
  await assertFails(createSocialAtomicForTest(dbA, 'uid_a', 'sa_telegram_1', { ...base, platform: 'myspace' }));
  await assertFails(createSocialAtomicForTest(dbA, 'uid_a', 'sa_telegram_1', { ...base, extraHack: true }));
  await assertFails(createSocialAtomicForTest(dbA, 'uid_a', 'sa_telegram_1', { ...base, username: '   ' }));
  // Unsafe URLs
  for (const badUrl of [
    'http://t.me/sainiwalaa_hub',
    'javascript:alert(1)',
    'data:text/html,<script>alert(1)</script>',
    ''
  ]) {
    await assertFails(createSocialAtomicForTest(dbA, 'uid_a', 'sa_telegram_1', { ...base, profileUrl: badUrl }));
  }
  // Forged timestamps
  await assertFails(createSocialAtomicForTest(dbA, 'uid_a', 'sa_telegram_1', { ...base, createdAt: 1000 }));
  await assertFails(createSocialAtomicForTest(dbA, 'uid_a', 'sa_telegram_1', { ...base, updatedAt: 1000 }));

  // Valid create then verify immutability of id, platform & createdAt on update
  await assertSucceeds(createSocialAtomicForTest(dbA, 'uid_a', 'sa_telegram_1', base));
  await assertFails(updateDoc(doc(dbA, 'users', 'uid_a', 'socialAccounts', 'sa_telegram_1'), { id: 'sa_telegram_2', updatedAt: serverTimestamp() }));
  await assertFails(updateDoc(doc(dbA, 'users', 'uid_a', 'socialAccounts', 'sa_telegram_1'), { platform: 'x', updatedAt: serverTimestamp() }));
  await assertFails(updateDoc(doc(dbA, 'users', 'uid_a', 'socialAccounts', 'sa_telegram_1'), { createdAt: serverTimestamp(), updatedAt: serverTimestamp() }));
  await assertFails(updateDoc(doc(dbA, 'users', 'uid_a', 'socialAccounts', 'sa_telegram_1'), { updatedAt: 99999 }));
});

test('36. socialAccounts Restricts Verified Status & GitHub Avatar Host Allowlist', async () => {
  await seedUser('uid_a', 'social_a', 'Social A');
  const dbA = testEnv.authenticatedContext('uid_a').firestore();

  // Valid verified GitHub account with avatars.githubusercontent.com
  await assertSucceeds(
    createSocialAtomicForTest(dbA, 'uid_a', 'sa_github_octo', {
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
      isLegacySynced: false,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp()
    })
  );

  // Non-GitHub platform spoofing verified status or GitHub metadata denied
  await assertFails(
    createSocialAtomicForTest(dbA, 'uid_a', 'sa_instagram_spoof', {
      id: 'sa_instagram_spoof',
      platform: 'instagram',
      username: 'spoof',
      profileUrl: 'https://www.instagram.com/spoof/',
      discoveryStatus: 'verified',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp()
    })
  );
  await assertFails(
    createSocialAtomicForTest(dbA, 'uid_a', 'sa_instagram_meta', {
      id: 'sa_instagram_meta',
      platform: 'instagram',
      username: 'spoof',
      profileUrl: 'https://www.instagram.com/spoof/',
      discoveryStatus: 'unavailable',
      displayName: 'Fake',
      avatarUrl: 'https://avatars.githubusercontent.com/u/1',
      followersCount: 100,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp()
    })
  );

  // GitHub with disallowed avatar hosts or port/scheme denied on both create and update
  for (const badAvatar of [
    'https://evil.example.com/avatar.png',
    'https://avatars.githubusercontent.com.evil.com/u/1',
    'https://avatars.githubusercontent.com:8443/u/1',
    'http://avatars.githubusercontent.com/u/1',
    'javascript:alert(1)'
  ]) {
    await assertFails(
      updateDoc(doc(dbA, 'users', 'uid_a', 'socialAccounts', 'sa_github_octo'), {
        avatarUrl: badAvatar,
        updatedAt: serverTimestamp()
      })
    );
  }

  // Non-verified GitHub entry cannot carry followersCount or avatarUrl
  await assertFails(
    createSocialAtomicForTest(dbA, 'uid_a', 'sa_github_unver', {
      id: 'sa_github_unver',
      platform: 'github',
      username: 'someone',
      profileUrl: 'https://github.com/someone',
      discoveryStatus: 'unavailable',
      followersCount: 5,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp()
    })
  );
});

test('37. socialAccounts Enforces Explicit WhatsApp Phone-Number Consent on Create & Update', async () => {
  await seedUser('uid_a', 'social_a', 'Social A');
  const dbA = testEnv.authenticatedContext('uid_a').firestore();

  // Channel link (no phone number) allowed without consent
  await assertSucceeds(
    createSocialAtomicForTest(dbA, 'uid_a', 'sa_whatsapp_chan', {
      id: 'sa_whatsapp_chan',
      platform: 'whatsapp',
      username: 'channel/0029VaAbCdEfGh',
      profileUrl: 'https://whatsapp.com/channel/0029VaAbCdEfGh',
      discoveryStatus: 'unavailable',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp()
    })
  );

  // Phone-number WhatsApp URLs WITHOUT whatsappPhoneConsent: true MUST FAIL
  for (const [idx, waPhoneUrl] of [
    'https://wa.me/919876543210',
    'https://wa.me/+919876543210',
    'https://wa.me/%2B919876543210',
    'HTTPS://WA.ME/919876543210',
    'https://api.whatsapp.com/send?phone=919876543210',
    'https://web.whatsapp.com/send?phone=919876543210'
  ].entries()) {
    await assertFails(
      createSocialAtomicForTest(dbA, 'uid_a', `sa_wa_noconsent_${idx}`, {
        id: `sa_wa_noconsent_${idx}`,
        platform: 'whatsapp',
        username: 'wa-3210',
        profileUrl: waPhoneUrl,
        discoveryStatus: 'unavailable',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp()
      })
    );
    await assertFails(
      createSocialAtomicForTest(dbA, 'uid_a', `sa_wa_false_${idx}`, {
        id: `sa_wa_false_${idx}`,
        platform: 'whatsapp',
        username: 'wa-3210',
        profileUrl: waPhoneUrl,
        discoveryStatus: 'unavailable',
        whatsappPhoneConsent: false,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp()
      })
    );
  }

  // whatsappPhoneConsent rejected on non-WhatsApp platforms
  await assertFails(
    createSocialAtomicForTest(dbA, 'uid_a', 'sa_x_consent', {
      id: 'sa_x_consent',
      platform: 'x',
      username: 'sainiwalaa',
      profileUrl: 'https://x.com/sainiwalaa',
      discoveryStatus: 'unavailable',
      whatsappPhoneConsent: true,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp()
    })
  );

  // Consented phone-number WhatsApp URL succeeds & revoking consent while keeping phone URL fails
  await assertSucceeds(
    createSocialAtomicForTest(dbA, 'uid_a', 'sa_wa_ok', {
      id: 'sa_wa_ok',
      platform: 'whatsapp',
      username: 'wa-3210',
      profileUrl: 'https://wa.me/919876543210',
      discoveryStatus: 'unavailable',
      whatsappPhoneConsent: true,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp()
    })
  );
  await assertFails(
    updateDoc(doc(dbA, 'users', 'uid_a', 'socialAccounts', 'sa_wa_ok'), {
      whatsappPhoneConsent: false,
      updatedAt: serverTimestamp()
    })
  );
});

test('38. socialQuota Enforces Hard 20-Account Ceiling & Allows Updates at Count 20', async () => {
  await seedUser('uid_a', 'social_cap', 'Social Cap');
  const dbA = testEnv.authenticatedContext('uid_a').firestore();

  const makeEntry = (idx) => ({
    id: `sa_website_${idx}`,
    platform: 'website',
    username: `site${idx}.example.com`,
    profileUrl: `https://site${idx}.example.com/`,
    discoveryStatus: 'unavailable',
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp()
  });

  // Accounts 1..20 succeed with atomic quota updates
  for (let i = 1; i <= 20; i++) {
    await assertSucceeds(createSocialAtomicForTest(dbA, 'uid_a', `sa_website_${i}`, makeEntry(i)));
  }
  const quota20 = await assertSucceeds(getDoc(doc(dbA, 'users', 'uid_a', 'meta', 'socialQuota')));
  assert.equal(quota20.data()?.count, 20);

  // Account 21 MUST be rejected by Rules (both via helper and direct batch)
  await assertFails(createSocialAtomicForTest(dbA, 'uid_a', 'sa_website_21', makeEntry(21)));
  const overBatch = writeBatch(dbA);
  overBatch.set(doc(dbA, 'users', 'uid_a', 'socialAccounts', 'sa_website_21'), makeEntry(21));
  overBatch.update(doc(dbA, 'users', 'uid_a', 'meta', 'socialQuota'), {
    count: 21,
    lastOp: 'create',
    lastAccountId: 'sa_website_21',
    updatedAt: serverTimestamp()
  });
  await assertFails(overBatch.commit());

  // Updating an existing account at count == 20 succeeds without touching quota
  await assertSucceeds(
    updateDoc(doc(dbA, 'users', 'uid_a', 'socialAccounts', 'sa_website_1'), {
      username: 'site1-updated.example.com',
      profileUrl: 'https://site1-updated.example.com/',
      updatedAt: serverTimestamp()
    })
  );
  const quotaStill20 = await assertSucceeds(getDoc(doc(dbA, 'users', 'uid_a', 'meta', 'socialQuota')));
  assert.equal(quotaStill20.data()?.count, 20);
});

test('39. socialQuota Rejects Multi-Account WriteBatch Bypass & Incorrect lastAccountId', async () => {
  await seedUser('uid_a', 'social_batch', 'Social Batch');
  const dbA = testEnv.authenticatedContext('uid_a').firestore();

  const makeEntry = (id) => {
    const host = id.replace(/_/g, '-');
    return {
      id,
      platform: 'website',
      username: `${host}.example.com`,
      profileUrl: `https://${host}.example.com/`,
      discoveryStatus: 'unavailable',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp()
    };
  };

  // Multi-account WriteBatch on initial create (2 docs, count: 1) MUST FAIL
  const initBulk1 = writeBatch(dbA);
  initBulk1.set(doc(dbA, 'users', 'uid_a', 'socialAccounts', 'sa_bulk_a'), makeEntry('sa_bulk_a'));
  initBulk1.set(doc(dbA, 'users', 'uid_a', 'socialAccounts', 'sa_bulk_b'), makeEntry('sa_bulk_b'));
  initBulk1.set(doc(dbA, 'users', 'uid_a', 'meta', 'socialQuota'), {
    count: 1,
    lastOp: 'create',
    lastAccountId: 'sa_bulk_a',
    updatedAt: serverTimestamp()
  });
  await assertFails(initBulk1.commit());

  // Multi-account WriteBatch on initial create (2 docs, count: 2) MUST FAIL
  const initBulk2 = writeBatch(dbA);
  initBulk2.set(doc(dbA, 'users', 'uid_a', 'socialAccounts', 'sa_bulk_a'), makeEntry('sa_bulk_a'));
  initBulk2.set(doc(dbA, 'users', 'uid_a', 'socialAccounts', 'sa_bulk_b'), makeEntry('sa_bulk_b'));
  initBulk2.set(doc(dbA, 'users', 'uid_a', 'meta', 'socialQuota'), {
    count: 2,
    lastOp: 'create',
    lastAccountId: 'sa_bulk_a',
    updatedAt: serverTimestamp()
  });
  await assertFails(initBulk2.commit());

  // Valid first create
  await assertSucceeds(createSocialAtomicForTest(dbA, 'uid_a', 'sa_one', makeEntry('sa_one')));

  // Multi-account WriteBatch on update (2 docs, count + 1) MUST FAIL
  const updBulk = writeBatch(dbA);
  updBulk.set(doc(dbA, 'users', 'uid_a', 'socialAccounts', 'sa_two'), makeEntry('sa_two'));
  updBulk.set(doc(dbA, 'users', 'uid_a', 'socialAccounts', 'sa_three'), makeEntry('sa_three'));
  updBulk.update(doc(dbA, 'users', 'uid_a', 'meta', 'socialQuota'), {
    count: 2,
    lastOp: 'create',
    lastAccountId: 'sa_two',
    updatedAt: serverTimestamp()
  });
  await assertFails(updBulk.commit());

  // Wrong lastAccountId on create MUST FAIL
  const wrongCreateId = writeBatch(dbA);
  wrongCreateId.set(doc(dbA, 'users', 'uid_a', 'socialAccounts', 'sa_real'), makeEntry('sa_real'));
  wrongCreateId.update(doc(dbA, 'users', 'uid_a', 'meta', 'socialQuota'), {
    count: 2,
    lastOp: 'create',
    lastAccountId: 'sa_wrong',
    updatedAt: serverTimestamp()
  });
  await assertFails(wrongCreateId.commit());

  // Wrong lastAccountId on delete MUST FAIL
  const wrongDeleteId = writeBatch(dbA);
  wrongDeleteId.delete(doc(dbA, 'users', 'uid_a', 'socialAccounts', 'sa_one'));
  wrongDeleteId.update(doc(dbA, 'users', 'uid_a', 'meta', 'socialQuota'), {
    count: 0,
    lastOp: 'delete',
    lastAccountId: 'sa_other',
    updatedAt: serverTimestamp()
  });
  await assertFails(wrongDeleteId.commit());

  // Counter must still be intact at 1
  const quotaAfterFails = await assertSucceeds(getDoc(doc(dbA, 'users', 'uid_a', 'meta', 'socialQuota')));
  assert.equal(quotaAfterFails.data()?.count, 1);
  assert.equal(quotaAfterFails.data()?.lastAccountId, 'sa_one');
});

test('40. socialQuota Rejects Standalone Tampering, Non-Int Counts, Deletes & Corrupt Existing Counters', async () => {
  await seedUser('uid_a', 'social_tamper', 'Social Tamper');
  const dbA = testEnv.authenticatedContext('uid_a').firestore();

  // Standalone create without matching account MUST FAIL (including float count)
  await assertFails(
    setDoc(doc(dbA, 'users', 'uid_a', 'meta', 'socialQuota'), {
      count: 1,
      lastOp: 'create',
      lastAccountId: 'sa_ghost',
      updatedAt: serverTimestamp()
    })
  );
  await assertFails(
    setDoc(doc(dbA, 'users', 'uid_a', 'meta', 'socialQuota'), {
      count: 1.5,
      lastOp: 'create',
      lastAccountId: 'sa_ghost',
      updatedAt: serverTimestamp()
    })
  );

  // Valid first account + quota
  await assertSucceeds(
    createSocialAtomicForTest(dbA, 'uid_a', 'sa_real_1', {
      id: 'sa_real_1',
      platform: 'telegram',
      username: 'real_tg',
      profileUrl: 'https://t.me/real_tg',
      discoveryStatus: 'unavailable',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp()
    })
  );

  // Standalone update & delete of socialQuota MUST FAIL
  await assertFails(
    updateDoc(doc(dbA, 'users', 'uid_a', 'meta', 'socialQuota'), {
      count: 0,
      lastOp: 'delete',
      lastAccountId: 'sa_real_1',
      updatedAt: serverTimestamp()
    })
  );
  await assertFails(deleteDoc(doc(dbA, 'users', 'uid_a', 'meta', 'socialQuota')));

  // Corrupt existing counter (non-int or > 20) must reject both create and delete
  await testEnv.withSecurityRulesDisabled(async (ctx) => {
    await setDoc(doc(ctx.firestore(), 'users', 'uid_a', 'meta', 'socialQuota'), {
      count: 25,
      lastOp: 'create',
      lastAccountId: 'sa_real_1',
      updatedAt: new Date()
    });
  });
  await assertFails(
    createSocialAtomicForTest(dbA, 'uid_a', 'sa_real_2', {
      id: 'sa_real_2',
      platform: 'x',
      username: 'real_x',
      profileUrl: 'https://x.com/real_x',
      discoveryStatus: 'unavailable',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp()
    })
  );
  await assertFails(deleteSocialAtomicForTest(dbA, 'uid_a', 'sa_real_1'));

  await testEnv.withSecurityRulesDisabled(async (ctx) => {
    await setDoc(doc(ctx.firestore(), 'users', 'uid_a', 'meta', 'socialQuota'), {
      count: '1',
      lastOp: 'create',
      lastAccountId: 'sa_real_1',
      updatedAt: new Date()
    });
  });
  await assertFails(deleteSocialAtomicForTest(dbA, 'uid_a', 'sa_real_1'));
});





