import React from 'react';
import { ArrowLeft, FileText, AlertTriangle, ExternalLink } from 'lucide-react';
import { getInfoPageSections, INFO_PAGES_META } from '../data/sitePages';
import { getInfoPagePath, INFO_PAGE_SLUGS, InfoPageSlug } from '../utils/urlUtils';

interface InfoPageViewProps {
  slug: InfoPageSlug;
  liveCategories: string[];
  liveMarkets: string[];
  onBackHome: () => void;
  onNavigatePage: (slug: InfoPageSlug) => void;
}

export const InfoPageView: React.FC<InfoPageViewProps> = ({
  slug,
  liveCategories,
  liveMarkets,
  onBackHome,
  onNavigatePage
}) => {
  const meta = INFO_PAGES_META[slug];
  const sections = getInfoPageSections(slug, liveCategories, liveMarkets);

  return (
    <article style={{ maxWidth: '920px', margin: '24px auto', padding: '0 16px' }}>
      <div style={{ marginBottom: '16px' }}>
        <button
          type="button"
          onClick={onBackHome}
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: '6px',
            fontSize: '0.85rem',
            fontWeight: 700,
            color: 'var(--color-text-main)',
            backgroundColor: '#ffffff',
            border: '1px solid var(--color-border)',
            padding: '8px 14px',
            borderRadius: '10px'
          }}
        >
          <ArrowLeft size={16} />
          <span>Back to All Deals</span>
        </button>
      </div>

      <div
        className="info-page-card"
        style={{
          backgroundColor: '#ffffff',
          borderRadius: '20px',
          border: '1px solid var(--color-border)',
          boxShadow: '0 8px 24px rgba(15, 17, 26, 0.04)',
          minWidth: 0,
          overflowWrap: 'anywhere'
        }}
      >
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: '10px',
            marginBottom: '10px'
          }}
        >
          <div
            style={{
              width: '36px',
              height: '36px',
              borderRadius: '10px',
              backgroundColor: '#FEF3C7',
              color: '#B45309',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              flexShrink: 0
            }}
          >
            <FileText size={18} />
          </div>
          <h1
            style={{
              fontSize: 'clamp(1.35rem, 2.5vw, 1.75rem)',
              fontWeight: 800,
              color: 'var(--color-text-main)',
              lineHeight: 1.25
            }}
          >
            {meta.title}
          </h1>
        </div>

        <p
          style={{
            fontSize: '0.92rem',
            color: 'var(--color-text-muted)',
            marginBottom: '22px',
            paddingBottom: '16px',
            borderBottom: '1px solid var(--color-border)',
            lineHeight: 1.6
          }}
        >
          {meta.seoDescription}
        </p>

        <div style={{ display: 'flex', flexDirection: 'column', gap: '22px' }}>
          {sections.map((section, idx) => (
            <section key={idx}>
              <h2
                style={{
                  fontSize: '1.08rem',
                  fontWeight: 700,
                  color: 'var(--color-text-main)',
                  marginBottom: '8px',
                  lineHeight: 1.35
                }}
              >
                {section.heading}
              </h2>

              <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                {section.paragraphs.map((p, pIdx) => (
                  <p
                    key={pIdx}
                    style={{
                      fontSize: '0.92rem',
                      color: '#334155',
                      lineHeight: 1.75
                    }}
                  >
                    {p}
                  </p>
                ))}
              </div>

              {section.bullets && section.bullets.length > 0 && (
                <ul
                  style={{
                    marginTop: '10px',
                    paddingLeft: '20px',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: '6px',
                    color: '#334155',
                    fontSize: '0.9rem',
                    lineHeight: 1.65
                  }}
                >
                  {section.bullets.map((item, bIdx) => (
                    <li key={bIdx}>{item}</li>
                  ))}
                </ul>
              )}

              {section.links && section.links.length > 0 && (
                <div
                  style={{
                    marginTop: '12px',
                    display: 'flex',
                    flexWrap: 'wrap',
                    gap: '10px'
                  }}
                >
                  {section.links.map((linkItem) => (
                    <a
                      key={linkItem.href}
                      href={linkItem.href}
                      target="_blank"
                      rel="noopener noreferrer"
                      style={{
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: '6px',
                        padding: '8px 14px',
                        borderRadius: '10px',
                        backgroundColor: '#0f172a',
                        color: '#ffffff',
                        fontSize: '0.85rem',
                        fontWeight: 700,
                        textDecoration: 'none',
                        maxWidth: '100%',
                        overflowWrap: 'anywhere'
                      }}
                    >
                      <span>{linkItem.label}</span>
                      <ExternalLink size={14} style={{ flexShrink: 0 }} />
                    </a>
                  ))}
                </div>
              )}

              {section.notice && (
                <div
                  style={{
                    marginTop: '14px',
                    padding: '14px 16px',
                    borderRadius: '12px',
                    backgroundColor: '#FEF3C7',
                    border: '1px solid #FDE68A',
                    color: '#92400E',
                    display: 'flex',
                    alignItems: 'flex-start',
                    gap: '10px',
                    fontSize: '0.88rem',
                    lineHeight: 1.6
                  }}
                >
                  <AlertTriangle size={18} style={{ flexShrink: 0, marginTop: '2px' }} />
                  <span>{section.notice}</span>
                </div>
              )}
            </section>
          ))}
        </div>

        {/* Cross-links between public policy/info pages */}
        <div
          style={{
            marginTop: '28px',
            paddingTop: '18px',
            borderTop: '1px solid var(--color-border)',
            display: 'flex',
            flexWrap: 'wrap',
            gap: '8px'
          }}
        >
          {INFO_PAGE_SLUGS.map(otherSlug => {
            const isCurrent = otherSlug === slug;
            const pageMeta = INFO_PAGES_META[otherSlug];
            return (
              <a
                key={otherSlug}
                href={getInfoPagePath(otherSlug)}
                aria-current={isCurrent ? 'page' : undefined}
                onClick={(e) => {
                  e.preventDefault();
                  onNavigatePage(otherSlug);
                }}
                style={{
                  fontSize: '0.8rem',
                  fontWeight: isCurrent ? 700 : 600,
                  padding: '6px 12px',
                  borderRadius: '20px',
                  backgroundColor: isCurrent ? 'var(--color-saffron)' : '#f8fafc',
                  color: isCurrent ? '#0f172a' : 'var(--color-text-muted)',
                  border: `1px solid ${isCurrent ? 'var(--color-saffron)' : 'var(--color-border)'}`
                }}
              >
                {pageMeta.navLabel}
              </a>
            );
          })}
        </div>
      </div>
    </article>
  );
};
