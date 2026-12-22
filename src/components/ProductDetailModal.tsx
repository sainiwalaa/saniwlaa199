import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Product } from '../types/deals';
import {
  formatMrp,
  formatPrice,
  getCategories,
  getDiscountPercentage,
  getParsedMrp,
  getParsedPrice,
  getOptionalRating,
  getStableId,
  hasValidLink,
  isTopPick,
  normalizeMarket
} from '../utils/productUtils';
import { getCategoryPath, getProductPath } from '../utils/urlUtils';
import { X, Star, Heart, Share2, ExternalLink, ShieldCheck, Sparkles, ImageOff, Check } from 'lucide-react';

interface ProductDetailModalProps {
  product: Product | null;
  productIndex?: number;
  allProducts?: Product[];
  onClose: () => void;
  isWishlisted: boolean;
  onToggleWishlist: () => void;
  onAffiliateClick?: () => void;
  onSelectCategory?: (category: string) => void;
  onSelectProduct?: (product: Product) => void;
}

export const ProductDetailModal: React.FC<ProductDetailModalProps> = ({
  product,
  productIndex = 0,
  allProducts = [],
  onClose,
  isWishlisted,
  onToggleWishlist,
  onAffiliateClick,
  onSelectCategory,
  onSelectProduct
}) => {
  const [imgError, setImgError] = useState(false);
  const [shareCopied, setShareCopied] = useState(false);
  const [shareError, setShareError] = useState<string | null>(null);
  const [failedRelImages, setFailedRelImages] = useState<Set<string>>(() => new Set());
  const modalCardRef = useRef<HTMLDivElement>(null);
  const closeBtnRef = useRef<HTMLButtonElement>(null);
  const previousFocusRef = useRef<HTMLElement | null>(null);
  const onCloseRef = useRef(onClose);
  const shareTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const isOpen = Boolean(product);

  onCloseRef.current = onClose;

  useEffect(() => {
    setImgError(false);
    setShareCopied(false);
    setShareError(null);
    setFailedRelImages(new Set());
    modalCardRef.current?.scrollTo({ top: 0, behavior: 'auto' });
  }, [product]);

  useEffect(() => {
    return () => {
      if (shareTimerRef.current) clearTimeout(shareTimerRef.current);
    };
  }, []);

  useEffect(() => {
    if (!isOpen) return;

    previousFocusRef.current =
      document.activeElement instanceof HTMLElement ? document.activeElement : null;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const focusTimer = window.setTimeout(() => {
      closeBtnRef.current?.focus();
    }, 0);

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onCloseRef.current();
        return;
      }
      if (e.key === 'Tab' && modalCardRef.current) {
        const focusable = Array.from(
          modalCardRef.current.querySelectorAll<HTMLElement>(
            'button:not([disabled]), a[href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])'
          )
        ).filter(el => el.offsetParent !== null || el === document.activeElement);

        if (focusable.length === 0) {
          e.preventDefault();
          modalCardRef.current.focus();
          return;
        }
        const first = focusable[0];
        const last = focusable[focusable.length - 1];
        const active = document.activeElement;

        if (e.shiftKey) {
          if (active === first || !modalCardRef.current.contains(active)) {
            e.preventDefault();
            last.focus();
          }
        } else if (active === last || !modalCardRef.current.contains(active)) {
          e.preventDefault();
          first.focus();
        }
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => {
      window.clearTimeout(focusTimer);
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', handleKeyDown);
      if (previousFocusRef.current && previousFocusRef.current.isConnected) {
        previousFocusRef.current.focus();
      }
      previousFocusRef.current = null;
    };
  }, [isOpen]);

  const relatedProducts = useMemo(() => {
    if (!product || allProducts.length <= 1) return [];
    const currentId = getStableId(product, productIndex);
    const currentCats = new Set(getCategories(product).map(c => c.trim().toLowerCase()));
    const currentMarket = normalizeMarket(product.MARKET);
    const currentPrice = getParsedPrice(product);

    return allProducts
      .map((candidate, idx) => {
        if (!(candidate.NAME || '').trim()) return null;
        const candId = getStableId(candidate, idx);
        if (candId === currentId || candidate === product) return null;

        let score = 0;
        const candCats = getCategories(candidate);
        for (const cat of candCats) {
          if (currentCats.has(cat.trim().toLowerCase())) {
            score += 10;
          }
        }
        if (normalizeMarket(candidate.MARKET) === currentMarket && currentMarket !== 'Online') {
          score += 3;
        }
        const candPrice = getParsedPrice(candidate);
        if (
          currentPrice !== null &&
          candPrice !== null &&
          candPrice >= currentPrice * 0.5 &&
          candPrice <= currentPrice * 1.5
        ) {
          score += 1;
        }
        if (isTopPick(candidate)) {
          score += 0.5;
        }
        return { product: candidate, index: idx, score };
      })
      .filter((item): item is { product: Product; index: number; score: number } => Boolean(item))
      .sort((a, b) => b.score - a.score)
      .slice(0, 4);
  }, [product, productIndex, allProducts]);

  if (!product) return null;

  const market = normalizeMarket(product.MARKET);
  const priceStr = formatPrice(product);
  const mrpStr = formatMrp(product);
  const discount = getDiscountPercentage(product);
  const rating = getOptionalRating(product);
  const top = isTopPick(product);
  const cats = getCategories(product);
  const validLink = hasValidLink(product.LINK);

  const price = getParsedPrice(product);
  const mrp = getParsedMrp(product);
  const savings = price !== null && mrp !== null && mrp > price ? mrp - price : null;

  const showTransientShareError = (msg: string) => {
    setShareCopied(false);
    setShareError(msg);
    if (shareTimerRef.current) clearTimeout(shareTimerRef.current);
    shareTimerRef.current = setTimeout(() => setShareError(null), 3200);
  };

  const copyShareUrl = (shareUrl: string) => {
    if (!navigator.clipboard?.writeText) {
      showTransientShareError('Could not copy deal link on this browser. Please copy it from the address bar.');
      return;
    }
    navigator.clipboard.writeText(shareUrl).then(() => {
      setShareError(null);
      setShareCopied(true);
      if (shareTimerRef.current) clearTimeout(shareTimerRef.current);
      shareTimerRef.current = setTimeout(() => setShareCopied(false), 2200);
    }).catch(() => {
      showTransientShareError('Could not copy deal link. Please copy it from the address bar.');
    });
  };

  const handleShare = () => {
    const shareUrl = `${window.location.origin}${getProductPath(product, productIndex)}`;
    if (navigator.share) {
      navigator.share({
        title: product.NAME || 'Great Deal on SAINIWALAA Deals',
        text: `Check out this deal: ${product.NAME} at ${priceStr}!`,
        url: shareUrl
      }).catch((err: unknown) => {
        if (err && typeof err === 'object' && 'name' in err && (err as { name?: string }).name === 'AbortError') {
          return;
        }
        copyShareUrl(shareUrl);
      });
    } else {
      copyShareUrl(shareUrl);
    }
  };

  return (
    <div
      onClick={onClose}
      className="product-modal-backdrop"
      style={{
        position: 'fixed',
        inset: 0,
        backgroundColor: 'rgba(15, 17, 26, 0.75)',
        backdropFilter: 'blur(4px)',
        zIndex: 50,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center'
      }}
    >
      <div
        ref={modalCardRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="product-modal-heading"
        tabIndex={-1}
        onClick={(e) => e.stopPropagation()}
        className="product-modal-card"
        style={{
          backgroundColor: '#ffffff',
          width: '100%',
          maxWidth: '560px',
          overflowY: 'auto',
          boxShadow: '0 25px 50px -12px rgba(0, 0, 0, 0.25)',
          position: 'relative'
        }}
      >
        {/* Top Sticky Bar */}
        <div
          className="product-modal-topbar"
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            flexWrap: 'wrap',
            gap: '8px',
            borderBottom: '1px solid var(--color-border)',
            position: 'sticky',
            top: 0,
            backgroundColor: '#ffffff',
            zIndex: 10
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', flexWrap: 'wrap', gap: '8px', minWidth: 0 }}>
            <span style={{
              backgroundColor: '#FEF3C7',
              color: '#B45309',
              fontSize: '0.75rem',
              fontWeight: 700,
              padding: '3px 8px',
              borderRadius: '6px'
            }}>
              Verified Listing
            </span>
            {top && (
              <span style={{
                background: 'linear-gradient(90deg, #F59E0B, #E11D48)',
                color: '#ffffff',
                fontSize: '0.7rem',
                fontWeight: 800,
                padding: '3px 8px',
                borderRadius: '6px',
                display: 'inline-flex',
                alignItems: 'center',
                gap: '3px'
              }}>
                <Sparkles size={11} /> TOP PICK
              </span>
            )}
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '2px', flexShrink: 0 }}>
            <button
              type="button"
              onClick={handleShare}
              title={shareCopied ? 'Link copied!' : 'Share Deal'}
              aria-label={shareCopied ? 'Deal link copied' : 'Share deal'}
              style={{
                width: '44px',
                height: '44px',
                borderRadius: '50%',
                backgroundColor: 'transparent',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center'
              }}
            >
              <span
                aria-hidden="true"
                style={{
                  width: '36px',
                  height: '36px',
                  borderRadius: '50%',
                  backgroundColor: shareCopied ? '#dcfce7' : shareError ? '#fee2e2' : '#f1f5f9',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  color: shareCopied ? '#15803d' : shareError ? '#b91c1c' : '#475569'
                }}
              >
                {shareCopied ? <Check size={16} /> : <Share2 size={16} />}
              </span>
            </button>
            <button
              type="button"
              onClick={onToggleWishlist}
              title="Save to Wishlist"
              aria-label={isWishlisted ? 'Remove from Wishlist' : 'Save to Wishlist'}
              aria-pressed={isWishlisted}
              style={{
                width: '44px',
                height: '44px',
                borderRadius: '50%',
                backgroundColor: 'transparent',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center'
              }}
            >
              <span
                aria-hidden="true"
                style={{
                  width: '36px',
                  height: '36px',
                  borderRadius: '50%',
                  backgroundColor: '#f1f5f9',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  color: isWishlisted ? '#E11D48' : '#475569'
                }}
              >
                <Heart size={16} fill={isWishlisted ? '#E11D48' : 'none'} />
              </span>
            </button>
            <button
              ref={closeBtnRef}
              type="button"
              onClick={onClose}
              title="Close"
              aria-label="Close deal details"
              style={{
                width: '44px',
                height: '44px',
                borderRadius: '50%',
                backgroundColor: 'transparent',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center'
              }}
            >
              <span
                aria-hidden="true"
                style={{
                  width: '36px',
                  height: '36px',
                  borderRadius: '50%',
                  backgroundColor: '#f1f5f9',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  color: '#475569'
                }}
              >
                <X size={18} />
              </span>
            </button>
          </div>
        </div>

        {(shareError || shareCopied) && (
          <div
            role="status"
            aria-live="polite"
            style={{
              margin: '10px 20px 0',
              padding: '8px 12px',
              borderRadius: '8px',
              fontSize: '0.78rem',
              fontWeight: 600,
              backgroundColor: shareError ? '#fef2f2' : '#f0fdf4',
              color: shareError ? '#991b1b' : '#166534',
              border: `1px solid ${shareError ? '#fecaca' : '#bbf7d0'}`
            }}
          >
            {shareError || 'Deal link copied to clipboard.'}
          </div>
        )}

        {/* Modal Body */}
        <div className="product-modal-body">
          {/* Large Image Box */}
          <div style={{
            width: '100%',
            aspectRatio: '4 / 3',
            backgroundColor: '#f8fafc',
            borderRadius: '16px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            overflow: 'hidden',
            marginBottom: '20px'
          }}>
            {product.IMAGE && !imgError ? (
              <img
                src={product.IMAGE}
                alt={product.NAME || 'Product'}
                style={{ width: '100%', height: '100%', objectFit: 'contain', padding: '16px' }}
                decoding="async"
                onError={() => setImgError(true)}
              />
            ) : (
              <div style={{
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                justifyContent: 'center',
                gap: '6px',
                color: '#94a3b8'
              }}>
                <ImageOff size={36} />
                <span style={{ fontSize: '0.85rem', fontWeight: 700 }}>Image Unavailable</span>
              </div>
            )}
          </div>

          {/* Marketplace & Title */}
          <div style={{ display: 'flex', alignItems: 'center', flexWrap: 'wrap', gap: '8px', marginBottom: '8px' }}>
            <span style={{
              fontSize: '0.75rem',
              fontWeight: 700,
              backgroundColor: '#0F111A',
              color: '#ffffff',
              padding: '2px 8px',
              borderRadius: '6px'
            }}>
              {market}
            </span>
            {rating !== null && (
              <div style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '4px',
                backgroundColor: '#FEF3C7',
                padding: '2px 8px',
                borderRadius: '6px',
                fontSize: '0.75rem',
                fontWeight: 700
              }}>
                <Star size={12} fill="#F59E0B" color="#F59E0B" />
                <span>{rating.toFixed(1)} / 5.0</span>
              </div>
            )}
          </div>

          <h1 id="product-modal-heading" style={{ fontSize: '1.25rem', fontWeight: 700, lineHeight: 1.4, marginBottom: '14px', overflowWrap: 'anywhere' }}>
            {product.NAME || 'Untitled Product'}
          </h1>

          {/* Pricing Row */}
          <div
            className="product-modal-price-row"
            style={{
              display: 'flex',
              alignItems: 'baseline',
              flexWrap: 'wrap',
              gap: '8px 10px',
              backgroundColor: '#f8fafc',
              borderRadius: '12px',
              marginBottom: '16px'
            }}
          >
            <span className="product-modal-price" style={{ fontWeight: 800, color: 'var(--color-text-main)' }}>
              {priceStr}
            </span>
            {mrpStr && (
              <span style={{ fontSize: '1rem', color: '#94a3b8', textDecoration: 'line-through' }}>
                {mrpStr}
              </span>
            )}
            {discount > 0 && (
              <span style={{
                backgroundColor: 'var(--color-discount-green-bg)',
                color: 'var(--color-discount-green)',
                fontWeight: 800,
                fontSize: '0.85rem',
                padding: '4px 8px',
                borderRadius: '6px',
                marginLeft: 'auto'
              }}>
                {discount}% OFF
              </span>
            )}
          </div>

          {savings !== null && (
            <div style={{ color: 'var(--color-discount-green)', fontWeight: 700, fontSize: '0.9rem', marginBottom: '16px' }}>
              🎉 You save ₹{savings.toLocaleString('en-IN')} on this deal!
            </div>
          )}

          {/* Category Tags */}
          {cats.length > 0 && (
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px', marginBottom: '16px' }}>
              {cats.map((c, i) => (
                <a
                  key={i}
                  href={getCategoryPath(c)}
                  onClick={(e) => {
                    if (onSelectCategory) {
                      e.preventDefault();
                      onSelectCategory(c);
                    }
                  }}
                  style={{
                    backgroundColor: '#f1f5f9',
                    color: '#475569',
                    fontSize: '0.75rem',
                    fontWeight: 600,
                    padding: '4px 10px',
                    borderRadius: '20px'
                  }}
                >
                  {c}
                </a>
              ))}
            </div>
          )}

          {/* Description */}
          {product.DESCRIPTION && product.DESCRIPTION !== '...' && (
            <div style={{ marginBottom: '20px' }}>
              <h2 style={{ fontSize: '0.9rem', fontWeight: 700, marginBottom: '6px' }}>About this item</h2>
              <p style={{ fontSize: '0.85rem', color: '#475569', lineHeight: 1.6, overflowWrap: 'anywhere', wordBreak: 'break-word' }}>
                {product.DESCRIPTION}
              </p>
            </div>
          )}

          {/* Safety & Store Link Notice */}
          <div style={{
            display: 'flex',
            alignItems: 'flex-start',
            gap: '10px',
            backgroundColor: '#f8fafc',
            border: '1px solid var(--color-border)',
            padding: '12px',
            borderRadius: '12px',
            marginBottom: '20px'
          }}>
            <ShieldCheck size={20} color="#16a34a" style={{ flexShrink: 0, marginTop: '2px' }} />
            <div style={{ fontSize: '0.75rem', color: '#64748b', lineHeight: 1.5 }}>
              This link directs to the verified product page on {market}. Always check current prices, customer reviews, seller ratings, and delivery terms before final purchase.
            </div>
          </div>

          {/* Big Buy Now Button or Disabled State */}
          {validLink ? (
            <a
              href={product.LINK!}
              target="_blank"
              rel="noopener noreferrer"
              onClick={() => onAffiliateClick?.()}
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: '8px',
                width: '100%',
                height: '48px',
                backgroundColor: 'var(--color-saffron)',
                color: '#0f172a',
                borderRadius: '12px',
                fontSize: '1rem',
                fontWeight: 800,
                boxShadow: '0 4px 14px rgba(245, 158, 11, 0.3)',
                textDecoration: 'none'
              }}
            >
              <span>Buy Now on {market}</span>
              <ExternalLink size={18} />
            </a>
          ) : (
            <button
              type="button"
              disabled
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                width: '100%',
                height: '48px',
                backgroundColor: '#e2e8f0',
                color: '#64748b',
                borderRadius: '12px',
                fontSize: '0.95rem',
                fontWeight: 700,
                cursor: 'not-allowed'
              }}
            >
              Store Link Unavailable
            </button>
          )}

          {/* Related Deals Section */}
          {relatedProducts.length > 0 && (
            <section
              aria-label="Related Deals"
              style={{
                marginTop: '22px',
                paddingTop: '18px',
                borderTop: '1px solid var(--color-border)'
              }}
            >
              <h2 style={{ fontSize: '0.92rem', fontWeight: 800, color: '#0f172a', marginBottom: '12px' }}>
                Related Deals You May Like
              </h2>
              <div
                style={{
                  display: 'grid',
                  gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))',
                  gap: '10px'
                }}
              >
                {relatedProducts.map(({ product: rel, index: relIdx }) => {
                  const relHref = getProductPath(rel, relIdx);
                  const relPrice = formatPrice(rel);
                  const relMarket = normalizeMarket(rel.MARKET);
                  const relDiscount = getDiscountPercentage(rel);
                  return (
                    <a
                      key={getStableId(rel, relIdx)}
                      href={relHref}
                      onClick={(e) => {
                        if (onSelectProduct) {
                          e.preventDefault();
                          onSelectProduct(rel);
                        }
                      }}
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: '10px',
                        padding: '10px',
                        borderRadius: '12px',
                        border: '1px solid var(--color-border)',
                        backgroundColor: '#f8fafc',
                        textDecoration: 'none',
                        color: 'inherit',
                        minWidth: 0
                      }}
                    >
                      <div
                        style={{
                          width: '54px',
                          height: '54px',
                          borderRadius: '8px',
                          backgroundColor: '#ffffff',
                          border: '1px solid #e2e8f0',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          overflow: 'hidden',
                          flexShrink: 0
                        }}
                      >
                        {rel.IMAGE && !failedRelImages.has(getStableId(rel, relIdx)) ? (
                          <img
                            src={rel.IMAGE}
                            alt={rel.NAME || 'Related Product'}
                            width={54}
                            height={54}
                            loading="lazy"
                            decoding="async"
                            onError={() => {
                              const relId = getStableId(rel, relIdx);
                              setFailedRelImages(prev => {
                                if (prev.has(relId)) return prev;
                                const next = new Set(prev);
                                next.add(relId);
                                return next;
                              });
                            }}
                            style={{ width: '100%', height: '100%', objectFit: 'contain', padding: '4px' }}
                          />
                        ) : (
                          <ImageOff size={18} color="#94a3b8" />
                        )}
                      </div>
                      <div style={{ minWidth: 0, flex: 1 }}>
                        <div
                          style={{
                            fontSize: '0.78rem',
                            fontWeight: 700,
                            color: '#0f172a',
                            lineHeight: 1.35,
                            display: '-webkit-box',
                            WebkitLineClamp: 2,
                            WebkitBoxOrient: 'vertical',
                            overflow: 'hidden',
                            marginBottom: '3px'
                          }}
                        >
                          {rel.NAME}
                        </div>
                        <div style={{ display: 'flex', alignItems: 'center', flexWrap: 'wrap', gap: '6px', fontSize: '0.72rem' }}>
                          <span style={{ fontWeight: 800, color: '#0f172a' }}>{relPrice}</span>
                          {relDiscount > 0 && (
                            <span style={{ fontWeight: 700, color: 'var(--color-discount-green)' }}>
                              {relDiscount}% off
                            </span>
                          )}
                          <span style={{ color: '#64748b', fontWeight: 600 }}>{relMarket}</span>
                        </div>
                      </div>
                    </a>
                  );
                })}
              </div>
            </section>
          )}
        </div>
      </div>
    </div>
  );
};
