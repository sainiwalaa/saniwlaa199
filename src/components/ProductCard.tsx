import React, { useState, useEffect } from 'react';
import { Product } from '../types/deals';
import {
  formatMrp,
  formatPrice,
  getDiscountPercentage,
  getOptionalRating,
  getStableId,
  hasValidLink,
  isTopPick,
  normalizeMarket
} from '../utils/productUtils';
import { getProductPath } from '../utils/urlUtils';
import { Star, Heart, ExternalLink, Sparkles, ImageOff } from 'lucide-react';

interface ProductCardProps {
  product: Product;
  index: number;
  productPath?: string;
  onCardClick: (product: Product) => void;
  isWishlisted: boolean;
  onToggleWishlist: (id: string) => void;
  onAffiliateClick?: () => void;
}

const ProductCardBase: React.FC<ProductCardProps> = ({
  product,
  index,
  productPath,
  onCardClick,
  isWishlisted,
  onToggleWishlist,
  onAffiliateClick
}) => {
  const [imgError, setImgError] = useState(false);

  useEffect(() => {
    setImgError(false);
  }, [product.IMAGE]);

  const market = normalizeMarket(product.MARKET);
  const priceStr = formatPrice(product);
  const mrpStr = formatMrp(product);
  const discount = getDiscountPercentage(product);
  const rating = getOptionalRating(product);
  const top = isTopPick(product);
  const validLink = hasValidLink(product.LINK);
  const stableId = getStableId(product, index);
  const resolvedProductPath = productPath || getProductPath(product, index);

  const getMarketColor = (m: string) => {
    const lower = m.toLowerCase();
    if (lower.includes('amazon')) return '#FF9900';
    if (lower.includes('flipkart')) return '#2563EB';
    if (lower.includes('meesho')) return '#DB2777';
    if (lower.includes('ajio')) return '#1E293B';
    return '#F59E0B';
  };

  return (
    <div
      className="product-card-hover"
      onClick={() => onCardClick(product)}
      style={{
        backgroundColor: '#ffffff',
        borderRadius: '14px',
        border: '1px solid var(--color-border)',
        overflow: 'hidden',
        display: 'flex',
        flexDirection: 'column',
        cursor: 'pointer',
        position: 'relative',
        boxShadow: '0 2px 8px rgba(15, 23, 42, 0.03)'
      }}
    >
      {/* Image Container with Badges */}
      <div style={{
        position: 'relative',
        width: '100%',
        aspectRatio: '1 / 1',
        backgroundColor: '#ffffff',
        borderBottom: '1px solid #f1f5f9',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        overflow: 'hidden'
      }}>
        {product.IMAGE && !imgError ? (
          <img
            src={product.IMAGE}
            alt={product.NAME || 'Product'}
            width={300}
            height={300}
            className="product-card-img"
            style={{ width: '100%', height: '100%', objectFit: 'contain' }}
            loading="lazy"
            decoding="async"
            onError={() => setImgError(true)}
          />
        ) : (
          <div style={{
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'center',
            gap: '4px',
            color: '#94a3b8'
          }}>
            <ImageOff size={26} />
            <span style={{ fontSize: '0.7rem', fontWeight: 700 }}>DEAL</span>
          </div>
        )}

        {/* Marketplace Tag (Top Left) */}
        <div
          className="product-card-market-badge"
          style={{
            position: 'absolute',
            backgroundColor: getMarketColor(market),
            color: '#ffffff',
            fontWeight: 800,
            letterSpacing: '0.4px',
            textTransform: 'uppercase',
            borderRadius: '6px',
            boxShadow: '0 2px 5px rgba(0,0,0,0.12)'
          }}
        >
          {market}
        </div>

        {/* TOP PICK Badge (Bottom Left) */}
        {top && (
          <div
            className="product-card-top-badge"
            style={{
              position: 'absolute',
              background: 'linear-gradient(90deg, #F59E0B, #E11D48)',
              color: '#ffffff',
              fontWeight: 800,
              borderRadius: '6px',
              display: 'flex',
              alignItems: 'center',
              gap: '3px',
              boxShadow: '0 2px 6px rgba(0,0,0,0.15)'
            }}
          >
            <Sparkles size={10} /> TOP PICK
          </div>
        )}

        {/* Wishlist Button (Top Right) */}
        <button
          type="button"
          className="product-card-wishlist-btn"
          onClick={(e) => {
            e.stopPropagation();
            onToggleWishlist(stableId);
          }}
          aria-label={isWishlisted ? 'Remove from Wishlist' : 'Save to Wishlist'}
          title="Save to Wishlist"
          style={{
            position: 'absolute',
            borderRadius: '50%',
            backgroundColor: 'rgba(255, 255, 255, 0.96)',
            border: '1px solid #e2e8f0',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            boxShadow: '0 2px 6px rgba(15, 23, 42, 0.08)'
          }}
        >
          <Heart
            size={15}
            fill={isWishlisted ? '#E11D48' : 'none'}
            color={isWishlisted ? '#E11D48' : '#64748b'}
          />
        </button>
      </div>

      {/* Card Content */}
      <div className="product-card-body" style={{ display: 'flex', flexDirection: 'column', flexGrow: 1, minWidth: 0 }}>
        {/* Rating and Custom Sheet Badge */}
        {(rating !== null || Boolean(product.BADGE)) && (
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '4px', marginBottom: '5px', minWidth: 0 }}>
            {rating !== null ? (
              <div style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '3px',
                backgroundColor: '#FEF3C7',
                padding: '2px 6px',
                borderRadius: '4px',
                fontSize: '0.68rem',
                fontWeight: 700,
                color: 'var(--color-text-main)'
              }}>
                <Star size={10} fill="#F59E0B" color="#F59E0B" />
                <span>{rating.toFixed(1)}</span>
              </div>
            ) : <span />}

            {product.BADGE && (
              <span style={{
                fontSize: '0.62rem',
                fontWeight: 700,
                color: 'var(--color-jaipur-rose)',
                backgroundColor: 'var(--color-jaipur-rose-light)',
                padding: '2px 5px',
                borderRadius: '4px',
                whiteSpace: 'nowrap',
                overflow: 'hidden',
                textOverflow: 'ellipsis',
                maxWidth: '90px'
              }}>
                {product.BADGE.toUpperCase()}
              </span>
            )}
          </div>
        )}

        {/* Product Name */}
        <h3 className="product-card-title" style={{
          fontSize: '0.8rem',
          fontWeight: 600,
          color: 'var(--color-text-main)',
          lineHeight: '1.3',
          height: '2.6em',
          overflow: 'hidden',
          display: '-webkit-box',
          WebkitLineClamp: 2,
          WebkitBoxOrient: 'vertical',
          marginBottom: '6px'
        }}>
          <a
            href={resolvedProductPath}
            onClick={(e) => {
              if (!e.metaKey && !e.ctrlKey && !e.shiftKey && !e.altKey) {
                e.preventDefault();
                e.stopPropagation();
                onCardClick(product);
              } else {
                e.stopPropagation();
              }
            }}
            style={{ color: 'inherit', textDecoration: 'none' }}
          >
            {product.NAME || 'Untitled Product'}
          </a>
        </h3>

        {/* Price and MRP Row */}
        <div style={{ display: 'flex', alignItems: 'baseline', flexWrap: 'wrap', gap: '5px', marginTop: 'auto', marginBottom: '4px' }}>
          <span style={{ fontSize: '1.02rem', fontWeight: 800, color: 'var(--color-text-main)' }}>
            {priceStr}
          </span>
          {mrpStr && (
            <span style={{
              fontSize: '0.72rem',
              color: 'var(--color-text-light)',
              textDecoration: 'line-through'
            }}>
              {mrpStr}
            </span>
          )}
        </div>

        {/* Discount Pill */}
        {discount > 0 && (
          <div style={{ marginBottom: '8px' }}>
            <span style={{
              fontSize: '0.68rem',
              fontWeight: 700,
              backgroundColor: 'var(--color-discount-green-bg)',
              color: 'var(--color-discount-green)',
              padding: '2px 6px',
              borderRadius: '4px'
            }}>
              {discount}% OFF
            </span>
          </div>
        )}

        {/* Buy Now Button - Direct External Link or Disabled Fallback */}
        {validLink ? (
          <a
            href={product.LINK!}
            target="_blank"
            rel="noopener noreferrer"
            onClick={(e) => {
              e.stopPropagation();
              onAffiliateClick?.();
            }}
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: '5px',
              width: '100%',
              height: '34px',
              backgroundColor: 'var(--color-saffron)',
              color: '#0f172a',
              borderRadius: '8px',
              fontSize: '0.78rem',
              fontWeight: 800,
              transition: 'background-color 0.15s ease',
              textDecoration: 'none'
            }}
            onMouseEnter={(e) => {
              const el = e.currentTarget as HTMLElement;
              el.style.backgroundColor = 'var(--color-saffron-dark)';
              el.style.color = '#ffffff';
            }}
            onMouseLeave={(e) => {
              const el = e.currentTarget as HTMLElement;
              el.style.backgroundColor = 'var(--color-saffron)';
              el.style.color = '#0f172a';
            }}
          >
            <span>Buy Now</span>
            <ExternalLink size={12} />
          </a>
        ) : (
          <button
            type="button"
            disabled
            onClick={(e) => e.stopPropagation()}
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              width: '100%',
              height: '34px',
              backgroundColor: '#e2e8f0',
              color: '#64748b',
              borderRadius: '8px',
              fontSize: '0.78rem',
              fontWeight: 700,
              cursor: 'not-allowed'
            }}
          >
            Link Unavailable
          </button>
        )}
      </div>
    </div>
  );
};

export const ProductCard = React.memo(ProductCardBase, (prev, next) => {
  return (
    prev.product === next.product &&
    prev.index === next.index &&
    prev.productPath === next.productPath &&
    prev.isWishlisted === next.isWishlisted &&
    prev.onCardClick === next.onCardClick &&
    prev.onToggleWishlist === next.onToggleWishlist &&
    prev.onAffiliateClick === next.onAffiliateClick
  );
});

