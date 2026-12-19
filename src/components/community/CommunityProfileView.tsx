import React, { useEffect, useMemo, useState } from 'react';
import { ArrowLeft, Edit3, ExternalLink, MapPin, UserCheck, UserPlus, Users } from 'lucide-react';
import {
  CommunityFollow,
  CommunityPost,
  CommunityPostStats,
  CommunityUserFollowStats,
  CommunityUserProfile
} from '../../types/community';
import {
  fetchApprovedPostsByAuthor,
  fetchFollowers,
  fetchFollowing,
  fetchPostStatsBatch,
  fetchUserFollowStats,
  fetchUserProfileByUsername,
  toggleFollowUser,
  togglePostLike
} from '../../services/communityService';
import {
  getLocalOnlySocialAccountIds,
  getSocialAccountDedupeKey,
  isAllowedGitHubAvatarUrl,
  isWhatsAppPhoneUrl,
  maskWhatsAppDisplayLabel
} from '../../services/socialAccountsService';
import {
  fetchSocialAccountsFromFirestore,
  mergeSocialAccountsSources
} from '../../services/socialAccountsFirestore';
import { SITE_ORIGIN } from '../../utils/urlUtils';
import { CommunityAvatar } from './CommunityAvatar';
import { CommunityPostCard } from './CommunityPostCard';
import { CommunityShareBar } from './CommunityShareBar';
import { SOCIAL_PLATFORMS, SocialBrandIcon } from './SocialBrandIcon';

interface CommunityProfileViewProps {
  username: string;
  currentUid: string | null;
  currentProfile: CommunityUserProfile | null;
  isAdmin: boolean;
  onBackToCommunity: () => void;
  onOpenPost: (postId: string) => void;
  onOpenProfile: (username: string) => void;
  onEditOwnProfile: () => void;
  onEditPost?: (post: CommunityPost) => void;
  onRequireLogin: () => void;
  refreshNonce?: number;
  onProfileLoadedForSeo: (
    profile: CommunityUserProfile | null,
    approvedPostsCount: number,
    isLoading: boolean
  ) => void;
}

export const CommunityProfileView: React.FC<CommunityProfileViewProps> = ({
  username,
  currentUid,
  currentProfile,
  isAdmin,
  onBackToCommunity,
  onOpenPost,
  onOpenProfile,
  onEditOwnProfile,
  onEditPost,
  onRequireLogin,
  refreshNonce = 0,
  onProfileLoadedForSeo
}) => {
  const [profile, setProfile] = useState<CommunityUserProfile | null>(null);
  const [posts, setPosts] = useState<CommunityPost[]>([]);
  const [postStatsMap, setPostStatsMap] = useState<Record<string, CommunityPostStats>>({});
  const [followStats, setFollowStats] = useState<CommunityUserFollowStats>({
    followersCount: 0,
    followingCount: 0,
    isFollowing: false
  });
  const [followersList, setFollowersList] = useState<CommunityFollow[] | null>(null);
  const [followingList, setFollowingList] = useState<CommunityFollow[] | null>(null);
  const [loading, setLoading] = useState(true);
  const [followBusy, setFollowBusy] = useState(false);
  const [followAuthNotice, setFollowAuthNotice] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [brokenSocialAvatars, setBrokenSocialAvatars] = useState<Record<string, boolean>>({});
  const [firestoreSocialAccounts, setFirestoreSocialAccounts] = useState<
    CommunityUserProfile['socialAccounts']
  >([]);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      setLoading(true);
      setError(null);
      setFollowAuthNotice(null);
      setFollowersList(null);
      setFollowingList(null);
      onProfileLoadedForSeo(null, 0, true);
      try {
        const loadedProfile = await fetchUserProfileByUsername(username);
        if (cancelled) return;
        setProfile(loadedProfile);
        if (!loadedProfile) {
          setPosts([]);
          setPostStatsMap({});
          onProfileLoadedForSeo(null, 0, false);
          setLoading(false);
          return;
        }
        const [authorPosts, fStats, socialRes] = await Promise.all([
          fetchApprovedPostsByAuthor(loadedProfile.uid, 20),
          fetchUserFollowStats(loadedProfile.uid, currentUid),
          fetchSocialAccountsFromFirestore(loadedProfile.uid)
        ]);
        if (cancelled) return;
        setPosts(authorPosts);
        setFollowStats(fStats);
        setFirestoreSocialAccounts(socialRes.ok ? socialRes.accounts : []);
        onProfileLoadedForSeo(loadedProfile, authorPosts.length, false);

        const statsBatch = await fetchPostStatsBatch(authorPosts, currentUid);
        if (!cancelled) {
          setPostStatsMap(statsBatch);
        }
      } catch (err) {
        if (!cancelled) {
          setError(err instanceof Error ? err.message : 'प्रोफ़ाइल लोड नहीं हो सकी।');
          onProfileLoadedForSeo(null, 0, false);
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [username, currentUid, refreshNonce]);

  const handleToggleFollow = async () => {
    if (!profile) return;
    if (!currentUid || !currentProfile) {
      setFollowAuthNotice('सदस्यों को Follow करने और Follow सूची देखने के लिए Google Sign-In आवश्यक है।');
      onRequireLogin();
      return;
    }
    setFollowBusy(true);
    setError(null);
    setFollowAuthNotice(null);
    try {
      const nowFollowing = await toggleFollowUser(currentProfile, profile);
      setFollowStats(prev => ({
        ...prev,
        isFollowing: nowFollowing,
        followersCount: Math.max(0, prev.followersCount + (nowFollowing ? 1 : -1))
      }));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Follow अपडेट नहीं हो सका।');
    } finally {
      setFollowBusy(false);
    }
  };

  const handleToggleLike = async (postId: string) => {
    if (!currentUid) {
      onRequireLogin();
      return;
    }
    try {
      const liked = await togglePostLike(postId, currentUid);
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
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Like अपडेट नहीं हो सका।');
    }
  };

  const handleShowFollowers = async () => {
    if (!profile) return;
    if (!currentUid) {
      setFollowersList(null);
      setFollowingList(null);
      setFollowAuthNotice('Followers संख्या और सूची देखने के लिए कृपया Google Sign-In करें।');
      onRequireLogin();
      return;
    }
    if (followersList) {
      setFollowersList(null);
      return;
    }
    try {
      const res = await fetchFollowers(profile.uid, 40);
      if (res.requiresAuth) {
        setFollowAuthNotice(res.error || 'Followers सूची देखने के लिए Google Sign-In आवश्यक है।');
        onRequireLogin();
        return;
      }
      setFollowAuthNotice(null);
      setFollowingList(null);
      setFollowersList(res.items);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Followers सूची लोड नहीं हो सकी।');
    }
  };

  const handleShowFollowing = async () => {
    if (!profile) return;
    if (!currentUid) {
      setFollowersList(null);
      setFollowingList(null);
      setFollowAuthNotice('Following संख्या और सूची देखने के लिए कृपया Google Sign-In करें।');
      onRequireLogin();
      return;
    }
    if (followingList) {
      setFollowingList(null);
      return;
    }
    try {
      const res = await fetchFollowing(profile.uid, 40);
      if (res.requiresAuth) {
        setFollowAuthNotice(res.error || 'Following सूची देखने के लिए Google Sign-In आवश्यक है।');
        onRequireLogin();
        return;
      }
      setFollowAuthNotice(null);
      setFollowersList(null);
      setFollowingList(res.items);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Following सूची लोड नहीं हो सकी।');
    }
  };

  const isOwnProfile = Boolean(currentUid && profile && currentUid === profile.uid);
  const showFollowSignInState = !currentUid || Boolean(followStats.requiresAuth);

  const socialMerge = useMemo(() => {
    if (!profile) {
      return { merged: [], syncedKeys: new Set<string>(), localOnlyPending: [] };
    }
    const combinedFirestore = [
      ...(Array.isArray(firestoreSocialAccounts) ? firestoreSocialAccounts : []),
      ...(Array.isArray(profile.socialAccounts) ? profile.socialAccounts : [])
    ];
    return mergeSocialAccountsSources({
      uid: profile.uid,
      firestoreAccounts: combinedFirestore,
      legacySocialLinks: profile.socialLinks,
      isCurrentOwner: isOwnProfile
    });
  }, [firestoreSocialAccounts, isOwnProfile, profile, refreshNonce]);

  const visibleSocialAccounts = socialMerge.merged;

  const localOnlySocialIds = useMemo(() => {
    if (!isOwnProfile) return new Set<string>();
    const ids = new Set<string>();
    for (const acc of visibleSocialAccounts) {
      const key = getSocialAccountDedupeKey(acc.platform, acc.profileUrl, acc.username);
      if (!socialMerge.syncedKeys.has(key)) {
        ids.add(acc.id);
      }
    }
    if (ids.size === 0 && (!firestoreSocialAccounts || firestoreSocialAccounts.length === 0) && !profile?.socialAccounts?.length) {
      return getLocalOnlySocialAccountIds(visibleSocialAccounts);
    }
    return ids;
  }, [firestoreSocialAccounts, isOwnProfile, profile?.socialAccounts?.length, socialMerge.syncedKeys, visibleSocialAccounts]);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
      <div>
        <button type="button" onClick={onBackToCommunity} className="community-secondary-btn">
          <ArrowLeft size={15} />
          <span>Community Hub पर लौटें</span>
        </button>
      </div>

      {error && (
        <div
          className="community-card"
          style={{ backgroundColor: '#fee2e2', borderColor: '#fca5a5', color: '#991b1b', fontWeight: 700, fontSize: '0.88rem' }}
        >
          {error}
        </div>
      )}

      {loading ? (
        <div className="community-card" style={{ textAlign: 'center', padding: '32px' }}>
          प्रोफ़ाइल लोड हो रही है...
        </div>
      ) : !profile ? (
        <div className="community-card" style={{ textAlign: 'center', padding: '32px' }}>
          <h1 style={{ fontSize: '1.25rem', fontWeight: 800, marginBottom: '8px' }}>
            {error ? 'प्रोफ़ाइल लोड करने में त्रुटि' : 'सदस्य प्रोफ़ाइल नहीं मिली'}
          </h1>
          <p style={{ color: '#85819A', fontSize: '0.9rem' }}>
            {error ? error : `@${username} नाम से कोई सक्रिय प्रोफ़ाइल नहीं मिली।`}
          </p>
        </div>
      ) : (
        <>
          <section className="community-card community-profile-card" aria-label="Member public profile">
            <div className="community-profile-banner" aria-hidden="true" />
            <div className="community-profile-body">
              <div className="community-profile-header">
                <div className="community-profile-identity">
                  <CommunityAvatar
                    name={profile.displayName}
                    avatarUrl={profile.avatarUrl}
                    size={68}
                  />
                  <div style={{ minWidth: 0 }}>
                    <h1 style={{ fontSize: 'clamp(1.18rem, 2.5vw, 1.42rem)', fontWeight: 800, color: '#24213A', overflowWrap: 'anywhere' }}>
                      {profile.displayName}
                    </h1>
                    <div style={{ fontSize: '0.88rem', color: '#6D4AFF', fontWeight: 700, overflowWrap: 'anywhere' }}>
                      @{profile.username}
                    </div>
                    {profile.city && (
                      <div style={{ display: 'inline-flex', alignItems: 'center', gap: '4px', fontSize: '0.8rem', color: '#85819A', marginTop: '3px' }}>
                        <MapPin size={13} color="#20BFA9" />
                        <span>{profile.city}</span>
                      </div>
                    )}
                  </div>
                </div>

                <div className="community-profile-actions">
                  {isOwnProfile ? (
                    <button type="button" onClick={onEditOwnProfile} className="community-secondary-btn">
                      <Edit3 size={14} />
                      <span>Edit Profile</span>
                    </button>
                  ) : (
                    <button
                      type="button"
                      disabled={followBusy}
                      onClick={handleToggleFollow}
                      className="community-primary-btn"
                    >
                      {followStats.isFollowing ? <UserCheck size={15} /> : <UserPlus size={15} />}
                      <span>{followStats.isFollowing ? 'Following' : 'Follow'}</span>
                    </button>
                  )}
                </div>
              </div>

              {profile.bio && (
                <p style={{ marginTop: '14px', fontSize: '0.94rem', color: '#24213A', lineHeight: 1.65, overflowWrap: 'anywhere', maxWidth: '68ch' }}>
                  {profile.bio}
                </p>
              )}

              <div className="community-profile-stats-row">
                <button type="button" onClick={handleShowFollowers} className="community-icon-btn">
                  <Users size={14} />
                  <span>
                    {showFollowSignInState ? (
                      'Followers (Sign-In आवश्यक)'
                    ) : (
                      <><strong>{followStats.followersCount}</strong> Followers</>
                    )}
                  </span>
                </button>
                <button type="button" onClick={handleShowFollowing} className="community-icon-btn">
                  <span>
                    {showFollowSignInState ? (
                      'Following (Sign-In आवश्यक)'
                    ) : (
                      <><strong>{followStats.followingCount}</strong> Following</>
                    )}
                  </span>
                </button>
                <span className="community-icon-btn">
                  <span><strong>{posts.length}</strong> Approved Posts</span>
                </span>
              </div>

              {(showFollowSignInState || followAuthNotice) && (
                <div
                  style={{
                    marginTop: '12px',
                    padding: '10px 12px',
                    backgroundColor: '#F4F1FA',
                    border: '1px solid #EAE6F2',
                    borderRadius: '10px',
                    display: 'flex',
                    flexWrap: 'wrap',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: '10px'
                  }}
                >
                  <span style={{ fontSize: '0.82rem', color: '#24213A', fontWeight: 600 }}>
                    {followAuthNotice || 'Followers/Following संख्या और सूची देखने के लिए Google Sign-In आवश्यक है।'}
                  </span>
                  <button type="button" onClick={onRequireLogin} className="community-secondary-btn">
                    Google Sign-In करें
                  </button>
                </div>
              )}

              <div style={{ marginTop: '12px' }}>
                <CommunityShareBar
                  url={`${SITE_ORIGIN}/community/@${profile.username}`}
                  title={`${profile.displayName} (@${profile.username})`}
                  excerpt={profile.bio || `${posts.length} Approved Discussions`}
                />
              </div>

              {visibleSocialAccounts.length > 0 && (
                <div className="community-public-social-grid" aria-label="Connected social media profiles">
                  {visibleSocialAccounts.map((acc) => {
                    const meta = SOCIAL_PLATFORMS[acc.platform];
                    const isUnconsentedWa =
                      acc.platform === 'whatsapp' &&
                      isWhatsAppPhoneUrl(acc.profileUrl) &&
                      !acc.whatsappPhoneConsent;
                    if (isUnconsentedWa) return null;
                    const hasVerifiedAvatar =
                      acc.discoveryStatus === 'verified' &&
                      Boolean(acc.avatarUrl) &&
                      isAllowedGitHubAvatarUrl(acc.avatarUrl) &&
                      !brokenSocialAvatars[acc.id];
                    const isLocalOnly = localOnlySocialIds.has(acc.id);
                    const displayHandle =
                      acc.platform === 'whatsapp' && acc.whatsappPhoneConsent
                        ? maskWhatsAppDisplayLabel(acc.profileUrl, true)
                        : acc.username.startsWith('@') || acc.platform === 'website'
                          ? acc.username
                          : `@${acc.username}`;
                    return (
                      <a
                        key={acc.id}
                        href={acc.profileUrl}
                        target="_blank"
                        rel="noopener noreferrer ugc"
                        className="community-public-social-card"
                      >
                        <span
                          className="community-public-social-icon"
                          style={{
                            backgroundColor: meta.softBg,
                            borderColor: meta.borderColor
                          }}
                        >
                          {hasVerifiedAvatar ? (
                            <img
                              src={acc.avatarUrl}
                              alt={acc.displayName || acc.username}
                              className="community-social-preview-avatar-img"
                              referrerPolicy="no-referrer"
                              onError={() =>
                                setBrokenSocialAvatars(prev => ({ ...prev, [acc.id]: true }))
                              }
                            />
                          ) : (
                            <SocialBrandIcon platform={acc.platform} size={18} />
                          )}
                        </span>
                        <span className="community-public-social-meta">
                          <span className="community-public-social-label">
                            <span>{meta.shortLabel}</span>
                            {acc.discoveryStatus === 'verified' && (
                              <span className="community-social-status-pill is-info">
                                Public handle found (GitHub API)
                              </span>
                            )}
                            {isLocalOnly && (
                              <span className="community-local-only-pill">
                                Local only — not yet public
                              </span>
                            )}
                          </span>
                          <span className="community-public-social-handle">
                            {acc.displayName ? `${acc.displayName} · ` : ''}
                            {displayHandle}
                          </span>
                        </span>
                        <ExternalLink size={13} color="#85819A" aria-hidden="true" />
                      </a>
                    );
                  })}
                </div>
              )}

              {followersList && (
                <div style={{ marginTop: '14px', padding: '12px', backgroundColor: '#F4F1FA', borderRadius: '12px', border: '1px solid #EAE6F2' }}>
                  <div style={{ fontWeight: 800, fontSize: '0.84rem', marginBottom: '8px', color: '#24213A' }}>Followers</div>
                  {followersList.length === 0 ? (
                    <p style={{ fontSize: '0.82rem', color: '#85819A' }}>अभी कोई Follower नहीं है।</p>
                  ) : (
                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
                      {followersList.map(f => (
                        <button
                          key={f.id}
                          type="button"
                          onClick={() => onOpenProfile(f.followerUsername)}
                          className="community-social-chip"
                        >
                          {f.followerDisplayName} (@{f.followerUsername})
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              )}

              {followingList && (
                <div style={{ marginTop: '14px', padding: '12px', backgroundColor: '#F4F1FA', borderRadius: '12px', border: '1px solid #EAE6F2' }}>
                  <div style={{ fontWeight: 800, fontSize: '0.84rem', marginBottom: '8px', color: '#24213A' }}>Following</div>
                  {followingList.length === 0 ? (
                    <p style={{ fontSize: '0.82rem', color: '#85819A' }}>अभी किसी को Follow नहीं किया है।</p>
                  ) : (
                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
                      {followingList.map(f => (
                        <button
                          key={f.id}
                          type="button"
                          onClick={() => onOpenProfile(f.targetUsername)}
                          className="community-social-chip"
                        >
                          {f.targetDisplayName} (@{f.targetUsername})
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </div>
          </section>

          <h2 style={{ fontSize: '1.08rem', fontWeight: 800, color: '#24213A' }}>
            @{profile.username} की प्रकाशित पोस्ट ({posts.length})
          </h2>

          {posts.length === 0 ? (
            <div className="community-card" style={{ color: '#85819A', fontSize: '0.9rem' }}>
              अभी तक कोई Approved पोस्ट प्रकाशित नहीं हुई है।
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '18px' }}>
              {posts.map(p => (
                <CommunityPostCard
                  key={p.id}
                  post={p}
                  stats={postStatsMap[p.id]}
                  currentUid={currentUid}
                  isAdmin={isAdmin}
                  onOpenPost={onOpenPost}
                  onOpenProfile={onOpenProfile}
                  onToggleLike={handleToggleLike}
                  onEditPost={onEditPost}
                />
              ))}
            </div>
          )}
        </>
      )}
    </div>
  );
};
