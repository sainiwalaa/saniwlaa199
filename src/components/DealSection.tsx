import React from 'react';
import { Product } from '../types/deals';
import { ProductCard } from './ProductCard';
import { getStableId } from '../utils/productUtils';
import { getProductPath } from '../utils/urlUtils';
import { ArrowRight } from 'lucide-react';

interface DealSectionProps {
  title: string;
  subtitle: string;
  products: Product[];
  allProducts?: Product[];
  productIndexMap?: Map<Product, number>;
  onProductClick: (p: Product) => void;
  wishlist: Set<string>;
  onToggleWishlist: (id: string) => void;
  onViewAllClick?: () => void;
  onAffiliateClick?: () => void;
}

export const DealSection: React.FC<DealSectionProps> = ({
  title,
  subtitle,
  products,
  allProducts,
  productIndexMap,
  onProductClick,
  wishlist,
  onToggleWishlist,
  onViewAllClick,
  onAffiliateClick
}) => {
  if (products.length === 0) return null;

  return (
    <section className="deals-section-outer" style={{ margin: '24px auto', minWidth: 0, width: '100%' }}>
      {/* Section Header */}
      <div style={{ display: 'flex', alignItems: 'flex-end', justifyContent: 'space-between', flexWrap: 'wrap', gap: '8px', marginBottom: '12px' }}>
        <div style={{ minWidth: 0, flex: '1 1 200px' }}>
          <h2 style={{ fontSize: '1.25rem', fontWeight: 800, color: 'var(--color-text-main)', overflowWrap: 'anywhere' }}>
            {title}
          </h2>
          <p style={{ fontSize: '0.8rem', color: 'var(--color-text-muted)' }}>
            {subtitle}
          </p>
        </div>

        {onViewAllClick && (
          <button
            type="button"
            onClick={onViewAllClick}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '4px',
              fontSize: '0.8rem',
              fontWeight: 700,
              color: 'var(--color-saffron-dark)',
              flexShrink: 0,
              whiteSpace: 'nowrap'
            }}
          >
            <span>View All</span>
            <ArrowRight size={14} />
          </button>
        )}
      </div>

      {/* Horizontal Scroll Shelf */}
      <div
        style={{
          display: 'flex',
          gap: '14px',
          overflowX: 'auto',
          maxWidth: '100%',
          paddingBottom: '10px'
        }}
        className="no-scrollbar"
      >
        {products.map((product, idx) => {
          const globalIdx = productIndexMap
            ? (productIndexMap.get(product) ?? idx)
            : (allProducts ? Math.max(0, allProducts.indexOf(product)) : idx);
          const id = getStableId(product, globalIdx);
          return (
            <div key={id} className="deal-shelf-card">
              <ProductCard
                product={product}
                index={globalIdx}
                productPath={getProductPath(product, globalIdx)}
                onCardClick={() => onProductClick(product)}
                isWishlisted={wishlist.has(id)}
                onToggleWishlist={() => onToggleWishlist(id)}
                onAffiliateClick={onAffiliateClick}
              />
            </div>
          );
        })}
      </div>
    </section>
  );
};
