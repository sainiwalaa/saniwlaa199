import React, { useEffect, useMemo, useRef, useState } from 'react';
import { User } from 'firebase/auth';
import { QueryDocumentSnapshot } from 'firebase/firestore';
import {
  AlertTriangle,
  ArrowLeft,
  Award,
  CheckCircle2,
  Cpu,
  FileEdit,
  Flag,
  Flame,
  Heart,
  HelpCircle,
  Image as ImageIcon,
  Landmark,
  LayoutGrid,
  Loader2,
  Lock,
  LogIn,
  LogOut,
  MessageCircle,
  MessageSquarePlus,
  RefreshCw,
  Search,
  ShieldCheck,
  ShoppingBag,
  Sparkles,
  Trash2,
  TrendingUp,
  UserCircle2,
  UserPlus,
  Users,
  X
} from 'lucide-react';
import '../../styles/community.css';
import {
  CommunityCategoryId,
  CommunityFeedTab,
  CommunityPost,
  CommunityPostStats,
  CommunityReport,
  CommunitySubRoute,
  CommunityUserProfile
} from '../../types/community';
import {
  isFirebaseConfigured,
  isFirebaseEmulatorMode,
  logFirebaseConfigDiagnosticsOnce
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
  getAuthSnapshotSync,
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
import { CommunityActionError } from '../../utils/communityErrorHelpers';
import {
  clearCommunityLastSubPath,
  discardPostDraft,
  isValidCommunitySubPath,
  loadCommunityUiState,
  loadPostDraft,
  saveCommunityUiState
} from '../../utils/communityStorage';
import {
  getCommunityPath,
  getCommunityPostPath,
  getCommunityProfilePath,
  getResourcesPath,
  getSarkariKaamPath
} from '../../utils/urlUtils';
import { CommunityAvatar } from './CommunityAvatar';
import { CommunityPostCard } from './CommunityPostCard';
import { CommunityPostModal } from './CommunityPostModal';
import { CommunityProfileModal } from './CommunityProfileModal';
import { CommunityPostDetailView } from './CommunityPostDetailView';
import { CommunityProfileView } from './CommunityProfileView';
import { CommunityAdminPanel } from './CommunityAdminPanel';

interface CommunityWorkspaceProps {
  subRoute: CommunitySubRoute;
  allowSubPathRestore?: boolean;
  onRestoreSubPath?: (path: string) => void;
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

function isCategoryTab(tab: CommunityFeedTab): tab is CommunityCategoryId {
  return (
    tab === 'sarkari-naukri' ||
    tab === 'shopping-deals' ||
    tab === 'gyan-tech' ||
    tab === 'questions-answers' ||
    tab === 'general'
  );
}

function getCurrentSubPath(subRoute: CommunitySubRoute): string {
  if (subRoute.kind === 'profile') {
    return getCommunityProfilePath(subRoute.username);
  }
  if (subRoute.kind === 'post') {
    return getCommunityPostPath(subRoute.postId);
  }
  return getCommunityPath();
}

export const CommunityWorkspace: React.FC<CommunityWorkspaceProps> = ({
  subRoute,
  allowSubPathRestore = false,
  onRestoreSubPath,
  onGoHomeDeals,
  onOpenResources,
  onOpenSarkariKaam,
  onNavigateCommunityHub,
  onNavigateProfile,
  onNavigatePost
}) => {
  const [firebaseReady] = useState<boolean>(() => isFirebaseConfigured());
  const emulatorActive = useMemo(() => isFirebaseEmulatorMode(), []);

  const initialAuthSnap = useMemo(() => getAuthSnapshotSync(), []);
  const [authUser, setAuthUser] = useState<User | null>(initialAuthSnap.user);
  const [authResolved, setAuthResolved] = useState<boolean>(
    Boolean(initialAuthSnap.user)
  );
  const [authBusy, setAuthBusy] = useState(false);
  const [myProfile, setMyProfile] = useState<CommunityUserProfile | null>(
    initialAuthSnap.cachedProfile
  );
  const [isAdmin, setIsAdmin] = useState<boolean>(initialAuthSnap.cachedIsAdmin);

  const [activeTab, setActiveTab] = useState<CommunityFeedTab>('all');
  const [stateRestored, setStateRestored] = useState(false);
  const [pendingScrollY, setPendingScrollY] = useState<number | null>(null);
  const [hasUnfinishedDraft, setHasUnfinishedDraft] = useState(false);
  const [detailRefreshNonce, setDetailRefreshNonce] = useState(0);

  const [searchQuery, setSearchQuery] = useState('');
  const [posts, setPosts] = useState<CommunityPost[]>([]);
  const [postStatsMap, setPostStatsMap] = useState<Record<string, CommunityPostStats>>({});
  const [lastPostDoc, setLastPostDoc] = useState<QueryDocumentSnapshot | null>(null);
  const [hasMorePosts, setHasMorePosts] = useState(false);
  const [loadingPosts, setLoadingPosts] = useState(false);
  const [feedError, setFeedError] = useState<string | null>(null);
  const [auxLoading, setAuxLoading] = useState(false);
  const [auxError, setAuxError] = useState<string | null>(null);
  const [confirmDiscardDraft, setConfirmDiscardDraft] = useState(false);

  const [members, setMembers] = useState<CommunityUserProfile[]>([]);
  const [contributorPosts, setContributorPosts] = useState<CommunityPost[]>([]);
  const [followingUids, setFollowingUids] = useState<Set<string>>(new Set());
  const [myPosts, setMyPosts] = useState<CommunityPost[]>([]);
  const [pendingPosts, setPendingPosts] = useState<CommunityPost[]>([]);
  const [openReports, setOpenReports] = useState<CommunityReport[]>([]);

  const [showPostModal, setShowPostModal] = useState(false);
  const [composerInitialCategory, setComposerInitialCategory] =
    useState<CommunityCategoryId>('shopping-deals');
  const [composerFocusImages, setComposerFocusImages] = useState(false);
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
  const tabButtonRefs = useRef<Array<HTMLButtonElement | null>>([]);
  const leftNavRefs = useRef<Array<HTMLButtonElement | null>>([]);
  const isMountedRef = useRef(true);
  const feedRequestIdRef = useRef(0);
  const auxRequestIdRef = useRef(0);
  const authSeqRef = useRef(0);
  const prevAuthUidRef = useRef<string | null | undefined>(initialAuthSnap.user?.uid ?? undefined);
  const didAttemptSubRouteRestoreRef = useRef(false);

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
      logFirebaseConfigDiagnosticsOnce();
      setAuthResolved(true);
      return;
    }
    return subscribeCommunityAuth(async (user, redirectError) => {
      const seq = ++authSeqRef.current;
      if (!isMountedRef.current) return;

      if (redirectError) {
        setErrorMessage(redirectError);
      }

      const nextUid = user?.uid || null;
      if (prevAuthUidRef.current !== undefined && prevAuthUidRef.current !== nextUid) {
        feedCacheRef.current.clear();
        contributorCacheRef.current = null;
        setPostStatsMap({});
        if (!user) {
          setMyPosts([]);
          setPendingPosts([]);
          setOpenReports([]);
          setActiveTab(prev => (prev === 'my-posts' || prev === 'admin' || prev === 'following' ? 'all' : prev));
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

  // Restore last working Community location (tab, scroll, optional subRoute) ONLY AFTER authResolved === true
  useEffect(() => {
    if (!authResolved || stateRestored) return;

    const restored = loadCommunityUiState({
      isSignedIn: Boolean(authUser),
      isAdmin
    });

    if (restored) {
      setActiveTab(restored.activeTab);
      if (
        subRoute.kind === 'hub' &&
        allowSubPathRestore &&
        !didAttemptSubRouteRestoreRef.current &&
        restored.lastSubPath !== '/community' &&
        isValidCommunitySubPath(restored.lastSubPath) &&
        onRestoreSubPath
      ) {
        didAttemptSubRouteRestoreRef.current = true;
        onRestoreSubPath(restored.lastSubPath);
      } else if (subRoute.kind === 'hub' && restored.scrollY > 40) {
        setPendingScrollY(restored.scrollY);
      }
    }
    setStateRestored(true);
  }, [authResolved, stateRestored, authUser, isAdmin, subRoute.kind, allowSubPathRestore, onRestoreSubPath]);

  // Persist current Community working location safely (tab, sub-path, debounced scrollY)
  useEffect(() => {
    if (!stateRestored || typeof window === 'undefined') return;
    const subPath = getCurrentSubPath(subRoute);
    saveCommunityUiState({
      activeTab,
      lastSubPath: subPath,
      scrollY: window.scrollY || 0
    });

    let scrollTimer: number | null = null;
    const onScroll = () => {
      if (scrollTimer !== null) {
        window.clearTimeout(scrollTimer);
      }
      scrollTimer = window.setTimeout(() => {
        saveCommunityUiState({
          activeTab,
          lastSubPath: subPath,
          scrollY: window.scrollY || 0
        });
      }, 280);
    };

    window.addEventListener('scroll', onScroll, { passive: true });
    return () => {
      window.removeEventListener('scroll', onScroll);
      if (scrollTimer !== null) {
        window.clearTimeout(scrollTimer);
      }
    };
  }, [stateRestored, activeTab, subRoute]);

  // Restore scroll once posts settle on Hub
  useEffect(() => {
    if (pendingScrollY === null || loadingPosts || typeof window === 'undefined') return;
    const timer = window.setTimeout(() => {
      window.scrollTo({ top: pendingScrollY, behavior: 'auto' });
      setPendingScrollY(null);
    }, 80);
    return () => window.clearTimeout(timer);
  }, [pendingScrollY, loadingPosts, posts.length]);

  // Check if an unfinished create draft exists so user can resume in 1 click
  useEffect(() => {
    if (!authUser || !myProfile || showPostModal) {
      if (!authUser) setHasUnfinishedDraft(false);
      return;
    }
    const existing = loadPostDraft(authUser.uid, null);
    setHasUnfinishedDraft(Boolean(existing));
  }, [authUser, myProfile, showPostModal]);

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
        setFeedError(null);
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
    setFeedError(null);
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

      const catFilter: CommunityCategoryId | undefined = isCategoryTab(activeTab)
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
      const msg = err instanceof Error ? err.message : 'कम्युनिटी फ़ीड लोड करने में त्रुटि हुई।';
      setFeedError(msg);
      setErrorMessage(msg);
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

    if (!firebaseReady || !stateRestored || subRoute.kind !== 'hub') {
      return () => {
        cancelled = true;
        feedRequestIdRef.current += 1;
        auxRequestIdRef.current += 1;
      };
    }

    const isStaleAux = () => cancelled || !isMountedRef.current || auxReqId !== auxRequestIdRef.current;

    if (activeTab === 'members') {
      setErrorMessage(null);
      setAuxError(null);
      setAuxLoading(true);
      fetchCommunityMembers(36)
        .then(list => {
          if (!isStaleAux()) setMembers(list);
        })
        .catch(err => {
          if (!isStaleAux()) {
            const msg = err instanceof Error ? err.message : 'सदस्य सूची लोड नहीं हो सकी।';
            setAuxError(msg);
            setErrorMessage(msg);
          }
        })
        .finally(() => {
          if (!isStaleAux()) setAuxLoading(false);
        });
    } else if (activeTab === 'contributors') {
      setErrorMessage(null);
      setAuxError(null);
      const cached = contributorCacheRef.current;
      if (cached && Date.now() - cached.ts < FEED_CACHE_TTL_MS) {
        setContributorPosts(cached.posts);
        setAuxLoading(false);
      } else {
        setAuxLoading(true);
        fetchApprovedPostsPage({ limitCount: 50 })
          .then(res => {
            if (isStaleAux()) return;
            contributorCacheRef.current = { posts: res.posts, ts: Date.now() };
            setContributorPosts(res.posts);
          })
          .catch(err => {
            if (!isStaleAux()) {
              const msg = err instanceof Error ? err.message : 'योगदानकर्ता डेटा लोड नहीं हो सका।';
              setAuxError(msg);
              setErrorMessage(msg);
            }
          })
          .finally(() => {
            if (!isStaleAux()) setAuxLoading(false);
          });
      }
    } else if (activeTab === 'my-posts' && authUser) {
      setErrorMessage(null);
      setAuxError(null);
      setAuxLoading(true);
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
            const msg = err instanceof Error ? err.message : 'आपकी पोस्ट लोड नहीं हो सकीं।';
            setAuxError(msg);
            setErrorMessage(msg);
          }
        })
        .finally(() => {
          if (!isStaleAux()) setAuxLoading(false);
        });
    } else if (activeTab === 'admin' && isAdmin) {
      setErrorMessage(null);
      setAuxError(null);
      setAuxLoading(true);
      Promise.all([fetchPendingPostsForAdmin(30), fetchOpenReportsForAdmin(30)])
        .then(([pList, rList]) => {
          if (isStaleAux()) return;
          setPendingPosts(pList);
          setOpenReports(rList);
        })
        .catch(err => {
          if (!isStaleAux()) {
            const msg = err instanceof Error ? err.message : 'मॉडरेशन सूची लोड करने में त्रुटि हुई।';
            setAuxError(msg);
            setErrorMessage(msg);
          }
        })
        .finally(() => {
          if (!isStaleAux()) setAuxLoading(false);
        });
    } else if (activeTab === 'all' || activeTab === 'following' || isCategoryTab(activeTab)) {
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
  }, [firebaseReady, stateRestored, subRoute.kind, activeTab, authUser?.uid, authResolved, isAdmin, followingUids.size]);

  const handleLogin = async () => {
    if (authBusy) return;
    setErrorMessage(null);
    if (!firebaseReady) {
      setErrorMessage('कम्युनिटी सेवा अभी उपलब्ध नहीं है। कृपया कुछ समय बाद पुनः प्रयास करें।');
      return;
    }
    setAuthBusy(true);
    try {
      const outcome = await signInWithGoogleCommunity();
      if (outcome.redirected) {
        setBannerMessage('पॉपअप ब्लॉक होने के कारण आपको सुरक्षित Google Sign-In पेज पर ले जाया जा रहा है...');
      }
    } catch (err) {
      setErrorMessage(err instanceof Error ? err.message : 'Google Sign-In असफल रहा।');
    } finally {
      if (isMountedRef.current) {
        setAuthBusy(false);
      }
    }
  };

  const handleLogout = async () => {
    if (authBusy) return;
    if (showPostModal || showProfileModal) {
      const confirmed = window.confirm('क्या आप लॉगआउट करना चाहते हैं? खुला फ़ॉर्म बंद हो जाएगा।');
      if (!confirmed) return;
    }
    setAuthBusy(true);
    setErrorMessage(null);
    setBannerMessage(null);
    try {
      await signOutCommunity();
      feedCacheRef.current.clear();
      contributorCacheRef.current = null;
      setMyProfile(null);
      setIsAdmin(false);
      setFollowingUids(new Set());
      setPostStatsMap({});
      setMyPosts([]);
      setPendingPosts([]);
      setOpenReports([]);
      setHasUnfinishedDraft(false);
      setShowPostModal(false);
      setEditingPost(null);
      setShowProfileModal(false);
      setReportTarget(null);
      setActiveTab('all');
      clearCommunityLastSubPath();
      saveCommunityUiState({
        activeTab: 'all',
        lastSubPath: '/community',
        scrollY: 0
      });
      if (subRoute.kind !== 'hub') {
        onNavigateCommunityHub();
      }
      setBannerMessage('आप सफलतापूर्वक लॉगआउट हो गए हैं।');
    } catch (err) {
      setErrorMessage(
        err instanceof Error ? err.message : 'लॉगआउट करने में समस्या आई। कृपया पुनः प्रयास करें।'
      );
    } finally {
      if (isMountedRef.current) {
        setAuthBusy(false);
      }
    }
  };

  const handleRequireAuthOrProfile = () => {
    if (!firebaseReady) {
      setErrorMessage('कम्युनिटी सेवा अभी उपलब्ध नहीं है। कृपया कुछ समय बाद पुनः प्रयास करें।');
      return;
    }
    if (!authUser) {
      void handleLogin();
      return;
    }
    if (!myProfile) {
      setShowProfileModal(true);
    }
  };

  const openComposerWithCategory = (presetCategory?: CommunityCategoryId, focusImages = false) => {
    if (!firebaseReady) {
      setErrorMessage('कम्युनिटी सेवा अभी उपलब्ध नहीं है। कृपया कुछ समय बाद पुनः प्रयास करें।');
      return;
    }
    if (!authUser) {
      void handleLogin();
      return;
    }
    if (!myProfile) {
      setShowProfileModal(true);
      return;
    }
    setEditingPost(null);
    setComposerFocusImages(focusImages);
    if (presetCategory) {
      setComposerInitialCategory(presetCategory);
    } else if (isCategoryTab(activeTab)) {
      setComposerInitialCategory(activeTab);
    } else {
      setComposerInitialCategory('shopping-deals');
    }
    setShowPostModal(true);
  };

  const handleOpenComposer = () => {
    openComposerWithCategory(undefined, false);
  };

  const handleOpenEditPost = (postToEdit: CommunityPost) => {
    if (!authUser || !myProfile || authUser.uid !== postToEdit.authorUid) {
      return;
    }
    setEditingPost(postToEdit);
    setShowPostModal(true);
  };

  const handleExplicitBackToHub = () => {
    clearCommunityLastSubPath();
    onNavigateCommunityHub();
  };

  const handleToggleLike = async (postId: string) => {
    if (!authUser) {
      void handleLogin();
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
      void handleLogin();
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
      if (err instanceof CommunityActionError && err.kind === 'profile-incomplete') {
        setShowProfileModal(true);
      }
      setErrorMessage(err instanceof Error ? err.message : 'Follow अपडेट नहीं हो सका।');
    }
  };

  const handleOpenReportModal = (targetType: 'post' | 'comment', targetId: string) => {
    if (!authUser) {
      void handleLogin();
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

  const combinedApprovedPosts = useMemo(() => {
    const map = new Map<string, CommunityPost>();
    [...contributorPosts, ...posts].forEach(p => {
      if (p.status === 'approved') {
        map.set(p.id, p);
      }
    });
    return Array.from(map.values());
  }, [contributorPosts, posts]);

  const contributorRanking = useMemo(() => {
    const sourcePosts = contributorPosts.length > 0 ? contributorPosts : combinedApprovedPosts;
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
  }, [contributorPosts, combinedApprovedPosts]);

  const trendingDiscussions = useMemo(() => {
    return [...combinedApprovedPosts]
      .sort((a, b) => {
        const likesA = postStatsMap[a.id]?.likesCount ?? a.likesCount ?? 0;
        const likesB = postStatsMap[b.id]?.likesCount ?? b.likesCount ?? 0;
        if (likesB !== likesA) return likesB - likesA;
        return (b.createdAt || 0) - (a.createdAt || 0);
      })
      .slice(0, 4);
  }, [combinedApprovedPosts, postStatsMap]);

  const renderSectionIcon = (tabId: CommunityFeedTab) => {
    if (tabId === 'all') return <LayoutGrid size={14} />;
    if (tabId === 'following') return <UserPlus size={14} />;
    if (tabId === 'sarkari-naukri') return <Landmark size={14} />;
    if (tabId === 'shopping-deals') return <ShoppingBag size={14} />;
    if (tabId === 'gyan-tech') return <Cpu size={14} />;
    if (tabId === 'questions-answers') return <HelpCircle size={14} />;
    if (tabId === 'general') return <MessageCircle size={14} />;
    if (tabId === 'members') return <Users size={14} />;
    if (tabId === 'contributors') return <Award size={14} />;
    if (tabId === 'my-posts') return <FileEdit size={14} />;
    return <ShieldCheck size={14} />;
  };

  const communityTabItems: Array<{
    id: CommunityFeedTab;
    label: string;
    icon?: 'users' | 'award' | 'shield';
  }> = [
    { id: 'all', label: 'All Discussions' },
    { id: 'following', label: 'Following' },
    ...COMMUNITY_CATEGORIES.map(c => ({ id: c.id as CommunityFeedTab, label: c.shortLabel })),
    { id: 'members', label: 'Members', icon: 'users' },
    { id: 'contributors', label: 'Top Contributors', icon: 'award' },
    ...(authUser ? [{ id: 'my-posts' as CommunityFeedTab, label: 'My Posts' }] : []),
    ...(isAdmin
      ? [{ id: 'admin' as CommunityFeedTab, label: 'Admin Review', icon: 'shield' as const }]
      : [])
  ];

  const handleTabKeyDown = (
    e: React.KeyboardEvent,
    idx: number,
    source: 'strip' | 'rail' = 'strip'
  ) => {
    const count = communityTabItems.length;
    if (count === 0) return;
    let nextIdx: number | null = null;
    if (e.key === 'ArrowRight' || (source === 'rail' && e.key === 'ArrowDown')) {
      nextIdx = (idx + 1) % count;
    } else if (e.key === 'ArrowLeft' || (source === 'rail' && e.key === 'ArrowUp')) {
      nextIdx = (idx - 1 + count) % count;
    } else if (e.key === 'Home') {
      nextIdx = 0;
    } else if (e.key === 'End') {
      nextIdx = count - 1;
    }
    if (nextIdx !== null) {
      e.preventDefault();
      const targetTab = communityTabItems[nextIdx];
      setActiveTab(targetTab.id);
      const refs = source === 'rail' ? leftNavRefs.current : tabButtonRefs.current;
      refs[nextIdx]?.focus();
    }
  };

  return (
    <div className="community-shell">
      <header className="community-topbar">
        <div className="community-topbar-accent" />
        <div className="community-container community-topbar-inner">
          <div className="community-topbar-left">
            <a
              href={getCommunityPath()}
              onClick={(e) => {
                e.preventDefault();
                handleExplicitBackToHub();
              }}
              className="community-brand-btn"
            >
              <span className="community-brand-mark" aria-hidden="true">
                <Sparkles size={17} />
              </span>
              <span className="community-brand-wordmark">
                <span className="community-brand-title">SAINIWALAA</span>
                <span className="community-brand-tag">Social Community</span>
              </span>
            </a>

            <div className="community-portal-links" aria-label="Main portals">
              <a
                href="/"
                onClick={(e) => {
                  e.preventDefault();
                  onGoHomeDeals();
                }}
                className="community-nav-btn"
              >
                <ArrowLeft size={14} />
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
          </div>

          <div className="community-topbar-right">
            {!firebaseReady ? (
              <span className="community-auth-status-pill">
                <Lock size={14} color="#6D4AFF" />
                <span>कम्युनिटी सेवा अस्थायी रूप से बंद</span>
              </span>
            ) : !authResolved ? (
              <span className="community-auth-status-pill">
                <Loader2 size={14} className="comm-spin" />
                <span>सेशन जांच जारी...</span>
              </span>
            ) : authUser ? (
              <>
                {isAdmin && (
                  <span className="community-admin-verified-pill" title="Verified Firestore Admin Session">
                    <ShieldCheck size={14} />
                    <span>Admin</span>
                  </span>
                )}
                {myProfile && (
                  <button
                    type="button"
                    onClick={() => onNavigateProfile(myProfile.username)}
                    className="community-nav-btn community-profile-chip-btn"
                  >
                    <CommunityAvatar
                      name={myProfile.displayName}
                      avatarUrl={myProfile.avatarUrl}
                      size={24}
                    />
                    <span>@{myProfile.username}</span>
                  </button>
                )}
                <button type="button" onClick={handleOpenComposer} className="community-primary-btn">
                  <MessageSquarePlus size={15} />
                  <span>नई पोस्ट</span>
                </button>
              </>
            ) : (
              <button
                type="button"
                disabled={authBusy}
                onClick={() => void handleLogin()}
                className="community-primary-btn"
              >
                {authBusy ? <Loader2 size={15} className="comm-spin" /> : <LogIn size={15} />}
                <span>{authBusy ? 'साइन-इन जारी...' : 'Google Sign-In'}</span>
              </button>
            )}
          </div>
        </div>
      </header>

      <section className="community-hero-band">
        <div className="community-container community-hero-flex">
          <div className="community-hero-copy">
            <div className="community-hero-kicker">
              <Sparkles size={13} color="#6D4AFF" />
              <span>SAINIWALAA SOCIAL &bull; {emulatorActive ? 'LOCAL EMULATOR' : 'INDIA'}</span>
            </div>
            <h1 className="community-hero-title">
              मिलिए, साझा कीजिए और जुड़िए — SAINIWALAA Social Feed
            </h1>
            <p className="community-hero-subtitle">
              असली अनुभव, स्मार्ट डील्स, सरकारी काम के अपडेट, टेक टिप्स और सवाल-जवाब के लिए आपका अपना सोशल नेटवर्क।
            </p>
            {firebaseReady ? (
              <div className="community-hero-cta-row">
                {!authUser ? (
                  <button
                    type="button"
                    disabled={authBusy}
                    onClick={() => void handleLogin()}
                    className="community-primary-btn"
                  >
                    {authBusy ? <Loader2 size={15} className="comm-spin" /> : <LogIn size={15} />}
                    <span>Join Community (Google Sign-In)</span>
                  </button>
                ) : !myProfile ? (
                  <button
                    type="button"
                    onClick={() => setShowProfileModal(true)}
                    className="community-primary-btn"
                  >
                    <UserCircle2 size={15} />
                    <span>प्रोफ़ाइल पूरी करें</span>
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={handleOpenComposer}
                    className="community-primary-btn"
                  >
                    <MessageSquarePlus size={15} />
                    <span>नई पोस्ट लिखें</span>
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => {
                    if (subRoute.kind !== 'hub') onNavigateCommunityHub();
                    setActiveTab('contributors');
                  }}
                  className="community-hero-ghost-btn"
                >
                  <Award size={15} color="#20BFA9" />
                  <span>Top Contributors</span>
                </button>
              </div>
            ) : (
              <div className="community-hero-cta-row">
                <button
                  type="button"
                  onClick={onGoHomeDeals}
                  className="community-primary-btn"
                >
                  <ShoppingBag size={15} />
                  <span>सभी डील्स देखें</span>
                </button>
                <button
                  type="button"
                  onClick={onOpenResources}
                  className="community-hero-ghost-btn"
                >
                  <span>हिंदी ब्लॉग पढ़ें</span>
                </button>
              </div>
            )}
          </div>

          {firebaseReady && (
            <div className="community-hero-actions">
              <div className="community-search-box">
                <Search size={18} color="#85819A" />
                <input
                  type="search"
                  className="community-search-input"
                  aria-label="Search community posts or @username"
                  placeholder="पोस्ट, विषय या @username खोजें..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                />
              </div>
            </div>
          )}
        </div>
      </section>

      <main className="community-container" style={{ flex: 1 }}>
        {bannerMessage && (
          <div className="community-alert-banner success" role="status">
            <span>{bannerMessage}</span>
            <button
              type="button"
              onClick={() => setBannerMessage(null)}
              aria-label="Dismiss notification"
              className="community-alert-dismiss"
            >
              <X size={16} />
            </button>
          </div>
        )}

        {errorMessage && (
          <div className="community-alert-banner error" role="alert">
            <span>{errorMessage}</span>
            <button
              type="button"
              onClick={() => setErrorMessage(null)}
              aria-label="Dismiss error"
              className="community-alert-dismiss"
            >
              <X size={16} />
            </button>
          </div>
        )}

        {!firebaseReady ? (
          <section
            className="community-card community-unavailable-card"
            aria-label="Community service status"
          >
            <div className="community-unavailable-icon" aria-hidden="true">
              <Users size={24} />
            </div>
            <h2 className="community-unavailable-title">
              कम्युनिटी सेवा अभी उपलब्ध नहीं है। कृपया कुछ समय बाद पुनः प्रयास करें।
            </h2>
            <p className="community-unavailable-desc">
              तब तक आप SAINIWALAA के मुख्य पोर्टल पर सत्यापित डील्स, हिंदी ब्लॉग और सरकारी काम से जुड़े अपडेट देख सकते हैं।
            </p>
            <div className="community-unavailable-actions">
              <button
                type="button"
                onClick={onGoHomeDeals}
                className="community-primary-btn"
              >
                <ShoppingBag size={15} />
                <span>सभी डील्स देखें</span>
              </button>
              <button
                type="button"
                onClick={onOpenResources}
                className="community-secondary-btn"
              >
                <span>हिंदी ब्लॉग</span>
              </button>
              <button
                type="button"
                onClick={onOpenSarkariKaam}
                className="community-secondary-btn"
              >
                <span>सरकारी काम</span>
              </button>
            </div>
          </section>
        ) : subRoute.kind === 'post' ? (
          <div style={{ padding: '18px 0 40px' }}>
            <CommunityPostDetailView
              postId={subRoute.postId}
              currentUid={authUser?.uid || null}
              currentProfile={myProfile}
              isAdmin={isAdmin}
              refreshNonce={detailRefreshNonce}
              onBackToCommunity={handleExplicitBackToHub}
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
              refreshNonce={detailRefreshNonce}
              onBackToCommunity={handleExplicitBackToHub}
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
            {hasUnfinishedDraft && authUser && myProfile && (
              <div className="community-draft-banner">
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px', minWidth: 0 }}>
                  <FileEdit size={18} color="#b45309" style={{ flexShrink: 0 }} />
                  <span style={{ fontSize: '0.86rem', fontWeight: 700, color: '#78350f' }}>
                    आपका एक अधूरा पोस्ट ड्राफ्ट सुरक्षित है। क्या आप इसे पूरा करके प्रकाशित करना चाहेंगे?
                  </span>
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexShrink: 0, flexWrap: 'wrap' }}>
                  <button
                    type="button"
                    onClick={handleOpenComposer}
                    className="community-primary-btn"
                    style={{ minHeight: '38px', padding: '6px 12px', fontSize: '0.8rem' }}
                  >
                    ड्राफ्ट खोलें
                  </button>
                  {!confirmDiscardDraft ? (
                    <button
                      type="button"
                      onClick={() => setConfirmDiscardDraft(true)}
                      className="community-secondary-btn"
                      style={{ minHeight: '38px', padding: '6px 10px', fontSize: '0.78rem' }}
                      aria-label="Discard saved draft"
                    >
                      <Trash2 size={14} />
                    </button>
                  ) : (
                    <>
                      <button
                        type="button"
                        onClick={() => {
                          discardPostDraft(null);
                          setHasUnfinishedDraft(false);
                          setConfirmDiscardDraft(false);
                        }}
                        className="community-inline-danger-btn confirm"
                      >
                        हटाएँ
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmDiscardDraft(false)}
                        className="community-secondary-btn"
                        style={{ minHeight: '34px', padding: '4px 10px', fontSize: '0.75rem' }}
                      >
                        रखें
                      </button>
                    </>
                  )}
                </div>
              </div>
            )}

            <nav
              className="community-tabs-strip"
              role="tablist"
              aria-label="Community sections"
            >
              {communityTabItems.map((tab, idx) => {
                const isSelected = activeTab === tab.id;
                return (
                  <button
                    key={tab.id}
                    ref={(el) => {
                      tabButtonRefs.current[idx] = el;
                    }}
                    type="button"
                    role="tab"
                    aria-selected={isSelected}
                    tabIndex={isSelected ? 0 : -1}
                    onKeyDown={(e) => handleTabKeyDown(e, idx)}
                    onClick={() => setActiveTab(tab.id)}
                    className={`community-tab-pill ${isSelected ? 'active' : ''}`}
                  >
                    {renderSectionIcon(tab.id)}
                    <span>{tab.label}</span>
                  </button>
                );
              })}
            </nav>

            <div className="community-layout-grid">
              <aside className="community-left-rail" aria-label="Category navigation">
                <div className="community-card community-left-nav-card">
                  <div className="community-left-nav-heading">
                    Explore Feed
                  </div>
                  <div
                    className="community-left-nav-list"
                    role="tablist"
                    aria-label="Community category navigation"
                  >
                    {communityTabItems.map((tab, idx) => {
                      const isSelected = activeTab === tab.id;
                      return (
                        <button
                          key={`rail_${tab.id}`}
                          ref={(el) => {
                            leftNavRefs.current[idx] = el;
                          }}
                          type="button"
                          role="tab"
                          aria-selected={isSelected}
                          tabIndex={isSelected ? 0 : -1}
                          onClick={() => setActiveTab(tab.id)}
                          onKeyDown={(e) => handleTabKeyDown(e, idx, 'rail')}
                          className={`community-left-nav-btn ${isSelected ? 'active' : ''}`}
                        >
                          {renderSectionIcon(tab.id)}
                          <span style={{ minWidth: 0, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                            {tab.label}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="community-card community-hub-promo-card">
                  <div style={{ display: 'flex', alignItems: 'center', gap: '7px', fontSize: '0.88rem', fontWeight: 800, color: '#5135C9', marginBottom: '6px' }}>
                    <Sparkles size={15} color="#6D4AFF" />
                    <span>SAINIWALAA Hub</span>
                  </div>
                  <p style={{ fontSize: '0.8rem', color: '#85819A', lineHeight: 1.55, marginBottom: '12px' }}>
                    {authUser && myProfile
                      ? `@${myProfile.username} के रूप में सक्रिय हैं। अपने अनुभव या सुझाव साझा करें!`
                      : 'डील्स, सरकारी फॉर्म टिप्स और टेक चर्चाओं से जुड़ने के लिए साइन-इन करें।'}
                  </p>
                  {!authUser ? (
                    <button
                      type="button"
                      disabled={authBusy}
                      onClick={() => void handleLogin()}
                      className="community-primary-btn"
                      style={{ width: '100%' }}
                    >
                      <LogIn size={15} />
                      <span>Join Community</span>
                    </button>
                  ) : !myProfile ? (
                    <button
                      type="button"
                      onClick={() => setShowProfileModal(true)}
                      className="community-primary-btn"
                      style={{ width: '100%' }}
                    >
                      <span>प्रोफ़ाइल पूरी करें</span>
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={handleOpenComposer}
                      className="community-primary-btn"
                      style={{ width: '100%' }}
                    >
                      <MessageSquarePlus size={15} />
                      <span>नई पोस्ट लिखें</span>
                    </button>
                  )}
                </div>
              </aside>

              <div className="community-feed-column">
                {activeTab !== 'admin' && (
                  <section className="community-quick-composer" aria-label="Quick post composer">
                    <div className="community-quick-composer-top">
                      <CommunityAvatar
                        name={myProfile?.displayName || authUser?.displayName || 'SAINIWALAA'}
                        avatarUrl={myProfile?.avatarUrl || authUser?.photoURL || ''}
                        size={44}
                      />
                      <button
                        type="button"
                        onClick={handleOpenComposer}
                        className="community-quick-composer-trigger"
                      >
                        क्या साझा करना चाहते हैं?
                      </button>
                      <button
                        type="button"
                        onClick={handleOpenComposer}
                        className="community-primary-btn community-quick-publish-btn"
                      >
                        <MessageSquarePlus size={15} />
                        <span>Publish</span>
                      </button>
                    </div>
                    <div className="community-quick-type-row">
                      <button
                        type="button"
                        onClick={() => openComposerWithCategory(undefined, true)}
                        className="community-quick-type-pill photo-pill"
                      >
                        <ImageIcon size={14} color="#0e7a6b" />
                        <span>Photo URL</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => openComposerWithCategory('shopping-deals')}
                        className="community-quick-type-pill"
                      >
                        <ShoppingBag size={14} color="#b45309" />
                        <span>Shopping &amp; Deals</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => openComposerWithCategory('sarkari-naukri')}
                        className="community-quick-type-pill"
                      >
                        <Landmark size={14} color="#0e7a6b" />
                        <span>Sarkari Kaam</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => openComposerWithCategory('gyan-tech')}
                        className="community-quick-type-pill"
                      >
                        <Cpu size={14} color="#5135C9" />
                        <span>Gyan &amp; Tech</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => openComposerWithCategory('questions-answers')}
                        className="community-quick-type-pill"
                      >
                        <HelpCircle size={14} color="#6D4AFF" />
                        <span>Questions &amp; Answers</span>
                      </button>
                    </div>
                  </section>
                )}

                {activeTab === 'admin' && isAdmin && authUser ? (
                  auxLoading ? (
                    <div className="community-card" style={{ textAlign: 'center', padding: '32px' }}>
                      <div style={{ display: 'inline-flex', alignItems: 'center', gap: '8px', fontWeight: 700, color: '#5A5572' }}>
                        <Loader2 size={18} className="comm-spin" />
                        <span>मॉडरेशन सूची लोड हो रही है...</span>
                      </div>
                    </div>
                  ) : auxError ? (
                    <div className="community-card community-error-card" role="alert">
                      <h2 style={{ fontSize: '1.05rem', fontWeight: 800, color: '#991b1b', marginBottom: '6px' }}>
                        मॉडरेशन सूची लोड नहीं हो सकी
                      </h2>
                      <p style={{ fontSize: '0.86rem', color: '#7f1d1d', marginBottom: '12px' }}>{auxError}</p>
                      <button
                        type="button"
                        onClick={() => setActiveTab('admin')}
                        className="community-secondary-btn"
                      >
                        <RefreshCw size={14} />
                        <span>पुनः प्रयास करें</span>
                      </button>
                    </div>
                  ) : (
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
                  )
                ) : activeTab === 'members' ? (
                  auxLoading && members.length === 0 ? (
                    <div className="community-card" style={{ textAlign: 'center', padding: '32px' }}>
                      <div style={{ display: 'inline-flex', alignItems: 'center', gap: '8px', fontWeight: 700, color: '#5A5572' }}>
                        <Loader2 size={18} className="comm-spin" />
                        <span>सदस्य सूची लोड हो रही है...</span>
                      </div>
                    </div>
                  ) : auxError && members.length === 0 ? (
                    <div className="community-card community-error-card" role="alert">
                      <h2 style={{ fontSize: '1.05rem', fontWeight: 800, color: '#991b1b', marginBottom: '6px' }}>
                        सदस्य सूची लोड नहीं हो सकी
                      </h2>
                      <p style={{ fontSize: '0.86rem', color: '#7f1d1d', marginBottom: '12px' }}>{auxError}</p>
                    </div>
                  ) : filteredMembers.length === 0 ? (
                    <div className="community-card community-empty-state" style={{ color: '#5A5572' }}>
                      {searchQuery.trim()
                        ? 'खोज से मेल खाती कोई सदस्य प्रोफ़ाइल नहीं मिली।'
                        : 'अभी कोई सदस्य प्रोफ़ाइल उपलब्ध नहीं है।'}
                    </div>
                  ) : (
                    <div className="community-members-grid">
                      {filteredMembers.map(member => (
                        <div key={member.uid} className="community-card community-member-card">
                          <a
                            href={getCommunityProfilePath(member.username)}
                            onClick={(e) => {
                              e.preventDefault();
                              onNavigateProfile(member.username);
                            }}
                            style={{ display: 'flex', alignItems: 'center', gap: '10px', minWidth: 0 }}
                          >
                            <CommunityAvatar
                              name={member.displayName}
                              avatarUrl={member.avatarUrl}
                              size={44}
                            />
                            <div style={{ minWidth: 0 }}>
                              <div style={{ fontWeight: 800, fontSize: '0.92rem', color: '#24213A' }}>
                                {member.displayName}
                              </div>
                              <div style={{ fontSize: '0.76rem', color: '#85819A' }}>
                                @{member.username}{member.city ? ` • ${member.city}` : ''}
                              </div>
                            </div>
                          </a>
                          {member.bio && (
                            <p style={{ fontSize: '0.82rem', color: '#85819A', lineHeight: 1.52 }}>
                              {member.bio.slice(0, 100)}
                            </p>
                          )}
                          <button
                            type="button"
                            onClick={() => onNavigateProfile(member.username)}
                            className="community-secondary-btn"
                            style={{ marginTop: 'auto', width: '100%' }}
                          >
                            प्रोफ़ाइल देखें
                          </button>
                        </div>
                      ))}
                    </div>
                  )
                ) : activeTab === 'contributors' ? (
                  auxLoading && contributorRanking.length === 0 ? (
                    <div className="community-card" role="status" aria-live="polite" style={{ textAlign: 'center', padding: '32px' }}>
                      <div style={{ display: 'inline-flex', alignItems: 'center', gap: '8px', fontWeight: 700, color: '#6D4AFF' }}>
                        <Loader2 size={18} className="comm-spin" />
                        <span>योगदानकर्ता सूची तैयार हो रही है…</span>
                      </div>
                    </div>
                  ) : auxError && contributorRanking.length === 0 ? (
                    <div className="community-card community-error-card" role="alert">
                      <h2 style={{ fontSize: '1.05rem', fontWeight: 800, color: '#991b1b', marginBottom: '6px' }}>
                        योगदानकर्ता सूची लोड नहीं हो सकी
                      </h2>
                      <p style={{ fontSize: '0.86rem', color: '#7f1d1d' }}>{auxError}</p>
                    </div>
                  ) : (
                    <div className="community-card">
                      <h2 style={{ fontSize: '1.08rem', fontWeight: 800, color: '#24213A', marginBottom: '4px' }}>
                        Top Community Contributors
                      </h2>
                      <p style={{ fontSize: '0.78rem', color: '#85819A', marginBottom: '14px' }}>
                        हाल की प्रकाशित चर्चाओं के आधार पर सक्रिय सदस्य
                      </p>
                      {contributorRanking.length === 0 ? (
                        <p style={{ color: '#85819A', fontSize: '0.88rem' }}>
                          प्रकाशित चर्चाएँ आने पर Top Contributors यहाँ दिखेंगे।
                        </p>
                      ) : (
                        <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                          {contributorRanking.map((c, idx) => (
                            <div key={c.uid} className="community-contributor-row">
                              <a
                                href={getCommunityProfilePath(c.username)}
                                onClick={(e) => {
                                  e.preventDefault();
                                  onNavigateProfile(c.username);
                                }}
                                style={{ display: 'flex', alignItems: 'center', gap: '10px', minWidth: 0 }}
                              >
                                <span className={`community-rank-badge ${idx < 3 ? 'top' : ''}`}>
                                  #{idx + 1}
                                </span>
                                <CommunityAvatar name={c.displayName} avatarUrl={c.avatarUrl} size={36} />
                                <div style={{ minWidth: 0 }}>
                                  <div style={{ fontWeight: 800, fontSize: '0.88rem', color: '#24213A' }}>
                                    {c.displayName}
                                  </div>
                                  <div style={{ fontSize: '0.75rem', color: '#85819A' }}>@{c.username}</div>
                                </div>
                              </a>
                              <span className="community-count-pill">
                                {c.posts} Posts
                              </span>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  )
                ) : activeTab === 'my-posts' ? (
                  auxLoading && myPosts.length === 0 ? (
                    <div className="community-card" style={{ textAlign: 'center', padding: '32px' }}>
                      <div style={{ display: 'inline-flex', alignItems: 'center', gap: '8px', fontWeight: 700, color: '#5A5572' }}>
                        <Loader2 size={18} className="comm-spin" />
                        <span>आपकी पोस्ट लोड हो रही हैं...</span>
                      </div>
                    </div>
                  ) : auxError && myPosts.length === 0 ? (
                    <div className="community-card community-error-card" role="alert">
                      <h2 style={{ fontSize: '1.05rem', fontWeight: 800, color: '#991b1b', marginBottom: '6px' }}>
                        आपकी पोस्ट लोड नहीं हो सकीं
                      </h2>
                      <p style={{ fontSize: '0.86rem', color: '#7f1d1d' }}>{auxError}</p>
                    </div>
                  ) : myPosts.length === 0 ? (
                    <div className="community-card community-empty-state">
                      <h2 style={{ fontSize: '1.08rem', fontWeight: 800, color: '#24213A', marginBottom: '6px' }}>
                        आपने अभी तक कोई चर्चा प्रकाशित नहीं की है।
                      </h2>
                      <p style={{ fontSize: '0.86rem', color: '#85819A', marginBottom: '14px' }}>
                        {myProfile
                          ? 'आप अपनी पहली उपयोगी चर्चा अभी शुरू कर सकते हैं।'
                          : 'कम्युनिटी में भाग लेने के लिए पहले अपनी प्रोफ़ाइल पूरी करें।'}
                      </p>
                      <button
                        type="button"
                        onClick={myProfile ? handleOpenComposer : () => setShowProfileModal(true)}
                        className="community-primary-btn"
                      >
                        <MessageSquarePlus size={15} />
                        <span>{myProfile ? 'पहली चर्चा लिखें' : 'प्रोफ़ाइल पूरी करें'}</span>
                      </button>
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
                  <div className="community-card" style={{ textAlign: 'center', padding: '32px' }}>
                    <div style={{ display: 'inline-flex', alignItems: 'center', gap: '8px', fontWeight: 700, color: '#5A5572' }}>
                      <Loader2 size={18} className="comm-spin" />
                      <span>चर्चाएँ लोड हो रही हैं...</span>
                    </div>
                  </div>
                ) : feedError && posts.length === 0 ? (
                  <div className="community-card community-error-card" role="alert">
                    <h2 style={{ fontSize: '1.08rem', fontWeight: 800, color: '#991b1b', marginBottom: '6px' }}>
                      चर्चाएँ लोड नहीं हो सकीं
                    </h2>
                    <p style={{ fontSize: '0.88rem', color: '#7f1d1d', marginBottom: '14px' }}>
                      {feedError}
                    </p>
                    <button
                      type="button"
                      onClick={() => void loadFeed(true, true)}
                      className="community-secondary-btn"
                    >
                      <RefreshCw size={14} />
                      <span>पुनः प्रयास करें</span>
                    </button>
                  </div>
                ) : filteredPosts.length === 0 ? (
                  <div className="community-card community-empty-state">
                    <h2 style={{ fontSize: '1.12rem', fontWeight: 800, marginBottom: '6px', color: '#24213A' }}>
                      {activeTab === 'following'
                        ? 'Following फ़ीड में अभी कोई चर्चा नहीं है।'
                        : searchQuery.trim()
                          ? 'खोज से मेल खाती कोई चर्चा नहीं मिली।'
                          : 'इस श्रेणी में अभी कोई चर्चा उपलब्ध नहीं है।'}
                    </h2>
                    <p style={{ fontSize: '0.88rem', color: '#5A5572', marginBottom: '16px', maxWidth: '480px', marginLeft: 'auto', marginRight: 'auto' }}>
                      {activeTab === 'following'
                        ? authUser
                          ? 'जिन सदस्यों को आप Follow करेंगे, उनकी चर्चाएँ यहाँ दिखाई देंगी।'
                          : 'Following फ़ीड देखने के लिए कृपया Google Sign-In करें।'
                        : searchQuery.trim()
                          ? 'कृपया कोई अन्य शब्द या @username खोजें, या खोज साफ़ करें।'
                          : !authUser
                            ? 'चर्चा शुरू करने या टिप्पणी करने के लिए Google Sign-In करें।'
                            : !myProfile
                              ? 'कम्युनिटी में भाग लेने के लिए पहले अपनी प्रोफ़ाइल पूरी करें।'
                              : 'आप इस विषय पर पहली चर्चा शुरू कर सकते हैं।'}
                    </p>
                    {searchQuery.trim() ? (
                      <button
                        type="button"
                        onClick={() => setSearchQuery('')}
                        className="community-secondary-btn"
                      >
                        खोज साफ़ करें
                      </button>
                    ) : activeTab === 'following' ? (
                      !authUser ? (
                        <button
                          type="button"
                          onClick={() => void handleLogin()}
                          className="community-primary-btn"
                        >
                          <LogIn size={15} />
                          <span>Google Sign-In करें</span>
                        </button>
                      ) : !myProfile ? (
                        <button
                          type="button"
                          onClick={() => setShowProfileModal(true)}
                          className="community-primary-btn"
                        >
                          <span>प्रोफ़ाइल पूरी करें</span>
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={() => setActiveTab('members')}
                          className="community-secondary-btn"
                        >
                          <Users size={15} />
                          <span>सदस्य देखें</span>
                        </button>
                      )
                    ) : !authUser ? (
                      <button
                        type="button"
                        onClick={() => void handleLogin()}
                        className="community-primary-btn"
                      >
                        <LogIn size={15} />
                        <span>Google Sign-In करें</span>
                      </button>
                    ) : !myProfile ? (
                      <button
                        type="button"
                        onClick={() => setShowProfileModal(true)}
                        className="community-primary-btn"
                      >
                        <span>प्रोफ़ाइल पूरी करें</span>
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={handleOpenComposer}
                        className="community-primary-btn"
                      >
                        <MessageSquarePlus size={15} />
                        <span>नई चर्चा शुरू करें</span>
                      </button>
                    )}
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
                          {loadingPosts ? 'और चर्चाएँ लाई जा रही हैं…' : 'और चर्चाएँ देखें'}
                        </button>
                      </div>
                    )}
                  </>
                )}
              </div>

              <aside className="community-right-rail" aria-label="Account, trending and guidelines">
                <div className="community-card community-account-card">
                  <h2 className="community-account-card-header">
                    <UserCircle2 size={18} color="#6D4AFF" />
                    <span>मेरा कम्युनिटी अकाउंट</span>
                  </h2>
                  {!authResolved ? (
                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '0.84rem', color: '#85819A', padding: '6px 0' }}>
                      <Loader2 size={16} className="comm-spin" />
                      <span>अकाउंट सेशन बहाल हो रहा है...</span>
                    </div>
                  ) : authUser && myProfile ? (
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '11px' }}>
                        <CommunityAvatar
                          name={myProfile.displayName}
                          avatarUrl={myProfile.avatarUrl}
                          size={44}
                        />
                        <div style={{ minWidth: 0 }}>
                          <div style={{ fontWeight: 800, fontSize: '0.94rem', color: '#24213A' }}>
                            {myProfile.displayName}
                          </div>
                          <div style={{ fontSize: '0.78rem', color: '#85819A', fontWeight: 600 }}>
                            @{myProfile.username}
                          </div>
                        </div>
                      </div>
                      {isAdmin && (
                        <div className="community-admin-session-box">
                          <ShieldCheck size={15} color="#158F7E" />
                          <span>Verified Admin Session सक्रिय है</span>
                        </div>
                      )}
                      <div className="community-account-actions">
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
                        <button
                          type="button"
                          disabled={authBusy}
                          onClick={() => void handleLogout()}
                          className="community-secondary-btn community-logout-card-btn"
                        >
                          {authBusy ? <Loader2 size={15} className="comm-spin" /> : <LogOut size={15} />}
                          <span>लॉगआउट</span>
                        </button>
                      </div>
                    </div>
                  ) : authUser ? (
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                        <CommunityAvatar
                          name={authUser.displayName || 'Member'}
                          avatarUrl={authUser.photoURL || ''}
                          size={40}
                        />
                        <div style={{ minWidth: 0 }}>
                          <div style={{ fontWeight: 700, fontSize: '0.9rem', color: '#24213A', overflowWrap: 'anywhere' }}>
                            {authUser.displayName || 'Google अकाउंट'}
                          </div>
                          <div style={{ fontSize: '0.75rem', color: '#85819A' }}>
                            साइन-इन सक्रिय
                          </div>
                        </div>
                      </div>
                      <p style={{ fontSize: '0.84rem', color: '#24213A', lineHeight: 1.55, fontWeight: 600 }}>
                        कम्युनिटी में भाग लेने के लिए पहले अपनी प्रोफ़ाइल पूरी करें।
                      </p>
                      <div className="community-account-actions">
                        <button
                          type="button"
                          onClick={() => setShowProfileModal(true)}
                          className="community-primary-btn"
                          style={{ flex: 1 }}
                        >
                          प्रोफ़ाइल पूरी करें
                        </button>
                        <button
                          type="button"
                          disabled={authBusy}
                          onClick={() => void handleLogout()}
                          className="community-secondary-btn community-logout-card-btn"
                        >
                          {authBusy ? <Loader2 size={15} className="comm-spin" /> : <LogOut size={15} />}
                          <span>लॉगआउट</span>
                        </button>
                      </div>
                    </div>
                  ) : (
                    <>
                      <p style={{ fontSize: '0.84rem', color: '#85819A', marginBottom: '12px', lineHeight: 1.55 }}>
                        चर्चा में भाग लेने, पोस्ट लिखने और सदस्यों को Follow करने के लिए Google से साइन-इन करें।
                      </p>
                      <button
                        type="button"
                        disabled={authBusy}
                        onClick={() => void handleLogin()}
                        className="community-primary-btn"
                        style={{ width: '100%' }}
                      >
                        {authBusy ? <Loader2 size={15} className="comm-spin" /> : <LogIn size={15} />}
                        <span>{authBusy ? 'साइन-इन जारी...' : 'Google Sign-In'}</span>
                      </button>
                    </>
                  )}
                </div>

                {/* Trending Discussions Widget — shown only when real discussions are loaded */}
                {trendingDiscussions.length > 0 && (
                  <div className="community-card community-trending-widget">
                    <div className="community-sidebar-heading">
                      <span style={{ display: 'inline-flex', alignItems: 'center', gap: '7px' }}>
                        <TrendingUp size={17} color="#6D4AFF" />
                        <span>Trending Discussions</span>
                      </span>
                      <Flame size={15} color="#20BFA9" />
                    </div>
                    <div className="community-trending-list">
                      {trendingDiscussions.map(item => {
                        const likes = postStatsMap[item.id]?.likesCount ?? item.likesCount ?? 0;
                        return (
                          <button
                            key={`trend_${item.id}`}
                            type="button"
                            onClick={() => onNavigatePost(item.id)}
                            className="community-trending-link"
                          >
                            <span className="community-trending-title">{item.title}</span>
                            <span className="community-trending-meta">
                              <span>@{item.authorUsername}</span>
                              <span>&bull;</span>
                              <span style={{ display: 'inline-flex', alignItems: 'center', gap: '3px', color: '#d41c4e' }}>
                                <Heart size={11} />
                                {likes}
                              </span>
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}

                {/* Top Contributors Widget — hidden when viewing the full Top Contributors tab or when empty */}
                {activeTab !== 'contributors' && contributorRanking.length > 0 && (
                  <div className="community-card">
                    <div className="community-sidebar-heading">
                      <span style={{ display: 'inline-flex', alignItems: 'center', gap: '7px' }}>
                        <Award size={17} color="#6D4AFF" />
                        <span>Top Contributors</span>
                      </span>
                      <button
                        type="button"
                        onClick={() => setActiveTab('contributors')}
                        style={{ fontSize: '0.76rem', fontWeight: 700, color: '#5135C9', minHeight: '44px', padding: '0 8px' }}
                      >
                        सभी देखें
                      </button>
                    </div>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                      {contributorRanking.slice(0, 5).map((c, idx) => (
                        <a
                          key={`side_contrib_${c.uid}`}
                          href={getCommunityProfilePath(c.username)}
                          onClick={(e) => {
                            e.preventDefault();
                            onNavigateProfile(c.username);
                          }}
                          className="community-sidebar-contributor"
                        >
                          <span style={{ display: 'inline-flex', alignItems: 'center', gap: '8px', minWidth: 0 }}>
                            <span className={`community-rank-badge ${idx === 0 ? 'top' : ''}`}>
                              #{idx + 1}
                            </span>
                            <CommunityAvatar name={c.displayName} avatarUrl={c.avatarUrl} size={30} />
                            <span style={{ fontSize: '0.82rem', fontWeight: 700, color: '#24213A', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                              @{c.username}
                            </span>
                          </span>
                          <span className="community-count-pill">
                            {c.posts}
                          </span>
                        </a>
                      ))}
                    </div>
                  </div>
                )}

                <div className="community-card community-guidelines-card">
                  <div className="community-guidelines-header">
                    <ShieldCheck size={18} color="#20BFA9" />
                    <h3 style={{ fontSize: '0.94rem', fontWeight: 800, color: '#FFFFFF' }}>
                      कम्युनिटी दिशानिर्देश
                    </h3>
                  </div>
                  <ul className="community-guidelines-list">
                    <li>
                      <span className="community-guideline-icon-badge" aria-hidden="true">
                        <CheckCircle2 size={14} color="#20BFA9" />
                      </span>
                      <span>सभी सदस्यों के साथ सम्मानजनक और सकारात्मक भाषा में संवाद करें।</span>
                    </li>
                    <li>
                      <span className="community-guideline-icon-badge" aria-hidden="true">
                        <CheckCircle2 size={14} color="#6D4AFF" />
                      </span>
                      <span>सत्यापित डील, उपयोगी अनुभव और सही सरकारी जानकारी ही साझा करें।</span>
                    </li>
                    <li>
                      <span className="community-guideline-icon-badge" aria-hidden="true">
                        <AlertTriangle size={14} color="#b4233d" />
                      </span>
                      <span>स्पैम, फर्जी लिंक या भ्रामक प्रचार साझा करने की अनुमति नहीं है।</span>
                    </li>
                    <li>
                      <span className="community-guideline-icon-badge" aria-hidden="true">
                        <Lock size={14} color="#5135C9" />
                      </span>
                      <span>केवल सुरक्षित <code>https://</code> लिंक जोड़ें और निजी जानकारी सार्वजनिक न करें।</span>
                    </li>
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
          initialCategory={composerInitialCategory}
          focusImages={composerFocusImages}
          onClose={() => {
            setShowPostModal(false);
            setEditingPost(null);
            setComposerFocusImages(false);
          }}
          onSaved={(saved, isEdit) => {
            setShowPostModal(false);
            setEditingPost(null);
            setComposerFocusImages(false);
            setHasUnfinishedDraft(false);
            feedCacheRef.current.clear();
            contributorCacheRef.current = null;
            setDetailRefreshNonce(n => n + 1);

            if (isEdit) {
              setPosts(prev => {
                if (saved.status !== 'approved') {
                  return prev.filter(p => p.id !== saved.id);
                }
                const exists = prev.some(p => p.id === saved.id);
                return exists ? prev.map(p => (p.id === saved.id ? saved : p)) : [saved, ...prev];
              });
              setBannerMessage(
                saved.status === 'approved'
                  ? 'आपकी संपादित पोस्ट सफलतापूर्वक अपडेट हो गई है!'
                  : 'आपका संपादन सुरक्षित रूप से सेव हो गया है।'
              );
            } else {
              if (activeTab === 'all' || activeTab === saved.category) {
                setPosts(prev => [saved, ...prev.filter(p => p.id !== saved.id)]);
              }
              setPostStatsMap(prev => ({
                ...prev,
                [saved.id]: {
                  likesCount: saved.likesCount ?? 0,
                  commentsCount: 0,
                  isLikedByMe: false
                }
              }));
              setBannerMessage(
                'बधाई हो! आपकी नई चर्चा सफलतापूर्वक प्रकाशित हो गई है।'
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
