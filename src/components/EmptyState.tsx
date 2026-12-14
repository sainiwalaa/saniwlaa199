import React from 'react';
import { SearchX, RotateCcw, Store, Layers } from 'lucide-react';

interface EmptyStateProps {
  searchQuery: string;
  selectedCategory?: string;
  selectedMarket?: string;
  categoryTotalCount?: number;
  marketTotalCount?: number;
  onClearMarket?: () => void;
  onClearCategory?: () => void;
  onReset: () => void;
}

export const EmptyState: React.FC<EmptyStateProps> = ({
  searchQuery,
  selectedCategory = 'All',
  selectedMarket = 'All',
  categoryTotalCount = 0,
  marketTotalCount = 0,
  onClearMarket,
  onClearCategory,
  onReset
}) => {
  const hasCategoryAndMarket =
    !searchQuery.trim() && selectedCategory !== 'All' && selectedMarket !== 'All';

  return (
    <div
      style={{
        backgroundColor: '#ffffff',
        border: '1px solid var(--color-border)',
        borderRadius: '14px',
        textAlign: 'center',
        padding: '44px 20px',
        width: '100%',
        maxWidth: '560px',
        margin: '12px auto 28px',
        boxShadow: '0 2px 10px rgba(15, 23, 42, 0.03)',
        overflowWrap: 'anywhere'
      }}
    >
      <div
        style={{
          width: '64px',
          height: '64px',
          borderRadius: '50%',
          backgroundColor: '#f1f5f9',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          margin: '0 auto 16px',
          color: '#64748b'
        }}
      >
        <SearchX size={30} />
      </div>

      <h2 style={{ fontSize: '1.2rem', fontWeight: 800, color: 'var(--color-text-main)', marginBottom: '8px' }}>
        {hasCategoryAndMarket
          ? `No ${selectedMarket} deals in ${selectedCategory}`
          : 'No deals found'}
      </h2>

      <p style={{ color: '#64748b', fontSize: '0.9rem', marginBottom: '20px', lineHeight: 1.6 }}>
        {searchQuery ? (
          <>
            No products matched "<strong>{searchQuery}</strong>". Try another keyword or reset filters.
          </>
        ) : hasCategoryAndMarket ? (
          <>
            There are currently 0 <strong>{selectedMarket}</strong> deals listed under{' '}
            <strong>{selectedCategory}</strong>.
            {categoryTotalCount > 0
              ? ` ${categoryTotalCount} deals are available in ${selectedCategory} across other stores.`
              : ''}
          </>
        ) : (
          'No products currently match your selected filters.'
        )}
      </p>

      <div
        style={{
          display: 'flex',
          flexWrap: 'wrap',
          alignItems: 'center',
          justifyContent: 'center',
          gap: '10px'
        }}
      >
        {hasCategoryAndMarket && categoryTotalCount > 0 && onClearMarket && (
          <button
            type="button"
            onClick={onClearMarket}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '6px',
              backgroundColor: '#0f172a',
              color: '#ffffff',
              padding: '10px 16px',
              borderRadius: '10px',
              fontSize: '0.85rem',
              fontWeight: 700
            }}
          >
            <Layers size={15} color="#fbbf24" />
            <span>View {categoryTotalCount} in {selectedCategory}</span>
          </button>
        )}

        {hasCategoryAndMarket && marketTotalCount > 0 && onClearCategory && (
          <button
            type="button"
            onClick={onClearCategory}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '6px',
              backgroundColor: '#f8fafc',
              color: '#0f172a',
              border: '1px solid #cbd5e1',
              padding: '10px 16px',
              borderRadius: '10px',
              fontSize: '0.85rem',
              fontWeight: 700
            }}
          >
            <Store size={15} color="#d97706" />
            <span>View {marketTotalCount} {selectedMarket} Deals</span>
          </button>
        )}

        <button
          type="button"
          onClick={onReset}
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: '6px',
            backgroundColor: 'var(--color-saffron)',
            color: '#0f172a',
            padding: '10px 18px',
            borderRadius: '10px',
            fontSize: '0.85rem',
            fontWeight: 800,
            boxShadow: '0 4px 12px rgba(245, 158, 11, 0.25)'
          }}
        >
          <RotateCcw size={15} />
          <span>Reset All Filters</span>
        </button>
      </div>
    </div>
  );
};
