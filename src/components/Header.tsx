import React, { useRef } from 'react';
import { Search, X, Heart, RefreshCw, ShoppingBag, Flame, Check } from 'lucide-react';

interface HeaderProps {
  searchQuery: string;
  onSearchChange: (q: string) => void;
  wishlistCount: number;
  onlyWishlist: boolean;
  onToggleWishlist: () => void;
  isRefreshing: boolean;
  onRefresh: () => void;
  onLogoClick: () => void;
  searchInputRef?: React.RefObject<HTMLInputElement>;
}

export const Header: React.FC<HeaderProps> = ({
  searchQuery,
  onSearchChange,
  wishlistCount,
  onlyWishlist,
  onToggleWishlist,
  isRefreshing,
  onRefresh,
  onLogoClick,
  searchInputRef: externalSearchRef
}) => {
  const internalRef = useRef<HTMLInputElement>(null);
  const searchInputRef = externalSearchRef || internalRef;

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (searchQuery.trim()) {
      onSearchChange(searchQuery);
    } else {
      searchInputRef.current?.focus();
    }
  };

  return (
    <header style={{ backgroundColor: 'var(--color-navy-dark)', color: '#ffffff' }}>
      {/* Original Top Amber Announcement Bar */}
      <div
        style={{
          backgroundColor: '#f59e0b',
          color: '#0f172a',
          borderBottom: '1px solid #d97706'
        }}
      >
        <div
          style={{
            maxWidth: '1440px',
            margin: '0 auto',
            padding: '5px 16px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: '12px',
            fontSize: '0.75rem'
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', minWidth: 0 }}>
            <span
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '4px',
                backgroundColor: '#0f172a',
                color: '#fbbf24',
                fontWeight: 800,
                fontSize: '0.68rem',
                padding: '2px 9px',
                borderRadius: '999px',
                whiteSpace: 'nowrap',
                flexShrink: 0
              }}
            >
              <Flame size={11} fill="#fbbf24" color="#fbbf24" />
              <span>LIVE OFFERS</span>
            </span>
            <span
              style={{
                fontWeight: 700,
                whiteSpace: 'nowrap',
                overflow: 'hidden',
                textOverflow: 'ellipsis'
              }}
            >
              Amazon, Flipkart &amp; Meesho ke behtareen products aur verified deals ek jagah!
            </span>
          </div>

          <div className="top-announcement-checks" style={{ fontWeight: 700, whiteSpace: 'nowrap' }}>
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
              <Check size={13} strokeWidth={2.8} /> 100% Verified Deals
            </span>
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
              <Check size={13} strokeWidth={2.8} /> Direct Store Links
            </span>
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
              <Check size={13} strokeWidth={2.8} /> Zero Extra Fees
            </span>
          </div>
        </div>
      </div>

      {/* Main Dark Navy Header Bar */}
      <div style={{ maxWidth: '1440px', margin: '0 auto', padding: '12px 16px' }}>
        <div className="header-main-row">
          {/* Brand Logo */}
          <button
            type="button"
            onClick={onLogoClick}
            aria-label="SAINIWALAA Deals Home"
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '10px',
              textAlign: 'left',
              color: '#ffffff',
              flexShrink: 0
            }}
          >
            <div
              style={{
                width: '40px',
                height: '40px',
                borderRadius: '11px',
                background: 'linear-gradient(135deg, #fbbf24, #f59e0b)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                boxShadow: '0 4px 12px rgba(245, 158, 11, 0.28)',
                flexShrink: 0
              }}
            >
              <ShoppingBag size={21} color="#0f172a" strokeWidth={2.2} />
            </div>
            <div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                <span
                  style={{
                    fontSize: '1.25rem',
                    fontWeight: 800,
                    color: '#ffffff',
                    letterSpacing: '0.3px',
                    lineHeight: 1.1
                  }}
                >
                  SAINIWALAA
                </span>
                <span
                  style={{
                    fontSize: '0.65rem',
                    fontWeight: 900,
                    backgroundColor: '#f59e0b',
                    color: '#0f172a',
                    padding: '2px 7px',
                    borderRadius: '5px',
                    letterSpacing: '0.5px',
                    lineHeight: 1.2
                  }}
                >
                  DEALS
                </span>
              </div>
              <div style={{ fontSize: '0.72rem', color: '#94a3b8', fontWeight: 500 }}>
                Best Deals, Smart Shopping
              </div>
            </div>
          </button>

          {/* Search Bar with Integrated Amber Search Button */}
          <form onSubmit={handleSearchSubmit} className="header-search-wrap">
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                height: '44px',
                backgroundColor: 'var(--color-navy-surface)',
                border: '1px solid #334155',
                borderRadius: '10px',
                overflow: 'hidden'
              }}
            >
              <div
                style={{
                  paddingLeft: '14px',
                  paddingRight: '8px',
                  display: 'flex',
                  alignItems: 'center',
                  color: '#94a3b8',
                  flexShrink: 0
                }}
              >
                <Search size={17} color="#f59e0b" />
              </div>

              <input
                ref={searchInputRef}
                id="main-deal-search-input"
                type="text"
                value={searchQuery}
                onChange={(e) => onSearchChange(e.target.value)}
                placeholder="Search deals across Amazon, Flipkart, Meesho... (e.g. kurti, shoes, under 500)"
                aria-label="Search deals"
                style={{
                  flex: 1,
                  minWidth: 0,
                  height: '100%',
                  background: 'transparent',
                  border: 'none',
                  outline: 'none',
                  color: '#ffffff',
                  fontSize: '0.88rem',
                  fontFamily: 'inherit'
                }}
              />

              {searchQuery && (
                <button
                  type="button"
                  onClick={() => {
                    onSearchChange('');
                    searchInputRef.current?.focus();
                  }}
                  aria-label="Clear search"
                  style={{
                    color: '#94a3b8',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    padding: '0 10px',
                    height: '100%'
                  }}
                >
                  <X size={16} />
                </button>
              )}

              <button
                type="submit"
                style={{
                  height: '100%',
                  padding: '0 18px',
                  backgroundColor: '#f59e0b',
                  color: '#0f172a',
                  fontSize: '0.86rem',
                  fontWeight: 800,
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '6px',
                  whiteSpace: 'nowrap',
                  flexShrink: 0
                }}
              >
                <Search size={15} strokeWidth={2.5} />
                <span>Search</span>
              </button>
            </div>
          </form>

          {/* Right Action Buttons: Sync Deals & Saved Wishlist */}
          <div className="header-actions-wrap">
            <button
              type="button"
              onClick={onRefresh}
              disabled={isRefreshing}
              title="Sync Deals from Google Sheets"
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: '7px',
                height: '42px',
                padding: '0 14px',
                borderRadius: '10px',
                backgroundColor: 'var(--color-navy-surface)',
                border: '1px solid #334155',
                color: '#e2e8f0',
                fontSize: '0.8rem',
                fontWeight: 600,
                cursor: isRefreshing ? 'wait' : 'pointer',
                whiteSpace: 'nowrap'
              }}
            >
              <RefreshCw
                size={15}
                style={{ animation: isRefreshing ? 'spin 1s linear infinite' : 'none' }}
              />
              <span className="header-btn-text">{isRefreshing ? 'Syncing...' : 'Sync Deals'}</span>
            </button>

            <button
              type="button"
              onClick={onToggleWishlist}
              title="Saved Wishlist"
              style={{
                position: 'relative',
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: '8px',
                height: '42px',
                padding: '0 14px',
                borderRadius: '10px',
                backgroundColor: onlyWishlist ? '#e11d48' : 'var(--color-navy-surface)',
                border: `1px solid ${onlyWishlist ? '#fb7185' : '#334155'}`,
                color: '#ffffff',
                whiteSpace: 'nowrap',
                transition: 'all 0.15s ease'
              }}
            >
              <Heart
                size={16}
                fill={onlyWishlist ? '#ffffff' : 'none'}
                color={onlyWishlist ? '#ffffff' : '#cbd5e1'}
              />
              <span
                className="header-btn-text"
                style={{
                  flexDirection: 'column',
                  alignItems: 'flex-start',
                  lineHeight: 1.15,
                  textAlign: 'left'
                }}
              >
                <span style={{ fontSize: '0.64rem', color: onlyWishlist ? '#ffe4e6' : '#94a3b8', fontWeight: 500 }}>
                  Saved
                </span>
                <span style={{ fontSize: '0.78rem', fontWeight: 700, color: '#ffffff' }}>
                  Wishlist ({wishlistCount})
                </span>
              </span>
              {wishlistCount > 0 && (
                <span
                  style={{
                    position: 'absolute',
                    top: '-5px',
                    right: '-5px',
                    backgroundColor: '#f59e0b',
                    color: '#0f172a',
                    fontSize: '0.68rem',
                    fontWeight: 800,
                    minWidth: '18px',
                    height: '18px',
                    padding: '0 4px',
                    borderRadius: '999px',
                    display: 'inline-flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    boxShadow: '0 2px 6px rgba(0,0,0,0.25)'
                  }}
                >
                  {wishlistCount}
                </span>
              )}
            </button>
          </div>
        </div>
      </div>
    </header>
  );
};
