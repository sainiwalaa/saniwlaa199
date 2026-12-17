import React, { useEffect, useMemo, useRef, useState } from 'react';
import { User } from 'firebase/auth';
import { QueryDocumentSnapshot } from 'firebase/firestore';
import {
  AlertTriangle,
  ArrowLeft,
  Award,
  Flag,
  LogIn,
  LogOut,
  MessageSquarePlus,
  Search,
  ShieldCheck,
  UserCircle2,
  Users,
  X
} from 'lucide-react';
import '../../styles/community.css';
import {
  CommunityCategoryId,
  CommunityPost,
  CommunityPostStats,
  CommunityReport,
  CommunitySubRoute,
  CommunityUserProfile
} from '../../types/community';
import {
  getMissingFirebaseEnvKeys,
  isFirebaseConfigured,
  isFirebaseEmulatorMode
} from '../../services/firebaseClient';
import {
  checkIsCommunityAdmin,
  deleteCommunityPost,
  fetchApprovedPostsPage,
  fetchCommunityMembers,
  fetchFollowing,
  fetchFollowingPosts,
  fetchMyPosts,
  fetchOpenReportsForAdmin,
  fetchPendingPostsForAdmin,
  fetchPostStatsBatch,
  fetchUserProfileByUid,
  moderateCommunityPost,
  resolveReportByAdmin,
  signInWithGoogleCommunity,
  signOutCommunity,
  submitCommunityReport,
  subscribeCommunityAuth,
  toggleFollowUser,
  togglePostLike
} from '../../services/communityService';
import {
  updateCommunityHubSeo,
  updateCommunityPostSeo,
  updateCommunityProfileSeo
} from '../../services/communitySeoService';
import { COMMUNITY_CATEGORIES } from '../../utils/communitySafeUtils';
import { getResourcesPath, getSarkariKaamPath } from '../../utils/urlUtils';
import { CommunityAvatar } from './CommunityAvatar';
import { CommunityPostCard } from './CommunityPostCard';
import { CommunityPostModal } from './CommunityPostModal';
import { CommunityProfileModal } from './CommunityProfileModal';
import { CommunityPostDetailView } from './CommunityPostDetailView';
import { CommunityProfileView } from './CommunityProfileView';
import { CommunityAdminPanel } from './CommunityAdminPanel';

interface CommunityWorkspaceProps {
  subRoute: CommunitySubRoute;
  onGoHomeDeals: () => void;
  onOpenResources: () => void;
  onOpenSarkariKaam: () => void;
  onNavigateCommunityHub: () => void;
  onNavigateProfile: (username: string) => void;
  onNavigatePost: (postId: string) => void;
}

interface FeedCacheEntry {
  posts: CommunityPost[];
  lastDoc: QueryDocumentSnapshot | null;
  hasMore: boolean;
  ts: number;
}

const FEED_CACHE_TTL_MS = 60_000;

export const CommunityWorkspace: React.FC<CommunityWorkspaceProps> = ({
  subRoute,
  onGoHomeDeals,
  onOpenResources,
  onOpenSarkariKaam,
  onNavigateCommunityHub,
  onNavigateProfile,
  onNavigatePost
}) => {
  const [firebaseReady] = useState<boolean>(() =>
    typeof window !== 'undefined' ? isFirebaseConfigured() : false
  );
  const missingEnvKeys = useMemo(() => getMissingFirebaseEnvKeys(), []);
  const emulatorActive = useMemo(() => isFirebaseEmulatorMode(), []);

  const [authUser, setAuthUser] = useState<User | null>(null);
  const [authResolved, setAuthResolved] = useState(false);
  const [myProfile, setMyProfile] = useState<CommunityUserProfile | null>(null);
  const [isAdmin, setIsAdmin] = useState(false);

  const [activeTab, setActiveTab] = useState<
    | 'all'
    | 'following'
    | CommunityCategoryId
    | 'members'
    | 'contributors'
    | 'my-posts'
    | 'admin'
  >('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [posts, setPosts] = useState<CommunityPost[]>([]);
  const [postStatsMap, setPostStatsMap] = useState<Record<string, CommunityPostStats>>({});
  const [lastPostDoc, setLastPostDoc] = useState<QueryDocumentSnapshot | null>(null);
  const [hasMorePosts, setHasMorePosts] = useState(false);
  const [loadingPosts, setLoadingPosts] = useState(false);

  const [members, setMembers] = useState<CommunityUserProfile[]>([]);
  const [contributorPosts, setContributorPosts] = useState<CommunityPost[]>([]);
  const [followingUids, setFollowingUids] = useState<Set<string>>(new Set());
  const [myPosts, setMyPosts] = useState<CommunityPost[]>([]);
  const [pendingPosts, setPendingPosts] = useState<CommunityPost[]>([]);
  const [openReports, setOpenReports] = useState<CommunityReport[]>([]);

  const [showPostModal, setShowPostModal] = useState(false);
  const [editingPost, setEditingPost] = useState<CommunityPost | null>(null);
  const [showProfileModal, setShowProfileModal] = useState(false);

  const [reportTarget, setReportTarget] = useState<{
    targetType: 'post' | 'comment';
    targetId: string;
  } | null>(null);
  const [reportReason, setReportReason] = useState('');
  const [reportBusy, setReportBusy] = useState(false);
  const [reportError, setReportError] = useState<string | null>(null);

  const [bannerMessage, setBannerMessage] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const feedCacheRef = useRef<Map<string, FeedCacheEntry>>(new Map());
  const contributorCacheRef = useRef<{ posts: CommunityPost[]; ts: number } | null>(null);
  const isMountedRef = useRef(true);
  const feedRequestIdRef = useRef(0);
  const auxRequestIdRef = useRef(0);
  const authSeqRef = useRef(0);
  const prevAuthUidRef = useRef<string | null | undefined>(undefined);

  useEffect(() => {
    isMountedRef.current = true;
    return () => {
      isMountedRef.current = false;
      feedRequestIdRef.current += 1;
      auxRequestIdRef.current += 1;
      authSeqRef.current += 1;
    };
  }, []);

  useEffect(() => {
    if (subRoute.kind === 'hub') {
      updateCommunityHubSeo();
    }
  }, [subRoute]);

  useEffect(() => {
    if (!firebaseReady) {
      setAuthResolved(true);
      return;
    }
    return subscribeCommunityAuth(async (user) => {
      const seq = ++authSeqRef.current;
      if (!isMountedRef.current) return;

      const nextUid = user?.uid || null;
      if (prevAuthUidRef.current !== undefined && prevAuthUidRef.current !== nextUid) {
        feedCacheRef.current.clear();
        contributorCacheRef.current = null;
        setPostStatsMap({});
        if (!user) {
          setMyPosts([]);
          setPendingPosts([]);
          setOpenReports([]);
          setActiveTab(prev => (prev === 'my-posts' || prev === 'admin' ? 'all' : prev));
        }
      }
      prevAuthUidRef.current = nextUid;
      setAuthUser(user);

      if (!user) {
        setMyProfile(null);
        setIsAdmin(false);
        setFollowingUids(new Set());
        setAuthResolved(true);
        return;
      }
      try {
        const [prof, adminFlag, myFollowingRes] = await Promise.all([
          fetchUserProfileByUid(user.uid),
          checkIsCommunityAdmin(user.uid),
          fetchFollowing(user.uid, 60)
        ]);
        if (!isMountedRef.current || seq !== authSeqRef.current) return;
        setMyProfile(prof);
        setIsAdmin(adminFlag);
        setFollowingUids(new Set(myFollowingRes.items.map(f => f.targetUid)));
        if (!prof) {
          setShowProfileModal(true);
        }
      } catch (err) {
        if (!isMountedRef.current || seq !== authSeqRef.current) return;
        setErrorMessage(err instanceof Error ? err.message : 'अकाउंट डेटा लोड नहीं हो सका।');
      } finally {
        if (isMountedRef.current && seq === authSeqRef.current) {
          setAuthResolved(true);
        }
      }
    });
  }, [firebaseReady]);

  const loadFeed = async (reset = true, forceRefresh = false) => {
    if (!firebaseReady || !isMountedRef.current) return;

    const reqId = ++feedRequestIdRef.current;
    const uidKey = authUser?.uid || 'anon';
    const cacheKey =
      activeTab === 'following'
        ? `following:${uidKey}:${Array.from(followingUids).sort().join(',')}`
        : `tab:${activeTab}:${uidKey}`;

    if (reset && !forceRefresh) {
      const cached = feedCacheRef.current.get(cacheKey);
      if (cached && Date.now() - cached.ts < FEED_CACHE_TTL_MS) {
        if (!isMountedRef.current || reqId !== feedRequestIdRef.current) return;
        setPosts(cached.posts);
        setLastPostDoc(cached.lastDoc);
        setHasMorePosts(cached.hasMore);
        setLoadingPosts(false);
        setErrorMessage(null);
        const missingStats = cached.posts.filter(p => postStatsMap[p.id] === undefined);
        if (missingStats.length > 0) {
          try {
            const statsBatch = await fetchPostStatsBatch(cached.posts, authUser?.uid || null);
            if (!isMountedRef.current || reqId !== feedRequestIdRef.current) return;
            setPostStatsMap(prev => ({ ...prev, ...statsBatch }));
          } catch {
            // Keep UI responsive on background stats refresh
          }
        }
        return;
      }
    }

    setLoadingPosts(true);
    setErrorMessage(null);
    try {
      if (activeTab === 'following') {
        const uidList = Array.from(followingUids);
        const followedPosts =
          authUser && uidList.length > 0 ? await fetchFollowingPosts(uidList, 15) : [];
        if (!isMountedRef.current || reqId !== feedRequestIdRef.current) return;
        setPosts(followedPosts);
        setLastPostDoc(null);
        setHasMorePosts(false);
        feedCacheRef.current.set(cacheKey, {
          posts: followedPosts,
          lastDoc: null,
          hasMore: false,
          ts: Date.now()
        });
        const statsBatch = await fetchPostStatsBatch(followedPosts, authUser?.uid || null);
        if (!isMountedRef.current || reqId !== feedRequestIdRef.current) return;
        setPostStatsMap(prev => ({ ...prev, ...statsBatch }));
        return;
      }

      const catFilter: CommunityCategoryId | undefined =
        activeTab === 'sarkari-naukri' ||
        activeTab === 'shopping-deals' ||
        activeTab === 'gyan-tech' ||
        activeTab === 'questions-answers'
          ? activeTab
          : undefined;

      const res = await fetchApprovedPostsPage({
        category: catFilter,
        limitCount: 15,
        cursor: reset ? null : lastPostDoc
      });
      if (!isMountedRef.current || reqId !== feedRequestIdRef.current) return;

      const nextPosts = reset ? res.posts : [...posts, ...res.posts];
      setPosts(nextPosts);
      setLastPostDoc(res.lastDoc);
      setHasMorePosts(res.hasMore);

      feedCacheRef.current.set(cacheKey, {
        posts: nextPosts,
        lastDoc: res.lastDoc,
        hasMore: res.hasMore,
        ts: Date.now()
      });

      const statsBatch = await fetchPostStatsBatch(res.posts, authUser?.uid || null);
      if (!isMountedRef.current || reqId !== feedRequestIdRef.current) return;
      setPostStatsMap(prev => ({ ...prev, ...statsBatch }));
    } catch (err) {
      if (!isMountedRef.current || reqId !== feedRequestIdRef.current) return;
      setErrorMessage(err instanceof Error ? err.message : 'Community feed लोड करने में त्रुटि हुई।');
    } finally {
      if (isMountedRef.current && reqId === feedRequestIdRef.current) {
        setLoadingPosts(false);
      }
    }
  };

  useEffect(() => {
    feedRequestIdRef.current += 1;
    const auxReqId = ++auxRequestIdRef.current;
    let cancelled = false;

    if (!firebaseReady || subRoute.kind !== 'hub') {
      return () => {
        cancelled = true;
        feedRequestIdRef.current += 1;
        auxRequestIdRef.current += 1;
      };
    }

    const isStaleAux = () => cancelled || !isMountedRef.current || auxReqId !== auxRequestIdRef.current;

    if (activeTab === 'members') {
      setErrorMessage(null);
      fetchCommunityMembers(36)
        .then(list => {
          if (!isStaleAux()) setMembers(list);
        })
        .catch(err => {
          if (!isStaleAux()) {
            setErrorMessage(err instanceof Error ? err.message : 'सदस्य सूची लोड नहीं हो सकी।');
          }
        });
    } else if (activeTab === 'contributors') {
      setErrorMessage(null);
      const cached = contributorCacheRef.current;
      if (cached && Date.now() - cached.ts < FEED_CACHE_TTL_MS) {
        setContributorPosts(cached.posts);
      } else {
        fetchApprovedPostsPage({ limitCount: 50 })
          .then(res => {
            if (isStaleAux()) return;
            contributorCacheRef.current = { posts: res.posts, ts: Date.now() };
            setContributorPosts(res.posts);
          })
          .catch(err => {
            if (!isStaleAux()) {
              setErrorMessage(
                err instanceof Error ? err.message : 'Contributors डेटा लोड नहीं हो सका।'
              );
            }
          });
      }
    } else if (activeTab === 'my-posts' && authUser) {
      setErrorMessage(null);
      fetchMyPosts(authUser.uid, 25)
        .then(async (mine) => {
          if (isStaleAux()) return;
          setMyPosts(mine);
          const approvedMine = mine.filter(p => p.status === 'approved');
          if (approvedMine.length > 0) {
            const statsBatch = await fetchPostStatsBatch(approvedMine, authUser.uid);
            if (!isStaleAux()) {
              setPostStatsMap(prev => ({ ...prev, ...statsBatch }));
            }
          }
        })
        .catch(err => {
          if (!isStaleAux()) {
            setErrorMessage(err instanceof Error ? err.message : 'आपकी पोस्ट लोड नहीं हो सकीं।');
          }
        });
    } else if (activeTab === 'admin' && isAdmin) {
      setErrorMessage(null);
      Promise.all([fetchPendingPostsForAdmin(30), fetchOpenReportsForAdmin(30)])
        .then(([pList, rList]) => {
          if (isStaleAux()) return;
          setPendingPosts(pList);
          setOpenReports(rList);
        })
        .catch(err => {
          if (!isStaleAux()) {
            setErrorMessage(
              err instanceof Error ? err.message : 'Moderation queue लोड करने में त्रुटि हुई।'
            );
          }
        });
    } else if (
      activeTab === 'all' ||
      activeTab === 'following' ||
      activeTab === 'sarkari-naukri' ||
      activeTab === 'shopping-deals' ||
      activeTab === 'gyan-tech' ||
      activeTab === 'questions-answers'
    ) {
      if (!(activeTab === 'following' && !authResolved)) {
        loadFeed(true);
      }
    }

    return () => {
      cancelled = true;
      feedRequestIdRef.current += 1;
      auxRequestIdRef.current += 1;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [firebaseReady, subRoute.kind, activeTab, authUser?.uid, authResolved, isAdmin, followingUids.size]);

  const handleLogin = async () => {
    setErrorMessage(null);
    if (!firebaseReady) {
      setErrorMessage('Firebase Web App कॉन्फ़िगरेशन (.env / VITE_FIREBASE_*) सेट नहीं है।');
      return;
    }
    try {
      await signInWithGoogleCommunity();
    } catch (err) {
      setErrorMessage(err instanceof Error ? err.message : 'Google Sign-In असफल रहा।');
    }
  };

  const handleRequireAuthOrProfile = () => {
    if (!authUser) {
      handleLogin();
      return;
    }
    if (!myProfile) {
      setShowProfileModal(true);
    }
  };

  const handleOpenComposer = () => {
    if (!authUser) {
      handleLogin();
      return;
    }
    if (!myProfile) {
      setShowProfileModal(true);
      return;
    }
    setEditingPost(null);
    setShowPostModal(true);
  };

  const handleOpenEditPost = (postToEdit: CommunityPost) => {
    if (!authUser || !myProfile || authUser.uid !== postToEdit.authorUid) {
      return;
    }
    setEditingPost(postToEdit);
    setShowPostModal(true);
  };

  const handleToggleLike = async (postId: string) => {
    if (!authUser) {
      handleLogin();
      return;
    }
    try {
      const liked = await togglePostLike(postId, authUser.uid);
      setPostStatsMap(prev => {
        const cur = prev[postId] || { likesCount: 0, commentsCount: 0, isLikedByMe: false };
        return {
          ...prev,
          [postId]: {
            ...cur,
            isLikedByMe: liked,
            likesCount: Math.max(0, cur.likesCount + (liked ? 1 : -1))
          }
        };
      });
      setPosts(prev =>
        prev.map(p =>
          p.id === postId
            ? { ...p, likesCount: Math.max(0, (p.likesCount || 0) + (liked ? 1 : -1)) }
            : p
        )
      );
    } catch (err) {
      setErrorMessage(err instanceof Error ? err.message : 'Like अपडेट नहीं हो सका।');
    }
  };

  const handleToggleFollowAuthor = async (authorUid: string) => {
    if (!authUser) {
      setBannerMessage('सदस्यों को Follow करने के लिए Google Sign-In आवश्यक है।');
      handleLogin();
      return;
    }
    if (!myProfile) {
      setShowProfileModal(true);
      return;
    }
    const target =
      members.find(m => m.uid === authorUid) ||
      posts.find(p => p.authorUid === authorUid);
    if (!target) return;

    const targetProfile: CommunityUserProfile =
      'username' in target
        ? target
        : {
            uid: target.authorUid,
            username: target.authorUsername,
            displayName: target.authorDisplayName,
            bio: '',
            city: '',
            avatarUrl: target.authorAvatarUrl,
            socialLinks: { instagram: '', facebook: '', youtube: '', website: '' },
            createdAt: 0,
            updatedAt: 0
          };

    try {
      const nowFollowing = await toggleFollowUser(myProfile, targetProfile);
      setFollowingUids(prev => {
        const next = new Set(prev);
        if (nowFollowing) next.add(authorUid);
        else next.delete(authorUid);
        return next;
      });
      feedCacheRef.current.clear();
    } catch (err) {
      setErrorMessage(err instanceof Error ? err.message : 'Follow अपडेट नहीं हो सका।');
    }
  };

  const handleOpenReportModal = (targetType: 'post' | 'comment', targetId: string) => {
    if (!authUser) {
      handleLogin();
      return;
    }
    setReportTarget({ targetType, targetId });
    setReportReason('');
    setReportError(null);
  };

  const handleSubmitReport = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!authUser || !reportTarget) return;
    setReportBusy(true);
    setReportError(null);
    setErrorMessage(null);
    try {
      await submitCommunityReport({
        targetType: reportTarget.targetType,
        targetId: reportTarget.targetId,
        reporterUid: authUser.uid,
        reason: reportReason
      });
      setReportTarget(null);
      setReportReason('');
      setReportError(null);
      setBannerMessage('आपकी रिपोर्ट Moderation टीम को भेज दी गई है। धन्यवाद!');
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'रिपोर्ट सबमिट नहीं हो सकी।';
      setReportError(msg);
      setErrorMessage(msg);
    } finally {
      setReportBusy(false);
    }
  };

  const handleApprovePost = async (postId: string) => {
    if (!authUser) return;
    setErrorMessage(null);
    try {
      await moderateCommunityPost(postId, authUser.uid, 'approved');
      setPendingPosts(prev => prev.filter(p => p.id !== postId));
      feedCacheRef.current.clear();
      contributorCacheRef.current = null;
      setBannerMessage('पोस्ट सफलतापूर्वक Approve कर दी गई।');
    } catch (err) {
      setErrorMessage(err instanceof Error ? err.message : 'पोस्ट Approve नहीं हो सकी।');
    }
  };

  const handleRejectPost = async (postId: string) => {
    if (!authUser) return;
    setErrorMessage(null);
    try {
      await moderateCommunityPost(
        postId,
        authUser.uid,
        'rejected',
        'Does not meet community guidelines'
      );
      setPendingPosts(prev => prev.filter(p => p.id !== postId));
      setBannerMessage('पोस्ट Reject कर दी गई।');
    } catch (err) {
      setErrorMessage(err instanceof Error ? err.message : 'पोस्ट Reject नहीं हो सकी।');
    }
  };

  const handleDeletePost = async (postId: string) => {
    if (!window.confirm('क्या आप इस पोस्ट को स्थायी रूप से हटाना चाहते हैं?')) return;
    setErrorMessage(null);
    try {
      await deleteCommunityPost(postId);
      setPosts(prev => prev.filter(p => p.id !== postId));
      setMyPosts(prev => prev.filter(p => p.id !== postId));
      setPendingPosts(prev => prev.filter(p => p.id !== postId));
      feedCacheRef.current.clear();
      contributorCacheRef.current = null;
      setBannerMessage('पोस्ट हटा दी गई।');
    } catch (err) {
      setErrorMessage(err instanceof Error ? err.message : 'पोस्ट हटाने में समस्या आई।');
    }
  };

  const handleResolveReport = async (repId: string) => {
    if (!authUser) return;
    setErrorMessage(null);
    try {
      await resolveReportByAdmin(repId, authUser.uid);
      setOpenReports(prev => prev.filter(r => r.id !== repId));
      setBannerMessage('रिपोर्ट को Resolved चिह्नित कर दिया गया।');
    } catch (err) {
      setErrorMessage(err instanceof Error ? err.message : 'रिपोर्ट Resolve नहीं हो सकी।');
    }
  };

  const filteredPosts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return posts;
    return posts.filter(
      p =>
        p.title.toLowerCase().includes(q) ||
        p.body.toLowerCase().includes(q) ||
        p.authorUsername.toLowerCase().includes(q) ||
        p.authorDisplayName.toLowerCase().includes(q)
    );
  }, [posts, searchQuery]);

  const filteredMembers = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return members;
    return members.filter(
      m =>
        m.username.toLowerCase().includes(q) ||
        m.displayName.toLowerCase().includes(q) ||
        m.city.toLowerCase().includes(q)
    );
  }, [members, searchQuery]);

  const contributorRanking = useMemo(() => {
    const sourcePosts = contributorPosts.length > 0 ? contributorPosts : posts;
    const counts = new Map<
      string,
      { username: string; displayName: string; avatarUrl: string; posts: number }
    >();
    sourcePosts.forEach(p => {
      const existing = counts.get(p.authorUid) || {
        username: p.authorUsername,
        displayName: p.authorDisplayName,
        avatarUrl: p.authorAvatarUrl,
        posts: 0
      };
      existing.posts += 1;
      counts.set(p.authorUid, existing);
    });
    return Array.from(counts.entries())
      .map(([uid, info]) => ({ uid, ...info }))
      .sort((a, b) => b.posts - a.posts)
      .slice(0, 12);
  }, [contributorPosts, posts]);

  return (
    <div className="community-shell">
      <header className="community-topbar">
        <div className="community-topbar-accent" />
        <div className="community-container community-topbar-inner">
          <div className="community-topbar-left">
            <a
              href="/"
              onClick={(e) => {
                e.preventDefault();
                onGoHomeDeals();
              }}
              className="community-nav-btn"
            >
              <ArrowLeft size={15} />
              <span>Deals Home</span>
            </a>

            <a
              href={getResourcesPath()}
              onClick={(e) => {
                e.preventDefault();
                onOpenResources();
              }}
              className="community-nav-btn"
            >
              <span>हिंदी ब्लॉग</span>
            </a>

            <a
              href={getSarkariKaamPath()}
              onClick={(e) => {
                e.preventDefault();
                onOpenSarkariKaam();
              }}
              className="community-nav-btn"
            >
              <span>सरकारी काम</span>
            </a>
          </div>

          <div className="community-topbar-right">
            {authUser ? (
              <>
                {myProfile && (
                  <button
                    type="button"
                    onClick={() => onNavigateProfile(myProfile.username)}
                    className="community-nav-btn"
                  >
                    <CommunityAvatar
                      name={myProfile.displayName}
                      avatarUrl={myProfile.avatarUrl}
                      size={22}
                    />
                    <span>@{myProfile.username}</span>
                  </button>
                )}
                <button type="button" onClick={handleOpenComposer} className="community-primary-btn">
                  <MessageSquarePlus size={15} />
                  <span>नई पोस्ट</span>
                </button>
                <button
                  type="button"
                  onClick={async () => {
                    feedCacheRef.current.clear();
                    contributorCacheRef.current = null;
                    setPostStatsMap({});
                    setMyPosts([]);
                    setPendingPosts([]);
                    setOpenReports([]);
                    await signOutCommunity();
                  }}
                  className="community-nav-btn"
                  aria-label="Sign out"
                >
                  <LogOut size={15} />
                </button>
              </>
            ) : (
              <button type="button" onClick={handleLogin} className="community-primary-btn">
                <LogIn size={15} />
                <span>Google Sign-In</span>
              </button>
            )}
          </div>
        </div>
      </header>

      <section className="community-hero-band">
        <div className="community-container community-hero-flex">
          <div style={{ maxWidth: '640px' }}>
            <div style={{ fontSize: '0.74rem', fontWeight: 800, color: '#fbbf24', letterSpacing: '0.7px', textTransform: 'uppercase', marginBottom: '6px' }}>
              SAINIWALAA SOCIAL FORUM &bull; {emulatorActive ? 'LOCAL EMULATOR' : 'INDIA'}
            </div>
            <h1 style={{ fontSize: 'clamp(1.4rem, 3vw, 2rem)', fontWeight: 800, lineHeight: 1.25, marginBottom: '8px' }}>
              SAINIWALAA Community — Deals, Sarkari Kaam &amp; Tech Forum
            </h1>
            <p style={{ fontSize: '0.92rem', color: '#cbd5e1', lineHeight: 1.55 }}>
              सदस्यों के साथ verified deals, सरकारी योजनाओं, टेक टिप्स और सवाल-जवाब साझा करें। बिना लॉगिन सभी चर्चाएँ पढ़ें।
            </p>
          </div>

          <div className="community-search-box">
            <Search size={18} color="#64748b" />
            <input
              type="search"
              className="community-search-input"
              aria-label="Search community posts or @username"
              placeholder="पोस्ट या @username खोजें..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
          </div>
        </div>
      </section>

      <main className="community-container" style={{ flex: 1 }}>
        {!firebaseReady && (
          <div
            className="community-card"
            style={{
              marginTop: '18px',
              borderColor: '#f59e0b',
              backgroundColor: '#fffbeb'
            }}
          >
            <div style={{ display: 'flex', alignItems: 'flex-start', gap: '10px' }}>
              <AlertTriangle size={20} color="#b45309" style={{ flexShrink: 0, marginTop: '2px' }} />
              <div>
                <h2 style={{ fontSize: '1rem', fontWeight: 800, color: '#92400e', marginBottom: '4px' }}>
                  Firebase Web Configuration प्रतीक्षारत है
                </h2>
                <p style={{ fontSize: '0.86rem', color: '#78350f', lineHeight: 1.55 }}>
                  Community डेटा और Google Sign-In को सक्रिय करने के लिए वास्तविक Firebase Web App Config (
                  <code>{missingEnvKeys.join(', ')}</code>) को <code>.env.local</code> या Build Secrets में सेट करना आवश्यक है।
                  कोई नकली या hardcoded कुंजी कोड में नहीं डाली गई है।
                </p>
              </div>
            </div>
          </div>
        )}

        {bannerMessage && (
          <div
            className="community-card"
            style={{ marginTop: '14px', backgroundColor: '#dcfce7', borderColor: '#86efac', color: '#166534', fontWeight: 700, fontSize: '0.88rem' }}
          >
            {bannerMessage}
          </div>
        )}

        {errorMessage && (
          <div
            className="community-card"
            style={{ marginTop: '14px', backgroundColor: '#fee2e2', borderColor: '#fca5a5', color: '#991b1b', fontWeight: 700, fontSize: '0.88rem' }}
          >
            {errorMessage}
          </div>
        )}

        {subRoute.kind === 'post' ? (
          <div style={{ padding: '18px 0 40px' }}>
            <CommunityPostDetailView
              postId={subRoute.postId}
              currentUid={authUser?.uid || null}
              currentProfile={myProfile}
              isAdmin={isAdmin}
              onBackToCommunity={onNavigateCommunityHub}
              onOpenProfile={onNavigateProfile}
              onRequireLogin={handleRequireAuthOrProfile}
              onEditPost={handleOpenEditPost}
              onReportItem={handleOpenReportModal}
              onPostLoadedForSeo={updateCommunityPostSeo}
            />
          </div>
        ) : subRoute.kind === 'profile' ? (
          <div style={{ padding: '18px 0 40px' }}>
            <CommunityProfileView
              username={subRoute.username}
              currentUid={authUser?.uid || null}
              currentProfile={myProfile}
              isAdmin={isAdmin}
              onBackToCommunity={onNavigateCommunityHub}
              onOpenPost={onNavigatePost}
              onOpenProfile={onNavigateProfile}
              onEditOwnProfile={() => setShowProfileModal(true)}
              onEditPost={handleOpenEditPost}
              onRequireLogin={handleRequireAuthOrProfile}
              onProfileLoadedForSeo={updateCommunityProfileSeo}
            />
          </div>
        ) : (
          <>
            <nav className="community-tabs-strip" aria-label="Community sections">
              <button
                type="button"
                onClick={() => setActiveTab('all')}
                className={`community-tab-pill ${activeTab === 'all' ? 'active' : ''}`}
              >
                All Discussions
              </button>
              <button
                type="button"
                onClick={() => setActiveTab('following')}
                className={`community-tab-pill ${activeTab === 'following' ? 'active' : ''}`}
              >
                Following
              </button>
              {COMMUNITY_CATEGORIES.slice(0, 4).map(cat => (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => setActiveTab(cat.id)}
                  className={`community-tab-pill ${activeTab === cat.id ? 'active' : ''}`}
                >
                  {cat.shortLabel}
                </button>
              ))}
              <button
                type="button"
                onClick={() => setActiveTab('members')}
                className={`community-tab-pill ${activeTab === 'members' ? 'active' : ''}`}
              >
                <Users size={14} />
                <span>Members</span>
              </button>
              <button
                type="button"
                onClick={() => setActiveTab('contributors')}
                className={`community-tab-pill ${activeTab === 'contributors' ? 'active' : ''}`}
              >
                <Award size={14} />
                <span>Top Contributors</span>
              </button>
              {authUser && (
                <button
                  type="button"
                  onClick={() => setActiveTab('my-posts')}
                  className={`community-tab-pill ${activeTab === 'my-posts' ? 'active' : ''}`}
                >
                  My Posts
                </button>
              )}
              {isAdmin && (
                <button
                  type="button"
                  onClick={() => setActiveTab('admin')}
                  className={`community-tab-pill ${activeTab === 'admin' ? 'active' : ''}`}
                >
                  <ShieldCheck size={14} />
                  <span>Admin Review</span>
                </button>
              )}
            </nav>

            <div className="community-layout-grid">
              <div style={{ display: 'flex', flexDirection: 'column', gap: '14px', minWidth: 0 }}>
                {activeTab === 'admin' && isAdmin && authUser ? (
                  <CommunityAdminPanel
                    pendingPosts={pendingPosts}
                    openReports={openReports}
                    currentUid={authUser.uid}
                    onApprovePost={handleApprovePost}
                    onRejectPost={handleRejectPost}
                    onDeletePost={handleDeletePost}
                    onOpenPost={onNavigatePost}
                    onOpenProfile={onNavigateProfile}
                    onResolveReport={handleResolveReport}
                  />
                ) : activeTab === 'members' ? (
                  filteredMembers.length === 0 ? (
                    <div className="community-card" style={{ color: '#64748b' }}>
                      अभी कोई सदस्य प्रोफ़ाइल उपलब्ध नहीं है।
                    </div>
                  ) : (
                    <div className="community-members-grid">
                      {filteredMembers.map(member => (
                        <div key={member.uid} className="community-card" style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                          <a
                            href={`/community/@${member.username}`}
                            onClick={(e) => {
                              e.preventDefault();
                              onNavigateProfile(member.username);
                            }}
                            style={{ display: 'flex', alignItems: 'center', gap: '10px' }}
                          >
                            <CommunityAvatar
                              name={member.displayName}
                              avatarUrl={member.avatarUrl}
                              size={42}
                            />
                            <div>
                              <div style={{ fontWeight: 800, fontSize: '0.92rem' }}>{member.displayName}</div>
                              <div style={{ fontSize: '0.76rem', color: '#64748b' }}>@{member.username}</div>
                            </div>
                          </a>
                          {member.bio && (
                            <p style={{ fontSize: '0.8rem', color: '#475569' }}>
                              {member.bio.slice(0, 100)}
                            </p>
                          )}
                          <button
                            type="button"
                            onClick={() => onNavigateProfile(member.username)}
                            className="community-secondary-btn"
                            style={{ marginTop: 'auto' }}
                          >
                            प्रोफ़ाइल देखें
                          </button>
                        </div>
                      ))}
                    </div>
                  )
                ) : activeTab === 'contributors' ? (
                  <div className="community-card">
                    <h2 style={{ fontSize: '1.05rem', fontWeight: 800, marginBottom: '4px' }}>
                      Top Community Contributors
                    </h2>
                    <p style={{ fontSize: '0.76rem', color: '#64748b', marginBottom: '12px' }}>
                      हाल की अनुमोदित चर्चाओं के आधार पर सक्रिय सदस्य
                    </p>
                    {contributorRanking.length === 0 ? (
                      <p style={{ color: '#64748b', fontSize: '0.88rem' }}>
                        अनुमोदित चर्चाएँ आने पर Top Contributors यहाँ दिखेंगे।
                      </p>
                    ) : (
                      <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                        {contributorRanking.map((c, idx) => (
                          <div key={c.uid} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '8px 10px', backgroundColor: '#f8fafc', borderRadius: '10px' }}>
                            <a
                              href={`/community/@${c.username}`}
                              onClick={(e) => {
                                e.preventDefault();
                                onNavigateProfile(c.username);
                              }}
                              style={{ display: 'flex', alignItems: 'center', gap: '10px' }}
                            >
                              <strong style={{ color: '#b45309' }}>#{idx + 1}</strong>
                              <CommunityAvatar name={c.displayName} avatarUrl={c.avatarUrl} size={32} />
                              <div>
                                <div style={{ fontWeight: 800, fontSize: '0.88rem' }}>{c.displayName}</div>
                                <div style={{ fontSize: '0.75rem', color: '#64748b' }}>@{c.username}</div>
                              </div>
                            </a>
                            <span style={{ fontSize: '0.8rem', fontWeight: 800, color: '#0f172a' }}>
                              {c.posts} Posts
                            </span>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                ) : activeTab === 'my-posts' ? (
                  myPosts.length === 0 ? (
                    <div className="community-card" style={{ color: '#64748b' }}>
                      आपने अभी तक कोई पोस्ट नहीं बनाई है।
                    </div>
                  ) : (
                    myPosts.map(post => (
                      <CommunityPostCard
                        key={post.id}
                        post={post}
                        stats={postStatsMap[post.id]}
                        currentUid={authUser?.uid || null}
                        isAdmin={isAdmin}
                        onOpenPost={onNavigatePost}
                        onOpenProfile={onNavigateProfile}
                        onEditPost={handleOpenEditPost}
                        onDeletePost={handleDeletePost}
                      />
                    ))
                  )
                ) : loadingPosts && filteredPosts.length === 0 ? (
                  <div className="community-card" style={{ textAlign: 'center', padding: '30px' }}>
                    चर्चाएँ लोड हो रही हैं...
                  </div>
                ) : filteredPosts.length === 0 ? (
                  <div className="community-card" style={{ textAlign: 'center', padding: '28px' }}>
                    <h2 style={{ fontSize: '1.1rem', fontWeight: 800, marginBottom: '6px' }}>
                      {activeTab === 'following'
                        ? 'Following Feed खाली है'
                        : 'अभी कोई चर्चा प्रकाशित नहीं है'}
                    </h2>
                    <p style={{ fontSize: '0.88rem', color: '#64748b', marginBottom: '14px' }}>
                      {activeTab === 'following'
                        ? authUser
                          ? 'जिन सदस्यों को आप Follow करेंगे, उनकी Approved चर्चाएँ यहाँ दिखेंगी।'
                          : 'Following Feed देखने के लिए कृपया Google Sign-In करें।'
                        : 'पहली चर्चा शुरू करें — Admin Approval के बाद यह सभी को दिखाई देगी।'}
                    </p>
                    <button
                      type="button"
                      onClick={activeTab === 'following' && !authUser ? handleLogin : handleOpenComposer}
                      className="community-primary-btn"
                    >
                      <MessageSquarePlus size={15} />
                      <span>
                        {activeTab === 'following' && !authUser ? 'Google Sign-In' : 'नई चर्चा शुरू करें'}
                      </span>
                    </button>
                  </div>
                ) : (
                  <>
                    {filteredPosts.map(post => (
                      <CommunityPostCard
                        key={post.id}
                        post={post}
                        stats={postStatsMap[post.id]}
                        currentUid={authUser?.uid || null}
                        isAdmin={isAdmin}
                        isFollowingAuthor={followingUids.has(post.authorUid)}
                        onOpenPost={onNavigatePost}
                        onOpenProfile={onNavigateProfile}
                        onToggleLike={handleToggleLike}
                        onToggleFollowAuthor={handleToggleFollowAuthor}
                        onEditPost={handleOpenEditPost}
                        onReportPost={(id) => handleOpenReportModal('post', id)}
                        onDeletePost={handleDeletePost}
                      />
                    ))}

                    {hasMorePosts && (
                      <div style={{ textAlign: 'center', marginTop: '6px' }}>
                        <button
                          type="button"
                          disabled={loadingPosts}
                          onClick={() => loadFeed(false)}
                          className="community-secondary-btn"
                        >
                          {loadingPosts ? 'लोड हो रहा है...' : 'और चर्चाएँ देखें'}
                        </button>
                      </div>
                    )}
                  </>
                )}
              </div>

              <aside style={{ display: 'flex', flexDirection: 'column', gap: '16px', minWidth: 0 }}>
                <div className="community-card">
                  <h2 style={{ fontSize: '0.98rem', fontWeight: 800, marginBottom: '8px', display: 'flex', alignItems: 'center', gap: '7px' }}>
                    <UserCircle2 size={18} color="#f59e0b" />
                    <span>मेरा कम्युनिटी अकाउंट</span>
                  </h2>
                  {authUser && myProfile ? (
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                      <div style={{ fontWeight: 800, fontSize: '0.92rem' }}>{myProfile.displayName}</div>
                      <div style={{ fontSize: '0.78rem', color: '#64748b' }}>@{myProfile.username}</div>
                      <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px', marginTop: '4px' }}>
                        <button
                          type="button"
                          onClick={() => onNavigateProfile(myProfile.username)}
                          className="community-secondary-btn"
                        >
                          My Profile
                        </button>
                        <button
                          type="button"
                          onClick={() => setShowProfileModal(true)}
                          className="community-secondary-btn"
                        >
                          Edit Profile
                        </button>
                      </div>
                    </div>
                  ) : (
                    <>
                      <p style={{ fontSize: '0.82rem', color: '#475569', marginBottom: '10px', lineHeight: 1.5 }}>
                        चर्चा में भाग लेने, पोस्ट लिखने और सदस्यों को Follow करने के लिए Google से साइन-इन करें।
                      </p>
                      <button type="button" onClick={handleLogin} className="community-primary-btn" style={{ width: '100%' }}>
                        <LogIn size={15} />
                        <span>Google Sign-In</span>
                      </button>
                    </>
                  )}
                </div>

                <div className="community-card">
                  <h3 style={{ fontSize: '0.95rem', fontWeight: 800, marginBottom: '8px' }}>
                    Community Guidelines
                  </h3>
                  <ul style={{ paddingLeft: '18px', fontSize: '0.81rem', color: '#475569', display: 'flex', flexDirection: 'column', gap: '6px' }}>
                    <li>सभी नई या संपादित पोस्ट सुरक्षा समीक्षा (Pending) के बाद प्रकाशित होती हैं।</li>
                    <li>स्पैम, फर्जी सरकारी लिंक या अपमानजनक भाषा की अनुमति नहीं है।</li>
                    <li>केवल सुरक्षित <code>https://</code> संदर्भ लिंक ही साझा करें।</li>
                  </ul>
                </div>
              </aside>
            </div>
          </>
        )}
      </main>

      {showPostModal && myProfile && (
        <CommunityPostModal
          profile={myProfile}
          editingPost={editingPost}
          onClose={() => {
            setShowPostModal(false);
            setEditingPost(null);
          }}
          onSaved={(saved, isEdit) => {
            setShowPostModal(false);
            setEditingPost(null);
            feedCacheRef.current.clear();
            contributorCacheRef.current = null;
            if (isEdit) {
              setPosts(prev => prev.filter(p => p.id !== saved.id));
              setBannerMessage(
                'आपकी संपादित पोस्ट दोबारा Pending Review में भेज दी गई है! Admin Approval के बाद यह Public Feed में दिखेगी।'
              );
            } else {
              setBannerMessage(
                'आपकी पोस्ट सबमिट हो गई है! Admin Approval के बाद यह Public Feed में दिखाई देगी।'
              );
            }
            if (authUser) {
              fetchMyPosts(authUser.uid, 25).then(setMyPosts).catch(() => {});
            }
          }}
        />
      )}

      {showProfileModal && authUser && (
        <CommunityProfileModal
          uid={authUser.uid}
          defaultDisplayName={authUser.displayName || 'SAINIWALAA Member'}
          defaultAvatarUrl={authUser.photoURL || ''}
          existingProfile={myProfile}
          onClose={() => setShowProfileModal(false)}
          onSaved={(saved) => {
            setMyProfile(saved);
            setShowProfileModal(false);
            setBannerMessage(`प्रोफ़ाइल @${saved.username} सेव हो गई।`);
          }}
        />
      )}

      {reportTarget && (
        <div
          className="community-modal-backdrop"
          role="dialog"
          aria-modal="true"
          aria-label="Report community content"
        >
          <div className="community-modal-dialog" style={{ maxWidth: '460px' }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '10px' }}>
              <h2 style={{ fontSize: '1.05rem', fontWeight: 800, display: 'flex', alignItems: 'center', gap: '7px' }}>
                <Flag size={16} color="#b91c1c" />
                <span>सामग्री की रिपोर्ट करें</span>
              </h2>
              <button
                type="button"
                onClick={() => setReportTarget(null)}
                aria-label="Close report dialog"
                className="community-touch-icon-btn"
              >
                <X size={18} />
              </button>
            </div>
            <form onSubmit={handleSubmitReport} style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
              {reportError && (
                <div
                  style={{
                    backgroundColor: '#fee2e2',
                    color: '#991b1b',
                    borderRadius: '10px',
                    padding: '9px 12px',
                    fontSize: '0.84rem',
                    fontWeight: 600
                  }}
                >
                  {reportError}
                </div>
              )}
              <div>
                <label htmlFor="comm-report-reason" className="community-field-label">
                  रिपोर्ट करने का कारण (4 से 400 अक्षर)
                </label>
                <textarea
                  id="comm-report-reason"
                  rows={3}
                  required
                  minLength={4}
                  maxLength={400}
                  className="community-textarea"
                  placeholder="उदा: स्पैम लिंक, गलत जानकारी या अपमानजनक भाषा..."
                  value={reportReason}
                  onChange={(e) => setReportReason(e.target.value)}
                />
              </div>
              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '8px' }}>
                <button
                  type="button"
                  onClick={() => setReportTarget(null)}
                  className="community-secondary-btn"
                >
                  रद्द करें
                </button>
                <button type="submit" disabled={reportBusy} className="community-primary-btn">
                  {reportBusy ? 'भेजा जा रहा है...' : 'रिपोर्ट भेजें'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
