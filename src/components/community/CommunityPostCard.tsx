import React, { useState } from 'react';
import {
  Edit3,
  ExternalLink,
  Flag,
  Heart,
  MessageSquare,
  Star,
  Trash2,
  UserCheck,
  UserPlus
} from 'lucide-react';
import { CommunityPost, CommunityPostStats } from '../../types/community';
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
  const catMeta = getCategoryMeta(post.category);
  const extCheck = validateOptionalHttpsUrl(post.externalLink, 400);
  const imgCheck = validateOptionalHttpsImageUrls(post.imageUrls || [], 2, 500);
  const safeImages = imgCheck.valid ? imgCheck.urls : [];
  const isAuthor = Boolean(currentUid && currentUid === post.authorUid);
  const canDelete = Boolean(isAuthor || isAdmin);
  const postUrl = `${SITE_ORIGIN}/community/post/${post.id}`;
  const shareExcerpt = getPlainExcerpt(post.body, 110);

  const previewText = compact && post.body.length > 360
    ? `${getPlainExcerpt(post.body, 320)}`
    : post.body;

  return (
    <article className="community-card" aria-label={post.title}>
      <div className="community-post-header">
        <div className="community-author-row">
          <a
            href={`/community/@${post.authorUsername}`}
            onClick={(e) => {
              e.preventDefault();
              onOpenProfile(post.authorUsername);
            }}
            style={{ display: 'inline-flex', alignItems: 'center', gap: '10px', minWidth: 0 }}
          >
            <CommunityAvatar
              name={post.authorDisplayName}
              avatarUrl={post.authorAvatarUrl}
              size={38}
            />
            <div style={{ minWidth: 0 }}>
              <div style={{ fontWeight: 800, fontSize: '0.9rem', color: '#0f172a' }}>
                {post.authorDisplayName}
              </div>
              <div style={{ fontSize: '0.75rem', color: '#64748b' }}>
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
                backgroundColor: isFollowingAuthor ? '#eff6ff' : '#fffbeb',
                borderColor: isFollowingAuthor ? '#93c5fd' : '#fde68a',
                color: isFollowingAuthor ? '#1d4ed8' : '#92400e'
              }}
            >
              {isFollowingAuthor ? <UserCheck size={13} /> : <UserPlus size={13} />}
              <span>{isFollowingAuthor ? 'Following' : 'Follow'}</span>
            </button>
          )}
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '6px', flexWrap: 'wrap' }}>
          <span
            style={{
              backgroundColor: catMeta.badgeBg,
              color: catMeta.badgeColor,
              fontSize: '0.72rem',
              fontWeight: 800,
              padding: '4px 10px',
              borderRadius: '999px'
            }}
          >
            {catMeta.shortLabel}
          </span>

          {post.status === 'pending' && (
            <span
              style={{
                backgroundColor: '#fef3c7',
                color: '#92400e',
                fontSize: '0.7rem',
                fontWeight: 800,
                padding: '4px 9px',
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
                fontSize: '0.7rem',
                fontWeight: 800,
                padding: '4px 9px',
                borderRadius: '999px'
              }}
            >
              Rejected
            </span>
          )}
        </div>
      </div>

      <h2 style={{ fontSize: '1.12rem', fontWeight: 800, color: '#0f172a', marginBottom: '8px', lineHeight: 1.35 }}>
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
          style={{ display: 'inline-flex', alignItems: 'center', gap: '3px', marginBottom: '8px' }}
        >
          {[1, 2, 3, 4, 5].map(n => (
            <Star
              key={n}
              size={14}
              color="#f59e0b"
              fill={n <= (post.rating || 0) ? '#f59e0b' : 'none'}
            />
          ))}
          <span style={{ fontSize: '0.76rem', fontWeight: 700, color: '#92400e', marginLeft: '4px' }}>
            {post.rating}/5
          </span>
        </div>
      )}

      <SafeRichText text={previewText} color={post.textColor} />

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
              />
            </a>
          ))}
        </div>
      )}

      {extCheck.valid && extCheck.url && (
        <div style={{ marginTop: '10px' }}>
          <a
            href={extCheck.url}
            target="_blank"
            rel="noopener noreferrer ugc"
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '6px',
              padding: '7px 12px',
              borderRadius: '10px',
              backgroundColor: '#eff6ff',
              border: '1px solid #bfdbfe',
              color: '#1d4ed8',
              fontSize: '0.8rem',
              fontWeight: 700
            }}
          >
            <ExternalLink size={14} />
            <span>{post.externalLinkLabel || 'संदर्भ लिंक खोलें'}</span>
          </a>
        </div>
      )}

      {post.tags.length > 0 && (
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px', marginTop: '10px' }}>
          {post.tags.map(tag => (
            <span
              key={tag}
              style={{
                fontSize: '0.73rem',
                fontWeight: 700,
                color: '#475569',
                backgroundColor: '#f1f5f9',
                padding: '3px 9px',
                borderRadius: '999px'
              }}
            >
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
              <Heart size={14} fill={stats?.isLikedByMe ? '#e11d48' : 'none'} />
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
            <MessageSquare size={14} />
            <span>{stats?.commentsCount ?? 0} Comments</span>
          </a>

          {post.status === 'approved' && (
            <button
              type="button"
              onClick={() => setShowShare(s => !s)}
              className="community-icon-btn"
            >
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
              <Flag size={13} />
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
              <Edit3 size={13} />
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
              <Trash2 size={13} />
              <span>Delete</span>
            </button>
          )}
        </div>
      </div>

      {showShare && post.status === 'approved' && (
        <div style={{ marginTop: '10px', paddingTop: '10px', borderTop: '1px dashed #e2e8f0' }}>
          <CommunityShareBar url={postUrl} title={post.title} excerpt={shareExcerpt} />
        </div>
      )}
    </article>
  );
};
