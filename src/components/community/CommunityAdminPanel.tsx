import React from 'react';
import { ShieldAlert, CheckCircle2 } from 'lucide-react';
import { CommunityPost, CommunityReport } from '../../types/community';
import { CommunityPostCard } from './CommunityPostCard';

interface CommunityAdminPanelProps {
  pendingPosts: CommunityPost[];
  openReports: CommunityReport[];
  currentUid: string;
  onApprovePost: (postId: string) => void;
  onRejectPost: (postId: string) => void;
  onDeletePost: (postId: string) => void;
  onOpenPost: (postId: string) => void;
  onOpenProfile: (username: string) => void;
  onResolveReport: (reportId: string) => void;
}

export const CommunityAdminPanel: React.FC<CommunityAdminPanelProps> = ({
  pendingPosts,
  openReports,
  currentUid,
  onApprovePost,
  onRejectPost,
  onDeletePost,
  onOpenPost,
  onOpenProfile,
  onResolveReport
}) => {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
      <div className="community-card" style={{ borderColor: 'rgba(109, 74, 255, 0.35)', backgroundColor: '#EEE9FF' }}>
        <h2 style={{ fontSize: '1.05rem', fontWeight: 800, color: '#5135C9', display: 'flex', alignItems: 'center', gap: '8px' }}>
          <ShieldAlert size={18} color="#6D4AFF" />
          <span>Admin Moderation Queue</span>
        </h2>
        <p style={{ fontSize: '0.84rem', color: '#24213A', marginTop: '4px' }}>
          Pending Posts: <strong>{pendingPosts.length}</strong> &bull; Open Reports: <strong>{openReports.length}</strong>
        </p>
      </div>

      {pendingPosts.length === 0 ? (
        <div className="community-card" style={{ color: '#85819A', fontSize: '0.9rem' }}>
          कोई नई Pending पोस्ट समीक्षा के लिए शेष नहीं है।
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
          {pendingPosts.map(post => (
            <CommunityPostCard
              key={post.id}
              post={post}
              currentUid={currentUid}
              isAdmin
              onOpenPost={onOpenPost}
              onOpenProfile={onOpenProfile}
              onApprovePost={onApprovePost}
              onRejectPost={onRejectPost}
              onDeletePost={onDeletePost}
            />
          ))}
        </div>
      )}

      {openReports.length > 0 && (
        <section className="community-card" aria-label="Open moderation reports">
          <h3 style={{ fontSize: '1rem', fontWeight: 800, color: '#24213A', marginBottom: '10px' }}>
            Open Reports ({openReports.length})
          </h3>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
            {openReports.map(rep => (
              <div
                key={rep.id}
                style={{
                  display: 'flex',
                  flexWrap: 'wrap',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: '10px',
                  padding: '10px 12px',
                  backgroundColor: '#F4F1FA',
                  border: '1px solid #EAE6F2',
                  borderRadius: '12px'
                }}
              >
                <div style={{ minWidth: 0, flex: 1 }}>
                  <div style={{ fontSize: '0.82rem', fontWeight: 800, color: '#24213A' }}>
                    {rep.targetType.toUpperCase()} &bull; {rep.targetId}
                  </div>
                  <div style={{ fontSize: '0.8rem', color: '#85819A' }}>{rep.reason}</div>
                </div>
                <div style={{ display: 'inline-flex', alignItems: 'center', gap: '8px', flexShrink: 0 }}>
                  {rep.targetType === 'post' && (
                    <button
                      type="button"
                      onClick={() => onOpenPost(rep.targetId)}
                      className="community-icon-btn"
                    >
                      <span>पोस्ट खोलें</span>
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => onResolveReport(rep.id)}
                    className="community-icon-btn"
                    style={{ backgroundColor: '#E6FAF6', borderColor: 'rgba(32, 191, 169, 0.45)', color: '#0e7a6b' }}
                  >
                    <CheckCircle2 size={14} />
                    <span>Resolve</span>
                  </button>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}
    </div>
  );
};
