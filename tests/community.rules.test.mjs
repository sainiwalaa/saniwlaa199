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
  serverTimestamp,
  setDoc,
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

test('3. Post Create: Pending + serverTimestamp allowed; direct Approved, future timestamp & bad tags denied', async () => {
  await seedUser('user_a', 'rahul_s', 'Rahul S');
  const db = testEnv.authenticatedContext('user_a').firestore();

  const validPending = {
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
    tags: ['ssc', 'sarkari'],
    likesCount: 0,
    status: 'pending',
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp()
  };

  await assertSucceeds(setDoc(doc(db, 'communityPosts', 'post_new_1'), validPending));
  await assertFails(setDoc(doc(db, 'communityPosts', 'post_bypass'), { ...validPending, status: 'approved' }));
  await assertFails(setDoc(doc(db, 'communityPosts', 'post_future_ts'), { ...validPending, createdAt: 9999999999999 }));
  await assertFails(setDoc(doc(db, 'communityPosts', 'post_bad_likes'), { ...validPending, likesCount: 50 }));
  await assertFails(setDoc(doc(db, 'communityPosts', 'post_bad_tags'), { ...validPending, tags: [12345] }));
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

test('6. Unauthorized Edit/Delete Denied, Self-Approval Denied, & Post-Approval Tampering Forces Re-Pending', async () => {
  await seedUser('user_a', 'author_a', 'Author A');
  await seedUser('user_b', 'other_b', 'Other B');
  await seedPost('post_pending_edit', 'user_a', 'author_a', 'pending');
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

  // Author cannot self-approve or inject arbitrary extra field
  await assertFails(updateDoc(doc(authorDb, 'communityPosts', 'post_pending_edit'), { status: 'approved', updatedAt: serverTimestamp() }));
  await assertFails(updateDoc(doc(authorDb, 'communityPosts', 'post_pending_edit'), { injectedField: true, updatedAt: serverTimestamp() }));

  // Author can edit pending post with serverTimestamp()
  await assertSucceeds(updateDoc(doc(authorDb, 'communityPosts', 'post_pending_edit'), {
    authorDisplayName: 'Author A',
    authorAvatarUrl: 'https://example.com/avatar.png',
    title: 'Updated Helpful Deal Title',
    updatedAt: serverTimestamp()
  }));

  // CRITICAL: Author editing an APPROVED post WITHOUT resetting status to pending MUST FAIL!
  await assertFails(updateDoc(doc(authorDb, 'communityPosts', 'post_approved_edit'), {
    authorDisplayName: 'Author A',
    authorAvatarUrl: 'https://example.com/avatar.png',
    title: 'Sneaky Phishing Update',
    updatedAt: serverTimestamp()
  }));

  // Author editing an APPROVED post while explicitly resetting status to 'pending' and clearing moderation fields SUCCEEDS
  await assertSucceeds(updateDoc(doc(authorDb, 'communityPosts', 'post_approved_edit'), {
    authorDisplayName: 'Author A',
    authorAvatarUrl: 'https://example.com/avatar.png',
    title: 'Edited Legitimate Deal Title',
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
  await assertFails(
    setDoc(doc(dbA, 'communityPosts', 'post_data_uri'), {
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
      status: 'pending',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp()
    })
  );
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

  // Spoofed authorDisplayName or authorAvatarUrl on post create DENIED
  await assertFails(
    setDoc(doc(dbA, 'communityPosts', 'post_spoof_name'), {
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
      status: 'pending',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp()
    })
  );

  // Valid pending post SUCCEEDS
  await assertSucceeds(
    setDoc(doc(dbA, 'communityPosts', 'post_rename_compat'), {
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
      status: 'pending',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp()
    })
  );

  // Author updates their profile displayName & avatarUrl
  await assertSucceeds(
    updateDoc(doc(dbA, 'users', 'uid_a'), {
      displayName: 'Member A Renamed',
      avatarUrl: 'https://example.com/new-avatar.png',
      updatedAt: serverTimestamp()
    })
  );

  // Admin can STILL approve the older pending post without hitting author profile mismatch
  await assertSucceeds(
    updateDoc(doc(adminDb, 'communityPosts', 'post_rename_compat'), {
      status: 'approved',
      moderatedBy: 'admin_1',
      moderatedAt: serverTimestamp(),
      moderationNote: 'Verified after rename',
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

  // Atomic batch where author unapproves post while adding a comment MUST FAIL (existsAfter/getAfter)
  const raceBatch = writeBatch(dbA);
  raceBatch.update(doc(dbA, 'communityPosts', 'post_app'), {
    authorDisplayName: 'Member A',
    authorAvatarUrl: 'https://example.com/avatar.png',
    status: 'pending',
    moderatedBy: deleteField(),
    moderatedAt: deleteField(),
    moderationNote: deleteField(),
    updatedAt: serverTimestamp()
  });
  raceBatch.set(doc(dbA, 'comments', 'c_race'), {
    postId: 'post_app',
    parentId: null,
    authorUid: 'uid_a',
    authorUsername: 'member_a',
    authorDisplayName: 'Member A',
    authorAvatarUrl: 'https://example.com/avatar.png',
    body: 'Sneaky comment during unapprove',
    textColor: 'default',
    externalLink: '',
    rating: null,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp()
  });
  await assertFails(raceBatch.commit());

  // Author self-like (+1) & full 5-tag author edit on approved post MUST NOT hit rule evaluation limits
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
      body: 'Verifying author update with all optional fields and 5 tags passes cleanly.',
      category: 'shopping-deals',
      rating: 5,
      textColor: 'emerald',
      externalLink: 'https://example.com/verified-offer',
      externalLinkLabel: 'Check Offer',
      tags: ['deals', 'verified', 'tech', 'india', 'save'],
      status: 'pending',
      moderatedBy: deleteField(),
      moderatedAt: deleteField(),
      moderationNote: deleteField(),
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

