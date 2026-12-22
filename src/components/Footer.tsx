import React, { useEffect, useState } from 'react';
import { FooterItem } from '../types/deals';
import { INFO_PAGES_META } from '../data/sitePages';
import {
  getCommunityPath,
  getInfoPagePath,
  getResourcesPath,
  getSarkariKaamPath,
  INFO_PAGE_SLUGS,
  InfoPageSlug
} from '../utils/urlUtils';
import { SiteActivityStats } from '../services/activityService';
import {
  BookOpen,
  Landmark,
  ShoppingBag,
  ShieldCheck,
  Zap,
  Sparkles,
  Heart,
  Users,
  Eye,
  MousePointerClick
} from 'lucide-react';

interface FooterProps {
  footerPages: FooterItem[];
  onSelectPage: (p: FooterItem) => void;
  onNavigateInfoPage: (slug: InfoPageSlug) => void;
  onNavigateResources: () => void;
  onNavigateSarkariKaam?: () => void;
  onNavigateCommunity?: () => void;
  onSelectMarket: (market: string) => void;
  activityStats: SiteActivityStats;
}

const COVERED_SHEET_NAMES = new Set([
  'about',
  'about us',
  'contact',
  'contact us',
  'privacy policy',
  'affiliate disclosure',
  'terms and conditions',
  'terms & conditions'
]);

const FOOTER_HIGHLIGHTS = [
  {
    title: 'Daily Live Deals',
    subtitle: 'Curated offers from Amazon, Flipkart & Meesho',
    iconBg: 'rgba(245, 158, 11, 0.14)',
    iconColor: '#f59e0b',
    Icon: Zap
  },
  {
    title: 'Direct Official Stores',
    subtitle: 'Shop securely on verified retailer platforms',
    iconBg: 'rgba(16, 185, 129, 0.14)',
    iconColor: '#10b981',
    Icon: ShieldCheck
  },
  {
    title: 'Maximum Savings',
    subtitle: 'Top discount tags, coupon codes & price drops',
    iconBg: 'rgba(236, 72, 153, 0.14)',
    iconColor: '#ec4899',
    Icon: Sparkles
  },
  {
    title: '100% Free For Shoppers',
    subtitle: 'No subscription or hidden markups ever',
    iconBg: 'rgba(59, 130, 246, 0.14)',
    iconColor: '#3b82f6',
    Icon: Heart
  }
];

const FOOTER_MARKETPLACES = [
  { id: 'Amazon', label: 'Amazon India', dot: '#ff9900' },
  { id: 'Flipkart', label: 'Flipkart', dot: '#2563eb' },
  { id: 'Meesho', label: 'Meesho', dot: '#ec4899' },
  { id: 'AJIO', label: 'Ajio', dot: '#475569' }
];

export interface FooterPortalButtonMeta {
  id: 'resources' | 'sarkari-kaam' | 'community';
  label: string;
  subtitle: string;
  href: string;
}

export const FOOTER_PORTAL_BUTTONS: FooterPortalButtonMeta[] = [
  {
    id: 'resources',
    label: 'हिंदी ब्लॉग',
    subtitle: 'Shopping Guides & Tools',
    href: getResourcesPath()
  },
  {
    id: 'sarkari-kaam',
    label: 'सरकारी काम',
    subtitle: 'Forms, Yojana & Links',
    href: getSarkariKaamPath()
  },
  {
    id: 'community',
    label: 'Community',
    subtitle: 'Deals Forum & Q&A',
    href: getCommunityPath()
  }
];

export const Footer: React.FC<FooterProps> = ({
  footerPages,
  onSelectPage,
  onNavigateInfoPage,
  onNavigateResources,
  onNavigateSarkariKaam,
  onNavigateCommunity,
  onSelectMarket,
  activityStats
}) => {
  const [currentYear, setCurrentYear] = useState<number>(2026);

  useEffect(() => {
    setCurrentYear(new Date().getFullYear());
  }, []);

  const extraSheetPages = footerPages.filter(page => {
    const name = (page['PAGE NAME'] || '').trim().toLowerCase();
    return Boolean(name) && !COVERED_SHEET_NAMES.has(name);
  });

  return (
    <footer
      className="mobile-footer-spacer"
      style={{
        backgroundColor: 'var(--color-navy-darker)',
        color: '#ffffff',
        marginTop: '48px',
        paddingTop: '36px',
        paddingLeft: '16px',
        paddingRight: '16px',
        borderTop: '1px solid #1e293b'
      }}
    >
      <div style={{ maxWidth: '1440px', margin: '0 auto' }}>
        {/* Row 1: 4 Feature Highlight Cards */}
        <div className="footer-highlights-grid">
          {FOOTER_HIGHLIGHTS.map(card => {
            const Icon = card.Icon;
            return (
              <div
                key={card.title}
                style={{
                  backgroundColor: '#131b2e',
                  border: '1px solid #1e293b',
                  borderRadius: '14px',
                  padding: '16px 18px',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '14px'
                }}
              >
                <div
                  style={{
                    width: '40px',
                    height: '40px',
                    borderRadius: '11px',
                    backgroundColor: card.iconBg,
                    color: card.iconColor,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    flexShrink: 0
                  }}
                >
                  <Icon size={18} />
                </div>
                <div>
                  <div style={{ fontSize: '0.88rem', fontWeight: 700, color: '#f8fafc', marginBottom: '2px' }}>
                    {card.title}
                  </div>
                  <div style={{ fontSize: '0.75rem', color: '#94a3b8', lineHeight: 1.4 }}>
                    {card.subtitle}
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        {/* Row 2: 4-Column Navigation & Brand Grid */}
        <div className="footer-main-grid">
          {/* Column 1: Brand + Social Channels */}
          <div style={{ minWidth: 0 }}>
            <div style={{ display: 'inline-flex', alignItems: 'center', flexWrap: 'wrap', gap: '10px', marginBottom: '12px' }}>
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
                <ShoppingBag size={18} color="#0f172a" strokeWidth={2.2} />
              </div>
              <span style={{ fontSize: '1.15rem', fontWeight: 800, color: '#ffffff', letterSpacing: '0.3px' }}>
                SAINIWALAA DEALS
              </span>
            </div>

            <p style={{ color: '#94a3b8', fontSize: '0.8rem', lineHeight: 1.65, maxWidth: '340px', marginBottom: '14px' }}>
              Amazon, Flipkart &amp; Meesho ke behtareen products aur verified deals ek jagah. Discover smart shopping with SAINIWALAA (sainiwalaa.in).
            </p>

            <div style={{ marginBottom: '18px' }}>
              <span
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '6px',
                  backgroundColor: '#131b2e',
                  border: '1px solid #1e293b',
                  borderRadius: '999px',
                  padding: '6px 14px',
                  fontSize: '0.76rem',
                  fontWeight: 600,
                  color: '#fbbf24'
                }}
              >
                <Zap size={13} />
                <span>India&apos;s Smart Shopping Companion</span>
              </span>
            </div>

            <div
              style={{
                fontSize: '0.68rem',
                fontWeight: 800,
                letterSpacing: '0.8px',
                color: '#64748b',
                textTransform: 'uppercase',
                marginBottom: '10px',
                paddingTop: '12px',
                borderTop: '1px solid #1e293b',
                maxWidth: '280px'
              }}
            >
              OFFICIAL SOCIAL CHANNELS
            </div>

            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
              <a
                href="https://www.instagram.com/sainiwalaa.in/"
                target="_blank"
                rel="noopener noreferrer"
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '7px',
                  backgroundColor: '#131b2e',
                  border: '1px solid #1e293b',
                  borderRadius: '10px',
                  padding: '8px 13px',
                  fontSize: '0.78rem',
                  fontWeight: 600,
                  color: '#e2e8f0'
                }}
              >
                <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="#ec4899" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <rect width="20" height="20" x="2" y="2" rx="5" ry="5" />
                  <path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z" />
                  <line x1="17.5" x2="17.51" y1="6.5" y2="6.5" />
                </svg>
                <span>@sainiwalaa.in</span>
              </a>

              <a
                href="https://www.youtube.com/@SAINIWALAA"
                target="_blank"
                rel="noopener noreferrer"
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '7px',
                  backgroundColor: '#131b2e',
                  border: '1px solid #1e293b',
                  borderRadius: '10px',
                  padding: '8px 13px',
                  fontSize: '0.78rem',
                  fontWeight: 600,
                  color: '#e2e8f0'
                }}
              >
                <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="#ef4444" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <path d="M2.5 17a24.12 24.12 0 0 1 0-10 2 2 0 0 1 1.4-1.4 49.56 49.56 0 0 1 16.2 0A2 2 0 0 1 21.5 7a24.12 24.12 0 0 1 0 10 2 2 0 0 1-1.4 1.4 49.55 49.55 0 0 1-16.2 0A2 2 0 0 1 2.5 17" />
                  <path d="m10 15 5-3-5-3v6Z" fill="#ef4444" stroke="none" />
                </svg>
                <span>SAINIWALAA</span>
              </a>
            </div>
          </div>

          {/* Column 2: Marketplaces We Cover */}
          <div style={{ minWidth: 0 }}>
            <h3
              style={{
                fontSize: '0.76rem',
                fontWeight: 800,
                letterSpacing: '0.7px',
                color: '#ffffff',
                textTransform: 'uppercase',
                marginBottom: '14px'
              }}
            >
              MARKETPLACES WE COVER
            </h3>
            <ul style={{ listStyle: 'none', display: 'flex', flexDirection: 'column', gap: '10px' }}>
              {FOOTER_MARKETPLACES.map(mp => (
                <li key={mp.id}>
                  <button
                    type="button"
                    className="footer-nav-link"
                    onClick={() => {
                      onSelectMarket(mp.id);
                      window.scrollTo({ top: 0, behavior: 'smooth' });
                    }}
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '9px',
                      color: '#cbd5e1',
                      fontSize: '0.82rem',
                      fontWeight: 500
                    }}
                    onMouseEnter={(e) => ((e.currentTarget as HTMLElement).style.color = '#fbbf24')}
                    onMouseLeave={(e) => ((e.currentTarget as HTMLElement).style.color = '#cbd5e1')}
                  >
                    <span
                      aria-hidden="true"
                      style={{
                        width: '8px',
                        height: '8px',
                        borderRadius: '50%',
                        backgroundColor: mp.dot
                      }}
                    />
                    <span>{mp.label}</span>
                  </button>
                </li>
              ))}
            </ul>
          </div>

          {/* Column 3: Company & Policies */}
          <div style={{ minWidth: 0 }}>
            <h3
              style={{
                fontSize: '0.76rem',
                fontWeight: 800,
                letterSpacing: '0.7px',
                color: '#ffffff',
                textTransform: 'uppercase',
                marginBottom: '14px'
              }}
            >
              COMPANY &amp; POLICIES
            </h3>
            <nav aria-label="Footer navigation" style={{ display: 'flex', flexDirection: 'column', gap: '10px', alignItems: 'flex-start' }}>
              {INFO_PAGE_SLUGS.map(slug => {
                const pageMeta = INFO_PAGES_META[slug];
                return (
                  <a
                    key={slug}
                    href={getInfoPagePath(slug)}
                    className="footer-nav-link"
                    onClick={(e) => {
                      e.preventDefault();
                      onNavigateInfoPage(slug);
                    }}
                    style={{
                      color: '#f59e0b',
                      fontSize: '0.82rem',
                      fontWeight: 600,
                      transition: 'color 0.15s ease'
                    }}
                    onMouseEnter={(e) => ((e.currentTarget as HTMLElement).style.color = '#fde68a')}
                    onMouseLeave={(e) => ((e.currentTarget as HTMLElement).style.color = '#f59e0b')}
                  >
                    {pageMeta.navLabel}
                  </a>
                );
              })}

              {extraSheetPages.map((page, idx) => (
                <button
                  type="button"
                  key={idx}
                  className="footer-nav-link"
                  onClick={() => onSelectPage(page)}
                  style={{
                    color: '#f59e0b',
                    fontSize: '0.82rem',
                    fontWeight: 600,
                    transition: 'color 0.15s ease'
                  }}
                  onMouseEnter={(e) => ((e.currentTarget as HTMLElement).style.color = '#fde68a')}
                  onMouseLeave={(e) => ((e.currentTarget as HTMLElement).style.color = '#f59e0b')}
                >
                  {page['PAGE NAME']}
                </button>
              ))}
            </nav>
          </div>

          {/* Column 4: How Deals Work */}
          <div style={{ minWidth: 0 }}>
            <h3
              style={{
                fontSize: '0.76rem',
                fontWeight: 800,
                letterSpacing: '0.7px',
                color: '#ffffff',
                textTransform: 'uppercase',
                marginBottom: '14px'
              }}
            >
              HOW DEALS WORK
            </h3>
            <p style={{ color: '#94a3b8', fontSize: '0.8rem', lineHeight: 1.65, marginBottom: '12px' }}>
              Public deals ko curate karke official retailer/store links par direct redirect kiya jata hai.
            </p>
            <p style={{ color: '#64748b', fontSize: '0.78rem', lineHeight: 1.6 }}>
              Prices, availability aur coupons marketplace ke according change ho sakte hain.
            </p>
          </div>
        </div>

        {/* Dedicated Explore Portals Navigation Button Strip */}
        <nav className="footer-portals-strip" aria-label="Explore SAINIWALAA portals">
          <div className="footer-portals-heading">
            EXPLORE SAINIWALAA PORTALS
          </div>
          <div className="footer-portals-buttons">
            <a
              href={getResourcesPath()}
              className="footer-portal-btn footer-portal-btn--amber"
              onClick={(e) => {
                e.preventDefault();
                onNavigateResources();
              }}
            >
              <BookOpen size={17} aria-hidden="true" />
              <span className="footer-portal-btn-text">
                <strong>हिंदी ब्लॉग</strong>
                <span>Guides &amp; Helpful Sites</span>
              </span>
            </a>

            <a
              href={getSarkariKaamPath()}
              className="footer-portal-btn footer-portal-btn--teal"
              onClick={(e) => {
                if (onNavigateSarkariKaam) {
                  e.preventDefault();
                  onNavigateSarkariKaam();
                }
              }}
            >
              <Landmark size={17} aria-hidden="true" />
              <span className="footer-portal-btn-text">
                <strong>सरकारी काम</strong>
                <span>Sarkari Yojana &amp; Forms</span>
              </span>
            </a>

            <a
              href={getCommunityPath()}
              className="footer-portal-btn footer-portal-btn--gold"
              onClick={(e) => {
                if (onNavigateCommunity) {
                  e.preventDefault();
                  onNavigateCommunity();
                }
              }}
            >
              <Users size={17} aria-hidden="true" />
              <span className="footer-portal-btn-text">
                <strong>Community</strong>
                <span>Member Forum &amp; Reviews</span>
              </span>
            </a>
          </div>
        </nav>

        {/* Row 3: Site Activity Strip */}
        <div
          style={{
            borderTop: '1px solid #1e293b',
            borderBottom: '1px solid #1e293b',
            padding: '12px 0',
            display: 'flex',
            flexWrap: 'wrap',
            alignItems: 'center',
            justifyContent: 'center',
            gap: '16px',
            fontSize: '0.76rem',
            color: '#94a3b8'
          }}
        >
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', fontWeight: 700, color: '#e2e8f0' }}>
            <span aria-hidden="true" style={{ width: '7px', height: '7px', borderRadius: '50%', backgroundColor: '#10b981' }} />
            <span>Site Activity</span>
          </span>
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: '5px' }}>
            <Users size={13} color="#64748b" />
            <span>
              Visitors: <strong style={{ color: '#f8fafc' }}>{activityStats.visitors}</strong>
            </span>
          </span>
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: '5px' }}>
            <Eye size={13} color="#64748b" />
            <span>
              Product Views: <strong style={{ color: '#f8fafc' }}>{activityStats.productViews}</strong>
            </span>
          </span>
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: '5px' }}>
            <MousePointerClick size={13} color="#64748b" />
            <span>
              Marketplace Clicks: <strong style={{ color: '#f8fafc' }}>{activityStats.marketplaceClicks}</strong>
            </span>
          </span>
        </div>

        {/* Row 4: Copyright */}
        <div
          style={{
            paddingTop: '16px',
            display: 'flex',
            flexWrap: 'wrap',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: '10px',
            fontSize: '0.74rem',
            color: '#64748b'
          }}
        >
          <div>
            &copy; {currentYear} SAINIWALAA (sainiwalaa.in) &bull; SAINIWALAA Deals. All rights reserved.
          </div>
          <div>
            India&apos;s Smart Shopping Companion &bull; Official retailer redirection
          </div>
        </div>
      </div>
    </footer>
  );
};
