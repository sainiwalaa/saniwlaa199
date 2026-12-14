import React from 'react';
import { Store } from 'lucide-react';

interface StoreFilterBarProps {
  selectedMarket: string;
  onSelectMarket: (market: string) => void;
  marketCounts: Record<string, number>;
  liveMarkets: string[];
}

interface StoreOption {
  id: string;
  label: string;
  dotColor?: string;
  ringColor: string;
}

const KNOWN_STORES: StoreOption[] = [
  { id: 'All', label: 'All Marketplaces', ringColor: '#f59e0b' },
  { id: 'Amazon', label: 'Amazon India', dotColor: '#ff9900', ringColor: '#ff9900' },
  { id: 'Flipkart', label: 'Flipkart Store', dotColor: '#2563eb', ringColor: '#2563eb' },
  { id: 'Meesho', label: 'Meesho Bazaar', dotColor: '#ec4899', ringColor: '#ec4899' },
  { id: 'AJIO', label: 'Ajio Trends', dotColor: '#1e293b', ringColor: '#334155' }
];

export const StoreFilterBar: React.FC<StoreFilterBarProps> = ({
  selectedMarket,
  onSelectMarket,
  marketCounts,
  liveMarkets
}) => {
  const knownIds = new Set(KNOWN_STORES.map(s => s.id.toLowerCase()));
  const extraStores: StoreOption[] = liveMarkets
    .filter(m => !knownIds.has(m.toLowerCase()))
    .map(m => ({
      id: m,
      label: m,
      dotColor: '#64748b',
      ringColor: '#64748b'
    }));

  const storeOptions = [...KNOWN_STORES, ...extraStores];

  return (
    <div className="store-filter-outer" style={{ margin: '16px auto 12px' }}>
      <div
        className="store-filter-card"
        style={{
          backgroundColor: '#ffffff',
          border: '1px solid var(--color-border)',
          borderRadius: '14px',
          boxShadow: '0 2px 10px rgba(15, 23, 42, 0.04)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          flexWrap: 'wrap',
          gap: '12px'
        }}
      >
        {/* Left Label */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexShrink: 0 }}>
          <div
            style={{
              width: '32px',
              height: '32px',
              borderRadius: '9px',
              backgroundColor: '#fef3c7',
              border: '1px solid #fde68a',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              color: '#d97706'
            }}
          >
            <Store size={16} />
          </div>
          <span
            style={{
              fontSize: '0.75rem',
              fontWeight: 800,
              letterSpacing: '0.6px',
              color: '#334155',
              textTransform: 'uppercase'
            }}
          >
            FILTER BY STORE:
          </span>
        </div>

        {/* Store Filter Pills */}
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: '8px',
            overflowX: 'auto',
            flexWrap: 'wrap',
            minWidth: 0,
            maxWidth: '100%'
          }}
          className="no-scrollbar"
        >
          {storeOptions.map(store => {
            const isSelected = selectedMarket.toLowerCase() === store.id.toLowerCase();
            const count = marketCounts[store.id] ?? 0;

            return (
              <button
                type="button"
                key={store.id}
                onClick={() => onSelectMarket(store.id)}
                className="store-filter-pill"
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '8px',
                  borderRadius: '11px',
                  fontWeight: isSelected ? 700 : 600,
                  whiteSpace: 'nowrap',
                  backgroundColor: isSelected ? '#0f172a' : '#ffffff',
                  color: isSelected ? '#ffffff' : '#1e293b',
                  border: isSelected ? `2px solid ${store.ringColor}` : '1px solid #e2e8f0',
                  boxShadow: isSelected ? '0 3px 10px rgba(15, 23, 42, 0.14)' : 'none',
                  transition: 'all 0.15s ease'
                }}
              >
                {store.dotColor && (
                  <span
                    aria-hidden="true"
                    style={{
                      width: '8px',
                      height: '8px',
                      borderRadius: '50%',
                      backgroundColor: store.dotColor,
                      flexShrink: 0
                    }}
                  />
                )}
                <span>{store.label}</span>
                <span
                  style={{
                    fontSize: '0.7rem',
                    fontWeight: 800,
                    padding: '1px 7px',
                    borderRadius: '999px',
                    backgroundColor: isSelected ? '#f59e0b' : '#f1f5f9',
                    color: isSelected ? '#0f172a' : '#475569'
                  }}
                >
                  {count}
                </span>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
};
