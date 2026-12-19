import React, { useEffect, useRef, useState } from 'react';
import {
  CheckCircle2,
  Cpu,
  Edit3,
  ExternalLink,
  Flag,
  Heart,
  HelpCircle,
  Landmark,
  MessageCircle,
  MessageSquare,
  MoreHorizontal,
  Share2,
  ShoppingBag,
  Star,
  Trash2,
  UserCheck,
  UserPlus,
  XCircle
} from 'lucide-react';
import { CommunityCategoryId, CommunityPost, CommunityPostStats } from '../../types/community';
import {
  formatRelativeDate,
  getCategoryMeta,
  getPlainExcerpt,
  validateOptionalHttpsImageUrls,
  validateOptionalHttpsUrl
} from '../../utils/communitySafeUtils';
import { SITE_ORIGIN } from '../../utils/urlUtils';
import { CommunityAvatar } from './CommunityAvatar';
import { CommunityShareBar } from './CommunityShareBar';
import { SafeRichText } from './SafeRichText';

interface CommunityPostCardProps {
  post: CommunityPost;
  stats?: CommunityPostStats;
  currentUid: string | null;
  isAdmin: boolean;
  isFollowingAuthor?: boolean;
  compact?: boolean;
  onOpenPost: (postId: string) => void;
  onOpenProfile: (username: string) => void;
  onToggleLike?: (postId: string) => void;
  onToggleFollowAuthor?: (authorUid: string) => void;
  onReportPost?: (postId: string) => void;
  onEditPost?: (post: CommunityPost) => void;
  onDeletePost?: (postId: string) => void;
  onApprovePost?: (postId: string) => void;
  onRejectPost?: (postId: string) => void;
}

function renderCategoryBadgeIcon(category: CommunityCategoryId, color: string) {
  if (category === 'shopping-deals') return <ShoppingBag size={12} color={color} />;
  if (category === 'sarkari-naukri') return <Landmark size={12} color={color} />;
  if (category === 'gyan-tech') return <Cpu size={12} color={color} />;
  if (category === 'questions-answers') return <HelpCircle size={12} color={color} />;
  return <MessageCircle size={12} color={color} />;
}

export const CommunityPostCard: React.FC<CommunityPostCardProps> = ({
  post,
  stats,
  currentUid,
  isAdmin,
  isFollowingAuthor = false,
  compact = true,
  onOpenPost,
  onOpenProfile,
  onToggleLike,
  onToggleFollowAuthor,
  onReportPost,
  onEditPost,
  onDeletePost,
  onApprovePost,
  onRejectPost
}) => {
  const [showShare, setShowShare] = useState(false);
  const [showMenu, setShowMenu] = useState(false);
  const [brokenImages, setBrokenImages] = useState<Record<string, boolean>>({});
  const menuRef = useRef<HTMLDivElement | null>(null);

  const catMeta = getCategoryMeta(post.category);
  const extCheck = validateOptionalHttpsUrl(post.externalLink, 400);
  const imgCheck = validateOptionalHttpsImageUrls(post.imageUrls || [], 2, 500);
  const safeImages = (imgCheck.valid ? imgCheck.urls : []).filter(url => !brokenImages[url]);
  const isAuthor = Boolean(currentUid && currentUid === post.authorUid);
  const canApproveReject = Boolean(isAdmin && post.status === 'pending' && onApprovePost && onRejectPost);
  const canReport = Boolean(onReportPost && post.status === 'approved' && currentUid !== post.authorUid);
  const canEdit = Boolean(isAuthor && onEditPost);
  const canDelete = Boolean((isAuthor || isAdmin) && onDeletePost);
  const hasMenuActions = canApproveReject || canReport || canEdit || canDelete;

  const postUrl = `${SITE_ORIGIN}/community/post/${post.id}`;
  const shareExcerpt = getPlainExcerpt(post.body, 110);

  const previewText = compact && post.body.length > 380
    ? `${getPlainExcerpt(post.body, 340)}`
    : post.body;

  useEffect(() => {
    if (!showMenu) return;
    const handleOutside = (event: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(event.target as Node)) {
        setShowMenu(false);
      }
    };
    const handleEscape = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setShowMenu(false);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    document.addEventListener('keydown', handleEscape);
    return () => {
      document.removeEventListener('mousedown', handleOutside);
      document.removeEventListener('keydown', handleEscape);
    };
  }, [showMenu]);

  return (
    <article className="community-card community-post-card" aria-label={post.title}>
      <div className="community-post-header">
        <div className="community-author-row">
          <a
            href={`/community/@${post.authorUsername}`}
            onClick={(e) => {
              e.preventDefault();
              onOpenProfile(post.authorUsername);
            }}
            className="community-author-link"
          >
            <CommunityAvatar
              name={post.authorDisplayName}
              avatarUrl={post.authorAvatarUrl}
              size={44}
            />
            <div style={{ minWidth: 0 }}>
              <div style={{ fontWeight: 800, fontSize: '0.96rem', color: '#24213A', lineHeight: 1.25 }}>
                {post.authorDisplayName}
              </div>
              <div style={{ fontSize: '0.78rem', color: '#85819A', marginTop: '2px', fontWeight: 600 }}>
                @{post.authorUsername} &bull; {formatRelativeDate(post.createdAt)}
              </div>
            </div>
          </a>
        </div>

        <div className="community-post-header-right">
          {onToggleFollowAuthor && currentUid !== post.authorUid && (
            <button
              type="button"
              onClick={() => onToggleFollowAuthor(post.authorUid)}
              className={`community-follow-pill ${isFollowingAuthor ? 'following' : ''}`}
            >
              {isFollowingAuthor ? <UserCheck size={14} /> : <UserPlus size={14} />}
              <span>{isFollowingAuthor ? 'Following' : 'Follow'}</span>
            </button>
          )}

          {hasMenuActions && (
            <div className="community-menu-wrap" ref={menuRef}>
              <button
                type="button"
                className="community-menu-trigger"
                aria-label="Post options menu"
                aria-haspopup="menu"
                aria-expanded={showMenu}
                onClick={() => setShowMenu(prev => !prev)}
              >
                <MoreHorizontal size={20} />
              </button>

              {showMenu && (
                <div className="community-menu-popover" role="menu" aria-label="Post actions">
                  {canApproveReject && onApprovePost && onRejectPost && (
                    <>
                      <button
                        type="button"
                        role="menuitem"
                        className="community-menu-item approve"
                        onClick={() => {
                          setShowMenu(false);
                          onApprovePost(post.id);
                        }}
                      >
                        <CheckCircle2 size={15} />
                        <span>Approve</span>
                      </button>
                      <button
                        type="button"
                        role="menuitem"
                        className="community-menu-item danger"
                        onClick={() => {
                          setShowMenu(false);
                          onRejectPost(post.id);
                        }}
                      >
                        <XCircle size={15} />
                        <span>Reject</span>
                      </button>
                    </>
                  )}

                  {canReport && onReportPost && (
                    <button
                      type="button"
                      role="menuitem"
                      className="community-menu-item"
                      onClick={() => {
                        setShowMenu(false);
                        onReportPost(post.id);
                      }}
                    >
                      <Flag size={15} />
                      <span>Report</span>
                    </button>
                  )}

                  {canEdit && onEditPost && (
                    <button
                      type="button"
                      role="menuitem"
                      className="community-menu-item"
                      onClick={() => {
                        setShowMenu(false);
                        onEditPost(post);
                      }}
                    >
                      <Edit3 size={15} />
                      <span>Edit</span>
                    </button>
                  )}

                  {canDelete && onDeletePost && (
                    <button
                      type="button"
                      role="menuitem"
                      className="community-menu-item danger"
                      onClick={() => {
                        setShowMenu(false);
                        onDeletePost(post.id);
                      }}
                    >
                      <Trash2 size={15} />
                      <span>Delete</span>
                    </button>
                  )}
                </div>
              )}
            </div>
          )}
        </div>
      </div>

      <div className="community-post-meta-strip">
        <span
          className="community-category-badge"
          style={{
            backgroundColor: catMeta.badgeBg,
            color: catMeta.badgeColor
          }}
        >
          {renderCategoryBadgeIcon(post.category, catMeta.badgeColor)}
          <span>{catMeta.shortLabel}</span>
        </span>

        {typeof post.rating === 'number' && post.rating >= 1 && (
          <span
            className="community-rating-pill"
            aria-label={`Rating ${post.rating} out of 5`}
          >
            {[1, 2, 3, 4, 5].map(n => (
              <Star
                key={n}
                size={12}
                color="#0e7a6b"
                fill={n <= (post.rating || 0) ? '#20BFA9' : 'none'}
              />
            ))}
            <span style={{ fontSize: '0.73rem', fontWeight: 800, color: '#0e7a6b', marginLeft: '4px' }}>
              {post.rating}/5
            </span>
          </span>
        )}

        {post.status === 'pending' && (
          <span
            style={{
              backgroundColor: '#EEE9FF',
              color: '#5135C9',
              fontSize: '0.72rem',
              fontWeight: 800,
              padding: '5px 10px',
              borderRadius: '999px'
            }}
          >
            Pending Review
          </span>
        )}

        {post.status === 'rejected' && (
          <span
            style={{
              backgroundColor: '#fff0f4',
              color: '#b4233d',
              fontSize: '0.72rem',
              fontWeight: 800,
              padding: '5px 10px',
              borderRadius: '999px'
            }}
          >
            Rejected
          </span>
        )}
      </div>

      <h2 className="community-post-title">
        <a
          href={`/community/post/${post.id}`}
          onClick={(e) => {
            e.preventDefault();
            onOpenPost(post.id);
          }}
        >
          {post.title}
        </a>
      </h2>

      <div className="community-post-body-wrap">
        <SafeRichText text={previewText} color={post.textColor} />
      </div>

      {safeImages.length > 0 && (
        <div
          className={`community-post-images-grid ${safeImages.length === 1 ? 'single' : 'pair'}`}
          aria-label="Post images"
        >
          {safeImages.map((imgUrl, idx) => (
            <a
              key={`${post.id}_img_${idx}`}
              href={imgUrl}
              target="_blank"
              rel="noopener noreferrer ugc"
              className="community-post-image-frame"
            >
              <img
                src={imgUrl}
                alt={`${post.title} attachment ${idx + 1}`}
                loading="lazy"
                referrerPolicy="no-referrer"
                onError={() => setBrokenImages(prev => ({ ...prev, [imgUrl]: true }))}
              />
            </a>
          ))}
        </div>
      )}

      {extCheck.valid && extCheck.url && (
        <div>
          <a
            href={extCheck.url}
            target="_blank"
            rel="noopener noreferrer ugc"
            className="community-link-preview-card"
          >
            <ExternalLink size={15} style={{ flexShrink: 0 }} />
            <span>{post.externalLinkLabel || 'संदर्भ लिंक खोलें'}</span>
          </a>
        </div>
      )}

      {post.tags.length > 0 && (
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px', marginTop: '13px' }}>
          {post.tags.map(tag => (
            <span key={tag} className="community-tag-preview-pill">
              #{tag}
            </span>
          ))}
        </div>
      )}

      <div className="community-post-actions">
        <div className="community-engagement-bar">
          {post.status === 'approved' && onToggleLike && (
            <button
              type="button"
              onClick={() => onToggleLike(post.id)}
              className={`community-icon-btn ${stats?.isLikedByMe ? 'liked' : ''}`}
              aria-label="Like discussion"
            >
              <Heart size={16} fill={stats?.isLikedByMe ? '#d41c4e' : 'none'} />
              <span>{stats?.likesCount ?? post.likesCount ?? 0}</span>
            </button>
          )}

          <a
            href={`/community/post/${post.id}`}
            onClick={(e) => {
              e.preventDefault();
              onOpenPost(post.id);
            }}
            className="community-icon-btn"
          >
            <MessageSquare size={16} />
            <span>{stats?.commentsCount ?? 0} Comments</span>
          </a>

          {post.status === 'approved' && (
            <button
              type="button"
              onClick={() => setShowShare(s => !s)}
              className="community-icon-btn"
              aria-expanded={showShare}
            >
              <Share2 size={15} />
              <span>Share</span>
            </button>
          )}
        </div>
      </div>

      {showShare && post.status === 'approved' && (
        <div style={{ marginTop: '12px', paddingTop: '12px', borderTop: '1px dashed #EAE6F2' }}>
          <CommunityShareBar url={postUrl} title={post.title} excerpt={shareExcerpt} />
        </div>
      )}
    </article>
  );
};
