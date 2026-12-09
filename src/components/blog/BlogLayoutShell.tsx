import React from 'react';
import { BookOpen } from 'lucide-react';

interface BlogLayoutShellProps {
  onBack: () => void;
  children: React.ReactNode;
}

export const BlogLayoutShell: React.FC<BlogLayoutShellProps> = ({ onBack, children }) => {
  return (
    <div
      style={{
        minHeight: '100vh',
        display: 'flex',
        flexDirection: 'column',
        backgroundColor: 'var(--color-surface)',
        color: 'var(--color-text-main)'
      }}
    >
      {/* Clean Blog-Only Sticky Top Bar (Zero Shopping/Product Controls) */}
      <header
        style={{
          position: 'sticky',
          top: 0,
          zIndex: 40,
          backgroundColor: 'var(--color-navy-dark)',
          color: '#ffffff',
          borderBottom: '1px solid #1e293b',
          boxShadow: '0 4px 18px rgba(15, 23, 42, 0.16)'
        }}
      >
        <div style={{ height: '3px', background: 'linear-gradient(90deg, #f59e0b, #fbbf24, #f59e0b)' }} />
        <div
          style={{
            maxWidth: '1160px',
            margin: '0 auto',
            padding: '12px 16px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: '12px'
          }}
        >
          <button
            type="button"
            onClick={onBack}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '8px',
              backgroundColor: 'var(--color-navy-surface)',
              color: '#fbbf24',
              border: '1px solid #334155',
              padding: '9px 16px',
              borderRadius: '10px',
              fontSize: '0.9rem',
              fontWeight: 700,
              minHeight: '42px',
              transition: 'background-color 0.15s ease'
            }}
          >
            <span>← वापस जाएँ</span>
          </button>

          <div style={{ display: 'flex', alignItems: 'center', gap: '9px' }}>
            <div
              style={{
                width: '34px',
                height: '34px',
                borderRadius: '9px',
                background: 'linear-gradient(135deg, #fbbf24, #f59e0b)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                flexShrink: 0
              }}
            >
              <BookOpen size={18} color="#0f172a" />
            </div>
            <div style={{ textAlign: 'right' }}>
              <div style={{ fontSize: '0.95rem', fontWeight: 800, color: '#ffffff', lineHeight: 1.15 }}>
                SAINIWALAA <span style={{ color: '#fbbf24' }}>ज्ञान ब्लॉग</span>
              </div>
              <div style={{ fontSize: '0.7rem', color: '#94a3b8', fontWeight: 500 }}>
                सरल हिंदी जानकारी और उपयोगी वेबसाइट्स
              </div>
            </div>
          </div>
        </div>
      </header>

      <main style={{ flexGrow: 1 }}>{children}</main>

      {/* Clean Minimal Blog-Only Footer */}
      <footer
        style={{
          backgroundColor: 'var(--color-navy-darker)',
          color: '#94a3b8',
          borderTop: '1px solid #1e293b',
          marginTop: '48px',
          padding: '24px 16px',
          textAlign: 'center',
          fontSize: '0.78rem',
          lineHeight: 1.6
        }}
      >
        <div style={{ maxWidth: '960px', margin: '0 auto' }}>
          <p style={{ color: '#cbd5e1', fontWeight: 600, marginBottom: '6px' }}>
            SAINIWALAA ज्ञान ब्लॉग — सरकारी पोर्टल, करियर, डिजिटल कौशल और ऑनलाइन जानकारी की हिंदी मार्गदर्शिका
          </p>
          <p style={{ fontSize: '0.74rem', color: '#64748b' }}>
            &copy; {new Date().getFullYear()} SAINIWALAA Deals. सभी आधिकारिक वेबसाइट नियमों और तिथियों की पुष्टि संबंधित मूल पोर्टल पर अवश्य करें।
          </p>
        </div>
      </footer>
    </div>
  );
};
