import React from 'react';
import { Home, Crown, Search, Heart, RefreshCw } from 'lucide-react';

interface MobileBottomNavProps {
  isHomeActive: boolean;
  onlyTopPicks: boolean;
  onlyWishlist: boolean;
  wishlistCount: number;
  isRefreshing: boolean;
  onHomeClick: () => void;
  onToggleTopPicks: () => void;
  onFocusSearch: () => void;
  onToggleWishlist: () => void;
  onRefresh: () => void;
}

export const MobileBottomNav: React.FC<MobileBottomNavProps> = ({
  isHomeActive,
  onlyTopPicks,
  onlyWishlist,
  wishlistCount,
  isRefreshing,
  onHomeClick,
  onToggleTopPicks,
  onFocusSearch,
  onToggleWishlist,
  onRefresh
}) => {
  return (
    <nav aria-label="Mobile quick navigation" className="mobile-bottom-nav">
      <button
        type="button"
        aria-current={isHomeActive ? 'page' : undefined}
        onClick={onHomeClick}
        style={{
          flex: 1,
          minHeight: '54px',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          gap: '3px',
          color: isHomeActive ? '#fbbf24' : '#94a3b8',
          fontSize: '0.68rem',
          fontWeight: isHomeActive ? 700 : 500
        }}
      >
        <Home size={18} />
        <span>Home</span>
      </button>

      <button
        type="button"
        aria-pressed={onlyTopPicks}
        onClick={onToggleTopPicks}
        style={{
          flex: 1,
          minHeight: '54px',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          gap: '3px',
          color: onlyTopPicks ? '#fbbf24' : '#94a3b8',
          fontSize: '0.68rem',
          fontWeight: onlyTopPicks ? 700 : 500
        }}
      >
        <Crown size={18} />
        <span>Top Picks</span>
      </button>

      <button
        type="button"
        onClick={onFocusSearch}
        style={{
          flex: 1,
          minHeight: '54px',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          gap: '3px',
          color: '#94a3b8',
          fontSize: '0.68rem',
          fontWeight: 500
        }}
      >
        <Search size={18} />
        <span>Search</span>
      </button>

      <button
        type="button"
        aria-pressed={onlyWishlist}
        aria-label={`Saved Wishlist (${wishlistCount} items)`}
        onClick={onToggleWishlist}
        style={{
          flex: 1,
          minHeight: '54px',
          position: 'relative',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          gap: '3px',
          color: onlyWishlist ? '#fb7185' : '#94a3b8',
          fontSize: '0.68rem',
          fontWeight: onlyWishlist ? 700 : 500
        }}
      >
        <div style={{ position: 'relative', display: 'inline-flex' }}>
          <Heart size={18} fill={onlyWishlist ? '#fb7185' : 'none'} />
          {wishlistCount > 0 && (
            <span
              style={{
                position: 'absolute',
                top: '-5px',
                right: '-8px',
                backgroundColor: '#f59e0b',
                color: '#0f172a',
                fontSize: '0.62rem',
                fontWeight: 800,
                minWidth: '15px',
                height: '15px',
                borderRadius: '999px',
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'center',
                padding: '0 3px'
              }}
            >
              {wishlistCount}
            </span>
          )}
        </div>
        <span>Saved</span>
      </button>

      <button
        type="button"
        aria-label={isRefreshing ? 'Syncing deals' : 'Sync deals'}
        onClick={onRefresh}
        disabled={isRefreshing}
        style={{
          flex: 1,
          minHeight: '54px',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          gap: '3px',
          color: '#94a3b8',
          fontSize: '0.68rem',
          fontWeight: 500
        }}
      >
        <RefreshCw
          size={18}
          style={{ animation: isRefreshing ? 'spin 1s linear infinite' : 'none' }}
        />
        <span>{isRefreshing ? 'Syncing' : 'Sync'}</span>
      </button>
    </nav>
  );
};
