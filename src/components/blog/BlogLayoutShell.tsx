import React, { useEffect, useState } from 'react';
import { BookOpen, ShieldCheck, Building2, ShoppingBag } from 'lucide-react';
import { getResourcesPath, getSarkariKaamPath } from '../../utils/urlUtils';
import '../../styles/blog.css';

interface BlogLayoutShellProps {
  onBack: () => void;
  onGoHomeDeals?: () => void;
  onOpenResources?: () => void;
  onOpenSarkariKaam?: () => void;
  children: React.ReactNode;
}

export const BlogLayoutShell: React.FC<BlogLayoutShellProps> = ({
  onBack,
  onGoHomeDeals,
  onOpenResources,
  onOpenSarkariKaam,
  children
}) => {
  const [currentYear, setCurrentYear] = useState<number>(2026);

  useEffect(() => {
    setCurrentYear(new Date().getFullYear());
  }, []);

  return (
    <div className="blog-shell">
      {/* Full-Width Sticky Blog-Only Top Bar (Zero Shopping/Product Controls) */}
      <header className="blog-topbar">
        <div className="blog-topbar-accent" />
        <div className="blog-container blog-topbar-inner">
          <div className="blog-topbar-actions">
            <button
              type="button"
              onClick={onBack}
              className="blog-back-btn"
            >
              <span>← वापस जाएँ</span>
            </button>

            <a
              href="/"
              onClick={(e) => {
                if (onGoHomeDeals) {
                  e.preventDefault();
                  onGoHomeDeals();
                }
              }}
              className="blog-back-btn"
              style={{ fontSize: '0.82rem' }}
            >
              <ShoppingBag size={15} />
              <span>Deals होम</span>
            </a>

            {onOpenResources && (
              <a
                href={getResourcesPath()}
                onClick={(e) => {
                  e.preventDefault();
                  onOpenResources();
                }}
                className="blog-back-btn"
                style={{ fontSize: '0.82rem' }}
              >
                <BookOpen size={15} />
                <span>ज्ञान ब्लॉग</span>
              </a>
            )}

            {onOpenSarkariKaam && (
              <a
                href={getSarkariKaamPath()}
                onClick={(e) => {
                  e.preventDefault();
                  onOpenSarkariKaam();
                }}
                className="blog-back-btn"
                style={{
                  fontSize: '0.82rem',
                  backgroundColor: '#0f766e',
                  color: '#ffffff',
                  borderColor: 'rgba(94, 234, 212, 0.45)'
                }}
              >
                <Building2 size={15} />
                <span>Sarkari Kaam</span>
              </a>
            )}
          </div>

          <div className="blog-topbar-right">
            <span
              className="top-announcement-checks"
              style={{
                backgroundColor: 'rgba(245, 158, 11, 0.14)',
                border: '1px solid rgba(251, 191, 36, 0.35)',
                color: '#fde68a',
                padding: '5px 12px',
                borderRadius: '999px',
                fontSize: '0.75rem',
                fontWeight: 700,
                gap: '6px'
              }}
            >
              <ShieldCheck size={14} color="#fbbf24" />
              <span>सत्यापित जानकारी • सरल हिंदी</span>
            </span>

            <div style={{ display: 'flex', alignItems: 'center', gap: '10px', minWidth: 0 }}>
              <div
                style={{
                  width: '36px',
                  height: '36px',
                  borderRadius: '10px',
                  background: 'linear-gradient(135deg, #fbbf24, #f59e0b)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  flexShrink: 0,
                  boxShadow: '0 4px 12px rgba(245, 158, 11, 0.28)'
                }}
              >
                <BookOpen size={19} color="#0f172a" />
              </div>
              <div className="blog-topbar-brand-text" style={{ textAlign: 'right', minWidth: 0 }}>
                <div className="blog-brand-title">
                  SAINIWALAA <span style={{ color: '#fbbf24' }}>ज्ञान ब्लॉग</span>
                </div>
                <div className="blog-brand-subtitle">
                  उपयोगी वेबसाइट्स और सरकारी सेवाएँ
                </div>
              </div>
            </div>
          </div>
        </div>
      </header>

      <main style={{ flexGrow: 1, width: '100%', minWidth: 0 }}>{children}</main>

      {/* Full-Width Minimal Blog-Only Footer */}
      <footer
        style={{
          width: '100%',
          backgroundColor: 'var(--color-navy-darker)',
          color: '#94a3b8',
          borderTop: '1px solid #1e293b',
          marginTop: '48px',
          padding: '28px 0',
          fontSize: '0.82rem',
          lineHeight: 1.65
        }}
      >
        <div
          className="blog-container"
          style={{
            display: 'flex',
            flexWrap: 'wrap',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: '12px'
          }}
        >
          <div>
            <p style={{ color: '#f8fafc', fontWeight: 700, marginBottom: '2px' }}>
              SAINIWALAA ज्ञान ब्लॉग — सरकारी पोर्टल, करियर, डिजिटल कौशल और ऑनलाइन जानकारी की हिंदी मार्गदर्शिका
            </p>
            <p style={{ fontSize: '0.76rem', color: '#94a3b8' }}>
              SAINIWALAA Deals एक निजी सूचनात्मक वेबसाइट है (किसी सरकारी विभाग या CSC केंद्र से संबद्ध नहीं)। कृपया कभी भी आधार, OTP या बैंक विवरण यहाँ दर्ज न करें और नियमों की पुष्टि हमेशा संबंधित .gov.in पोर्टल पर करें।
            </p>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '14px', marginTop: '8px', fontSize: '0.78rem' }}>
              <a
                href="/"
                onClick={(e) => {
                  if (onGoHomeDeals) {
                    e.preventDefault();
                    onGoHomeDeals();
                  }
                }}
                style={{ color: '#fbbf24', fontWeight: 700, textDecoration: 'underline' }}
              >
                SAINIWALAA Deals होमपेज
              </a>
              <a
                href={getResourcesPath()}
                onClick={(e) => {
                  if (onOpenResources) {
                    e.preventDefault();
                    onOpenResources();
                  }
                }}
                style={{ color: '#cbd5e1', fontWeight: 600, textDecoration: 'underline' }}
              >
                सभी ज्ञान ब्लॉग लेख
              </a>
              <a
                href={getSarkariKaamPath()}
                onClick={(e) => {
                  if (onOpenSarkariKaam) {
                    e.preventDefault();
                    onOpenSarkariKaam();
                  }
                }}
                style={{ color: '#5eead4', fontWeight: 600, textDecoration: 'underline' }}
              >
                Sarkari Kaam पोर्टल
              </a>
            </div>
          </div>
          <div style={{ fontSize: '0.78rem', color: '#94a3b8', fontWeight: 600 }}>
            &copy; {currentYear} SAINIWALAA Deals
          </div>
        </div>
      </footer>
    </div>
  );
};
