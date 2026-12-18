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
      <div className="community-card" style={{ borderColor: '#F4B942', backgroundColor: '#fef6e2' }}>
        <h2 style={{ fontSize: '1.05rem', fontWeight: 800, color: '#101D35', display: 'flex', alignItems: 'center', gap: '8px' }}>
          <ShieldAlert size={18} color="#101D35" />
          <span>Admin Moderation Queue</span>
        </h2>
        <p style={{ fontSize: '0.84rem', color: '#172033', marginTop: '4px' }}>
          Pending Posts: <strong>{pendingPosts.length}</strong> &bull; Open Reports: <strong>{openReports.length}</strong>
        </p>
      </div>

      {pendingPosts.length === 0 ? (
        <div className="community-card" style={{ color: '#64748B', fontSize: '0.9rem' }}>
          कोई नई Pending पोस्ट समीक्षा के लिए शेष नहीं है।
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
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
          <h3 style={{ fontSize: '1rem', fontWeight: 800, color: '#172033', marginBottom: '10px' }}>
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
                  backgroundColor: '#F5F7FB',
                  border: '1px solid #E5EAF1',
                  borderRadius: '10px'
                }}
              >
                <div style={{ minWidth: 0, flex: 1 }}>
                  <div style={{ fontSize: '0.82rem', fontWeight: 800, color: '#172033' }}>
                    {rep.targetType.toUpperCase()} &bull; {rep.targetId}
                  </div>
                  <div style={{ fontSize: '0.8rem', color: '#64748B' }}>{rep.reason}</div>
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
                    style={{ backgroundColor: '#dcfce7', borderColor: '#86efac', color: '#166534' }}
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
