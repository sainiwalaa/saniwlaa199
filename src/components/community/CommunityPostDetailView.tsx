import React, { useEffect, useState } from 'react';
import { ArrowLeft, ExternalLink, MessageSquare, Reply, Send, Trash2 } from 'lucide-react';
import {
  CommunityComment,
  CommunityPost,
  CommunityPostStats,
  CommunityTextColor,
  CommunityUserProfile
} from '../../types/community';
import {
  createCommunityComment,
  deleteCommunityComment,
  fetchCommentsForPost,
  fetchCommunityPostById,
  fetchPostStats,
  fetchUserProfilesBatch,
  togglePostLike
} from '../../services/communityService';
import {
  COMMUNITY_EMOJIS,
  COMMUNITY_TEXT_COLORS,
  formatRelativeDate,
  hasSocialLinks
} from '../../utils/communitySafeUtils';
import { CommunityAvatar } from './CommunityAvatar';
import { CommunityPostCard } from './CommunityPostCard';
import { SafeRichText } from './SafeRichText';

interface CommunityPostDetailViewProps {
  postId: string;
  currentUid: string | null;
  currentProfile: CommunityUserProfile | null;
  isAdmin: boolean;
  onBackToCommunity: () => void;
  onOpenProfile: (username: string) => void;
  onRequireLogin: () => void;
  onEditPost?: (post: CommunityPost) => void;
  onReportItem: (targetType: 'post' | 'comment', targetId: string) => void;
  refreshNonce?: number;
  onPostLoadedForSeo: (
    post: CommunityPost | null,
    isLoading: boolean,
    commentsCount?: number
  ) => void;
}

export const CommunityPostDetailView: React.FC<CommunityPostDetailViewProps> = ({
  postId,
  currentUid,
  currentProfile,
  isAdmin,
  onBackToCommunity,
  onOpenProfile,
  onRequireLogin,
  onEditPost,
  onReportItem,
  refreshNonce = 0,
  onPostLoadedForSeo
}) => {
  const [post, setPost] = useState<CommunityPost | null>(null);
  const [stats, setStats] = useState<CommunityPostStats>({
    likesCount: 0,
    commentsCount: 0,
    isLikedByMe: false
  });
  const [comments, setComments] = useState<CommunityComment[]>([]);
  const [authorProfiles, setAuthorProfiles] = useState<Record<string, CommunityUserProfile | null>>({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [commentBody, setCommentBody] = useState('');
  const [commentColor, setCommentColor] = useState<CommunityTextColor>('default');
  const [commentLink, setCommentLink] = useState('');
  const [replyTo, setReplyTo] = useState<CommunityComment | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const loadData = async () => {
    setLoading(true);
    setError(null);
    onPostLoadedForSeo(null, true, 0);
    try {
      const loadedPost = await fetchCommunityPostById(postId);
      setPost(loadedPost);

      if (!loadedPost) {
        onPostLoadedForSeo(null, false, 0);
        setLoading(false);
        return;
      }

      const commentLimit = 80;
      const loadedComments =
        loadedPost.status === 'approved' ? await fetchCommentsForPost(postId, commentLimit) : [];
      const knownCommentCount = loadedComments.length < commentLimit ? loadedComments.length : undefined;
      const loadedStats = await fetchPostStats(loadedPost, currentUid, knownCommentCount);

      setStats(loadedStats);
      setComments(loadedComments);
      onPostLoadedForSeo(loadedPost, false, loadedStats.commentsCount);

      const uniqueUids = Array.from(new Set(loadedComments.map(c => c.authorUid))).slice(0, 25);
      if (uniqueUids.length > 0) {
        const profilesMap = await fetchUserProfilesBatch(uniqueUids);
        setAuthorProfiles(profilesMap);
      } else {
        setAuthorProfiles({});
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'चर्चा लोड नहीं हो सकी। कृपया पुनः प्रयास करें।');
      onPostLoadedForSeo(null, false, 0);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [postId, currentUid, refreshNonce]);

  const handleLike = async () => {
    if (!currentUid) {
      onRequireLogin();
      return;
    }
    try {
      const liked = await togglePostLike(postId, currentUid);
      setStats(prev => ({
        ...prev,
        isLikedByMe: liked,
        likesCount: Math.max(0, prev.likesCount + (liked ? 1 : -1))
      }));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Like अपडेट नहीं हो सका।');
    }
  };

  const handleSubmitComment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentProfile) {
      onRequireLogin();
      return;
    }
    setSubmitting(true);
    setError(null);
    try {
      const created = await createCommunityComment(currentProfile, {
        postId,
        parentId: replyTo ? replyTo.id : null,
        body: commentBody,
        textColor: commentColor,
        externalLink: commentLink
      });
      const nextComments = [...comments, created];
      setComments(nextComments);
      const nextCount = stats.commentsCount + 1;
      setStats(prev => ({ ...prev, commentsCount: nextCount }));
      setAuthorProfiles(prev => ({ ...prev, [currentProfile.uid]: currentProfile }));
      if (post) {
        onPostLoadedForSeo(post, false, nextCount);
      }
      setCommentBody('');
      setCommentLink('');
      setReplyTo(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'कमेंट सबमिट नहीं हो सका।');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDeleteComment = async (commentId: string) => {
    try {
      await deleteCommunityComment(commentId, postId);
      setComments(prev => prev.filter(c => c.id !== commentId));
      const nextCount = Math.max(0, stats.commentsCount - 1);
      setStats(prev => ({ ...prev, commentsCount: nextCount }));
      if (post) {
        onPostLoadedForSeo(post, false, nextCount);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'कमेंट हटाने में समस्या आई।');
    }
  };

  const topComments = comments.filter(c => !c.parentId);
  const repliesByParent = comments.reduce<Record<string, CommunityComment[]>>((acc, c) => {
    if (c.parentId) {
      if (!acc[c.parentId]) acc[c.parentId] = [];
      acc[c.parentId].push(c);
    }
    return acc;
  }, {});

  const renderComment = (comment: CommunityComment, isReply = false) => {
    const prof = authorProfiles[comment.authorUid] || null;
    const showInlineProfileCard = !isReply && hasSocialLinks(prof);
    const canDelete = Boolean((currentUid && currentUid === comment.authorUid) || isAdmin);

    return (
      <div
        key={comment.id}
        className={`community-comment-wrapper ${isReply ? 'is-reply' : ''} ${showInlineProfileCard ? 'has-profile-card' : ''}`}
      >
        <div style={{ minWidth: 0 }}>
          <div className="community-comment-head">
            <a
              href={`/community/@${comment.authorUsername}`}
              onClick={(e) => {
                e.preventDefault();
                onOpenProfile(comment.authorUsername);
              }}
              style={{ display: 'inline-flex', alignItems: 'center', gap: '9px' }}
            >
              <CommunityAvatar
                name={comment.authorDisplayName}
                avatarUrl={comment.authorAvatarUrl}
                size={isReply ? 30 : 34}
              />
              <div>
                <div style={{ fontWeight: 800, fontSize: '0.86rem', color: '#24213A', lineHeight: 1.25 }}>
                  {comment.authorDisplayName}
                </div>
                <div style={{ fontSize: '0.74rem', color: '#85819A', fontWeight: 600 }}>
                  @{comment.authorUsername} &bull; {formatRelativeDate(comment.createdAt)}
                </div>
              </div>
            </a>

            <div style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
              {!isReply && post?.status === 'approved' && (
                <button
                  type="button"
                  onClick={() => setReplyTo(comment)}
                  className="community-icon-btn"
                >
                  <Reply size={13} />
                  <span>Reply</span>
                </button>
              )}
              {canDelete && (
                <button
                  type="button"
                  onClick={() => handleDeleteComment(comment.id)}
                  className="community-icon-btn"
                  style={{ color: '#b4233d' }}
                  aria-label="Delete comment"
                >
                  <Trash2 size={13} />
                </button>
              )}
            </div>
          </div>

          <div className="community-comment-body">
            <SafeRichText text={comment.body} color={comment.textColor} />
          </div>

          {comment.externalLink && (
            <div style={{ marginTop: '6px', paddingLeft: '4px' }}>
              <a
                href={comment.externalLink}
                target="_blank"
                rel="noopener noreferrer ugc"
                className="comm-inline-link"
                style={{ fontSize: '0.8rem', display: 'inline-flex', alignItems: 'center', gap: '4px' }}
              >
                <ExternalLink size={12} />
                <span>{comment.externalLink}</span>
              </a>
            </div>
          )}

          {!isReply && (repliesByParent[comment.id] || []).length > 0 && (
            <div className="community-replies-stack">
              {(repliesByParent[comment.id] || []).map(reply => renderComment(reply, true))}
            </div>
          )}
        </div>

        {showInlineProfileCard && prof && (
          <aside className="community-mini-profile-card" aria-label={`Profile card of ${prof.displayName}`}>
            <div style={{ fontSize: '0.71rem', fontWeight: 800, color: '#6D4AFF', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
              Member Profile
            </div>
            <a
              href={`/community/@${prof.username}`}
              onClick={(e) => {
                e.preventDefault();
                onOpenProfile(prof.username);
              }}
              style={{ fontWeight: 800, fontSize: '0.84rem', color: '#24213A' }}
            >
              {prof.displayName} (@{prof.username})
            </a>
            {prof.bio && (
              <p style={{ fontSize: '0.74rem', color: '#85819A', lineHeight: 1.45 }}>
                {prof.bio.slice(0, 90)}{prof.bio.length > 90 ? '...' : ''}
              </p>
            )}
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '5px', marginTop: '2px' }}>
              {prof.socialLinks.instagram && (
                <a href={prof.socialLinks.instagram} target="_blank" rel="noopener noreferrer ugc" className="community-social-chip">
                  Instagram
                </a>
              )}
              {prof.socialLinks.youtube && (
                <a href={prof.socialLinks.youtube} target="_blank" rel="noopener noreferrer ugc" className="community-social-chip">
                  YouTube
                </a>
              )}
              {prof.socialLinks.facebook && (
                <a href={prof.socialLinks.facebook} target="_blank" rel="noopener noreferrer ugc" className="community-social-chip">
                  Facebook
                </a>
              )}
              {prof.socialLinks.website && (
                <a href={prof.socialLinks.website} target="_blank" rel="noopener noreferrer ugc" className="community-social-chip">
                  Website
                </a>
              )}
            </div>
          </aside>
        )}
      </div>
    );
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
      <div>
        <button type="button" onClick={onBackToCommunity} className="community-secondary-btn">
          <ArrowLeft size={15} />
          <span>सभी चर्चाओं पर लौटें</span>
        </button>
      </div>

      {loading ? (
        <div className="community-card" style={{ textAlign: 'center', padding: '32px' }}>
          चर्चा लोड हो रही है...
        </div>
      ) : error && !post ? (
        <div className="community-card" style={{ textAlign: 'center', padding: '28px', borderColor: '#fca5a5', backgroundColor: '#fef2f2' }}>
          <h1 style={{ fontSize: '1.15rem', fontWeight: 800, color: '#991b1b', marginBottom: '6px' }}>
            चर्चा लोड नहीं हो सकी
          </h1>
          <p style={{ color: '#7f1d1d', fontSize: '0.88rem', marginBottom: '12px' }}>
            {error}
          </p>
          <button type="button" onClick={loadData} className="community-secondary-btn">
            पुनः प्रयास करें
          </button>
        </div>
      ) : !post ? (
        <div className="community-card" style={{ textAlign: 'center', padding: '32px' }}>
          <h1 style={{ fontSize: '1.25rem', fontWeight: 800, marginBottom: '8px' }}>
            चर्चा उपलब्ध नहीं है
          </h1>
          <p style={{ color: '#85819A', fontSize: '0.9rem' }}>
            यह पोस्ट हटाई जा चुकी है या अभी Pending Moderation में है।
          </p>
        </div>
      ) : (
        <>
          <CommunityPostCard
            post={post}
            stats={stats}
            currentUid={currentUid}
            isAdmin={isAdmin}
            compact={false}
            onOpenPost={() => {}}
            onOpenProfile={onOpenProfile}
            onToggleLike={handleLike}
            onEditPost={onEditPost}
            onReportPost={(id) => onReportItem('post', id)}
          />

          <section className="community-card" aria-label="Comments and replies">
            <h3 style={{ fontSize: '1.05rem', fontWeight: 800, color: '#24213A', marginBottom: '14px', display: 'flex', alignItems: 'center', gap: '7px' }}>
              <MessageSquare size={18} color="#6D4AFF" />
              <span>Public Comments &amp; Replies ({comments.length})</span>
            </h3>

            {error && (
              <div style={{ backgroundColor: '#fff2f5', color: '#9e1b33', border: '1px solid #f9cbd4', padding: '9px 12px', borderRadius: '12px', marginBottom: '12px', fontSize: '0.84rem' }}>
                {error}
              </div>
            )}

            {post.status === 'approved' ? (
              currentProfile ? (
                <form onSubmit={handleSubmitComment} noValidate style={{ marginBottom: '20px', display: 'flex', flexDirection: 'column', gap: '10px' }}>
                  {replyTo && (
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', backgroundColor: '#EEE9FF', border: '1px solid rgba(109, 74, 255, 0.25)', padding: '7px 12px', borderRadius: '11px', fontSize: '0.8rem', color: '#24213A' }}>
                      <span>
                        <strong>@{replyTo.authorUsername}</strong> को Reply कर रहे हैं
                      </span>
                      <button type="button" onClick={() => setReplyTo(null)} className="community-icon-btn" style={{ color: '#5135C9' }}>
                        Cancel
                      </button>
                    </div>
                  )}

                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: '5px', alignItems: 'center' }}>
                    {COMMUNITY_EMOJIS.slice(0, 8).map(emoji => (
                      <button
                        key={emoji}
                        type="button"
                        onClick={() => setCommentBody(prev => `${prev}${prev && !prev.endsWith(' ') ? ' ' : ''}${emoji} `)}
                        className="community-emoji-btn"
                        aria-label={`Insert ${emoji}`}
                      >
                        {emoji}
                      </button>
                    ))}
                    <div style={{ marginLeft: 'auto', display: 'flex', gap: '2px', alignItems: 'center' }}>
                      {COMMUNITY_TEXT_COLORS.map(col => (
                        <button
                          key={col.id}
                          type="button"
                          onClick={() => setCommentColor(col.id)}
                          aria-label={`Comment color ${col.label}`}
                          className={`community-color-swatch ${commentColor === col.id ? 'active' : ''}`}
                        >
                          <span
                            className="community-color-dot"
                            style={{ backgroundColor: col.swatch }}
                          />
                        </button>
                      ))}
                    </div>
                  </div>

                  <div style={{ display: 'flex', alignItems: 'flex-start', gap: '10px' }}>
                    <CommunityAvatar
                      name={currentProfile.displayName}
                      avatarUrl={currentProfile.avatarUrl}
                      size={36}
                    />
                    <textarea
                      rows={3}
                      required
                      minLength={2}
                      maxLength={1200}
                      className="community-textarea"
                      placeholder="अपना कमेंट लिखें..."
                      value={commentBody}
                      onChange={(e) => setCommentBody(e.target.value)}
                    />
                  </div>

                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px', alignItems: 'center', justifyContent: 'space-between' }}>
                    <input
                      type="url"
                      className="community-input"
                      style={{ maxWidth: '320px' }}
                      placeholder="https://... (वैकल्पिक लिंक)"
                      value={commentLink}
                      onChange={(e) => setCommentLink(e.target.value)}
                    />
                    <button type="submit" disabled={submitting} className="community-primary-btn">
                      <Send size={14} />
                      <span>{submitting ? 'भेज रहे हैं...' : 'Comment भेजें'}</span>
                    </button>
                  </div>
                </form>
              ) : (
                <div style={{ backgroundColor: '#F4F1FA', border: '1px solid #EAE6F2', borderRadius: '14px', padding: '14px', marginBottom: '16px', display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: '10px' }}>
                  <span style={{ fontSize: '0.86rem', color: '#24213A', fontWeight: 600 }}>
                    {currentUid
                      ? 'कम्युनिटी में भाग लेने के लिए पहले अपनी प्रोफ़ाइल पूरी करें।'
                      : 'कमेंट या Reply करने के लिए Google Sign-In आवश्यक है।'}
                  </span>
                  <button type="button" onClick={onRequireLogin} className="community-primary-btn">
                    {currentUid ? 'प्रोफ़ाइल पूरी करें' : 'Google Sign-In करें'}
                  </button>
                </div>
              )
            ) : (
              <p style={{ fontSize: '0.86rem', color: '#5135C9', marginBottom: '12px' }}>
                यह पोस्ट अभी Pending है। Approve होने के बाद Comments खुलेंगे।
              </p>
            )}

            {topComments.length === 0 ? (
              <p style={{ color: '#85819A', fontSize: '0.88rem' }}>
                अभी तक कोई कमेंट नहीं है। पहली प्रतिक्रिया आप दें!
              </p>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                {topComments.map(c => renderComment(c, false))}
              </div>
            )}
          </section>
        </>
      )}
    </div>
  );
};
