import React, { useState } from 'react';
import {
  Cpu,
  Edit3,
  ExternalLink,
  Flag,
  Heart,
  HelpCircle,
  Landmark,
  MessageCircle,
  MessageSquare,
  Share2,
  ShoppingBag,
  Star,
  Trash2,
  UserCheck,
  UserPlus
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
  const [brokenImages, setBrokenImages] = useState<Record<string, boolean>>({});
  const catMeta = getCategoryMeta(post.category);
  const extCheck = validateOptionalHttpsUrl(post.externalLink, 400);
  const imgCheck = validateOptionalHttpsImageUrls(post.imageUrls || [], 2, 500);
  const safeImages = (imgCheck.valid ? imgCheck.urls : []).filter(url => !brokenImages[url]);
  const isAuthor = Boolean(currentUid && currentUid === post.authorUid);
  const canDelete = Boolean(isAuthor || isAdmin);
  const postUrl = `${SITE_ORIGIN}/community/post/${post.id}`;
  const shareExcerpt = getPlainExcerpt(post.body, 110);

  const previewText = compact && post.body.length > 360
    ? `${getPlainExcerpt(post.body, 320)}`
    : post.body;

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
              size={40}
            />
            <div style={{ minWidth: 0 }}>
              <div style={{ fontWeight: 800, fontSize: '0.94rem', color: '#172033', lineHeight: 1.25 }}>
                {post.authorDisplayName}
              </div>
              <div style={{ fontSize: '0.76rem', color: '#64748B', marginTop: '2px' }}>
                @{post.authorUsername} &bull; {formatRelativeDate(post.createdAt)}
              </div>
            </div>
          </a>

          {onToggleFollowAuthor && currentUid !== post.authorUid && (
            <button
              type="button"
              onClick={() => onToggleFollowAuthor(post.authorUid)}
              className="community-icon-btn"
              style={{
                backgroundColor: isFollowingAuthor ? '#F5F7FB' : '#fef6e2',
                borderColor: isFollowingAuthor ? '#E5EAF1' : '#F4B942',
                color: '#101D35'
              }}
            >
              {isFollowingAuthor ? <UserCheck size={14} /> : <UserPlus size={14} />}
              <span>{isFollowingAuthor ? 'Following' : 'Follow'}</span>
            </button>
          )}
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '6px', flexWrap: 'wrap' }}>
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

          {post.status === 'pending' && (
            <span
              style={{
                backgroundColor: '#fef3c7',
                color: '#92400e',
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
                backgroundColor: '#fee2e2',
                color: '#b91c1c',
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

      {typeof post.rating === 'number' && post.rating >= 1 && (
        <div
          aria-label={`Rating ${post.rating} out of 5`}
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: '3px',
            marginBottom: '10px',
            padding: '4px 10px',
            borderRadius: '999px',
            backgroundColor: '#fef6e2',
            border: '1px solid #F4B942'
          }}
        >
          {[1, 2, 3, 4, 5].map(n => (
            <Star
              key={n}
              size={13}
              color="#d97706"
              fill={n <= (post.rating || 0) ? '#F4B942' : 'none'}
            />
          ))}
          <span style={{ fontSize: '0.75rem', fontWeight: 800, color: '#101D35', marginLeft: '4px' }}>
            {post.rating}/5
          </span>
        </div>
      )}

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
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px', marginTop: '12px' }}>
          {post.tags.map(tag => (
            <span key={tag} className="community-tag-preview-pill">
              #{tag}
            </span>
          ))}
        </div>
      )}

      <div className="community-post-actions">
        <div className="community-action-group">
          {post.status === 'approved' && onToggleLike && (
            <button
              type="button"
              onClick={() => onToggleLike(post.id)}
              className={`community-icon-btn ${stats?.isLikedByMe ? 'liked' : ''}`}
              aria-label="Like discussion"
            >
              <Heart size={15} fill={stats?.isLikedByMe ? '#e11d48' : 'none'} />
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
            <MessageSquare size={15} />
            <span>{stats?.commentsCount ?? 0} Comments</span>
          </a>

          {post.status === 'approved' && (
            <button
              type="button"
              onClick={() => setShowShare(s => !s)}
              className="community-icon-btn"
              aria-expanded={showShare}
            >
              <Share2 size={14} />
              <span>Share</span>
            </button>
          )}
        </div>

        <div className="community-action-group">
          {isAdmin && post.status === 'pending' && onApprovePost && onRejectPost && (
            <>
              <button
                type="button"
                onClick={() => onApprovePost(post.id)}
                className="community-icon-btn"
                style={{ backgroundColor: '#dcfce7', borderColor: '#86efac', color: '#166534' }}
              >
                Approve
              </button>
              <button
                type="button"
                onClick={() => onRejectPost(post.id)}
                className="community-icon-btn"
                style={{ backgroundColor: '#fee2e2', borderColor: '#fca5a5', color: '#991b1b' }}
              >
                Reject
              </button>
            </>
          )}

          {onReportPost && post.status === 'approved' && currentUid !== post.authorUid && (
            <button
              type="button"
              onClick={() => onReportPost(post.id)}
              className="community-icon-btn"
              aria-label="Report post"
            >
              <Flag size={14} />
              <span>Report</span>
            </button>
          )}

          {isAuthor && onEditPost && (
            <button
              type="button"
              onClick={() => onEditPost(post)}
              className="community-icon-btn"
              aria-label="Edit post"
            >
              <Edit3 size={14} />
              <span>Edit</span>
            </button>
          )}

          {canDelete && onDeletePost && (
            <button
              type="button"
              onClick={() => onDeletePost(post.id)}
              className="community-icon-btn"
              style={{ color: '#b91c1c' }}
              aria-label="Delete post"
            >
              <Trash2 size={14} />
              <span>Delete</span>
            </button>
          )}
        </div>
      </div>

      {showShare && post.status === 'approved' && (
        <div style={{ marginTop: '12px', paddingTop: '12px', borderTop: '1px dashed #e2e8f0' }}>
          <CommunityShareBar url={postUrl} title={post.title} excerpt={shareExcerpt} />
        </div>
      )}
    </article>
  );
};
