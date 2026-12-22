import React, { useState, useEffect, useRef } from 'react';
import { HeroItem } from '../types/deals';
import { hasValidLink } from '../utils/productUtils';
import { ChevronLeft, ChevronRight, ExternalLink, Sparkles } from 'lucide-react';

interface HeroSliderProps {
  heroItems: HeroItem[];
  onExploreClick: () => void;
}

function getValidCssColor(raw?: string | null): string | null {
  const val = (raw || '').trim();
  if (!val) return null;
  const lower = val.toLowerCase();
  if (lower === 'transparent' || lower === 'inherit' || lower === 'initial' || lower === 'unset') {
    return null;
  }
  if (typeof CSS !== 'undefined' && typeof CSS.supports === 'function') {
    return CSS.supports('color', val) ? val : null;
  }
  if (/^#([0-9a-fA-F]{3}|[0-9a-fA-F]{6}|[0-9a-fA-F]{8})$/.test(val)) return val;
  if (/^(rgb|rgba|hsl|hsla)\(\s*[\d.,%\s]+\)$/.test(val)) return val;
  return null;
}

function colorWithAlpha(color: string, alpha: number): string {
  const hex3 = /^#([0-9a-fA-F]{3})$/.exec(color);
  if (hex3) {
    const [r, g, b] = hex3[1].split('').map(c => parseInt(c + c, 16));
    return `rgba(${r}, ${g}, ${b}, ${alpha})`;
  }
  const hex6 = /^#([0-9a-fA-F]{6})$/.exec(color);
  if (hex6) {
    const v = hex6[1];
    const r = parseInt(v.slice(0, 2), 16);
    const g = parseInt(v.slice(2, 4), 16);
    const b = parseInt(v.slice(4, 6), 16);
    return `rgba(${r}, ${g}, ${b}, ${alpha})`;
  }
  const rgbMatch = /^rgba?\(\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)/.exec(color);
  if (rgbMatch) {
    return `rgba(${rgbMatch[1]}, ${rgbMatch[2]}, ${rgbMatch[3]}, ${alpha})`;
  }
  return `color-mix(in srgb, ${color} ${Math.round(alpha * 100)}%, transparent)`;
}

export const HeroSlider: React.FC<HeroSliderProps> = ({ heroItems, onExploreClick }) => {
  const validItems = heroItems.filter(h => (h.IMAGE && h.IMAGE.trim()) || (h.TAXT && h.TAXT.trim()));
  const [currentIndex, setCurrentIndex] = useState(0);
  const [isPaused, setIsPaused] = useState(false);
  const [prefersReducedMotion, setPrefersReducedMotion] = useState(false);
  const [isTabHidden, setIsTabHidden] = useState(false);

  const touchStartX = useRef<number | null>(null);
  const touchStartY = useRef<number | null>(null);
  const touchEndX = useRef<number | null>(null);
  const touchEndY = useRef<number | null>(null);
  const didSwipeRef = useRef<boolean>(false);

  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return;
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    setPrefersReducedMotion(mq.matches);
    const onChange = (e: MediaQueryListEvent) => setPrefersReducedMotion(e.matches);
    if (mq.addEventListener) {
      mq.addEventListener('change', onChange);
      return () => mq.removeEventListener('change', onChange);
    }
    if (mq.addListener) {
      mq.addListener(onChange);
      return () => mq.removeListener(onChange);
    }
    return undefined;
  }, []);

  useEffect(() => {
    if (typeof document === 'undefined') return;
    const handleVisibility = () => setIsTabHidden(document.hidden);
    handleVisibility();
    document.addEventListener('visibilitychange', handleVisibility);
    return () => document.removeEventListener('visibilitychange', handleVisibility);
  }, []);

  useEffect(() => {
    if (validItems.length > 0 && currentIndex >= validItems.length) {
      setCurrentIndex(0);
    }
  }, [validItems.length, currentIndex]);

  useEffect(() => {
    if (validItems.length <= 1 || isPaused || prefersReducedMotion || isTabHidden) return;
    const timer = setInterval(() => {
      setCurrentIndex(prev => (prev + 1) % validItems.length);
    }, 4500);
    return () => clearInterval(timer);
  }, [validItems.length, isPaused, prefersReducedMotion, isTabHidden]);

  if (validItems.length === 0) {
    // Royal Branded Fallback Hero
    return (
      <div className="hero-slider-outer" style={{ margin: '14px auto' }}>
        <div
          className="hero-fallback-box"
          style={{
            borderRadius: '16px',
            background: 'linear-gradient(135deg, #0F111A 0%, #1E1B2E 50%, #2A1725 100%)',
            color: '#ffffff',
            display: 'flex',
            flexDirection: 'column',
            justifyContent: 'space-between',
            boxShadow: '0 8px 30px rgba(0,0,0,0.12)',
            position: 'relative',
            overflow: 'hidden'
          }}
        >
          <div style={{
            position: 'absolute',
            right: '-40px',
            top: '-40px',
            width: '200px',
            height: '200px',
            borderRadius: '50%',
            background: 'radial-gradient(circle, rgba(245, 158, 11, 0.25) 0%, transparent 70%)',
            pointerEvents: 'none'
          }} />

          <div>
            <div style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '6px',
              backgroundColor: 'rgba(245, 158, 11, 0.2)',
              color: '#F59E0B',
              padding: '4px 10px',
              borderRadius: '20px',
              fontSize: '0.75rem',
              fontWeight: 700,
              marginBottom: '10px'
            }}>
              <Sparkles size={12} /> OFFICIAL PARTNER DEALS
            </div>
            <h2 className="hero-fallback-title" style={{ fontWeight: 800, marginBottom: '6px', lineHeight: 1.3 }}>
              हर दिन कुछ नया, हर खरीदारी में बचत!
            </h2>
            <p style={{ color: '#cbd5e1', fontSize: '0.85rem', maxWidth: '650px' }}>
              Amazon, Flipkart &amp; Meesho ke behtareen products aur trending offers ek hi jagah.
            </p>
          </div>

          <div style={{ marginTop: '16px', display: 'flex', flexWrap: 'wrap', gap: '10px' }}>
            <button
              type="button"
              onClick={onExploreClick}
              style={{
                backgroundColor: 'var(--color-saffron)',
                color: '#0f172a',
                padding: '8px 18px',
                borderRadius: '8px',
                fontSize: '0.85rem',
                fontWeight: 700,
                boxShadow: '0 4px 12px rgba(245, 158, 11, 0.3)'
              }}
            >
              Explore Today's Deals
            </button>
          </div>
        </div>
      </div>
    );
  }

  const safeIndex = currentIndex < validItems.length ? currentIndex : 0;
  const currentItem = validItems[safeIndex];
  const rawText = (currentItem.TAXT || '').trim();
  const headline = rawText
    ? rawText.split('\n').map(line => line.trim()).find(Boolean) || ''
    : '';
  const validColor = getValidCssColor(currentItem['COLOR CORD']);
  const validLink = hasValidLink(currentItem.LINK);

  const handleTouchStart = (e: React.TouchEvent<HTMLDivElement>) => {
    didSwipeRef.current = false;
    if (validItems.length <= 1) return;
    setIsPaused(true);
    touchStartX.current = e.touches[0].clientX;
    touchStartY.current = e.touches[0].clientY;
    touchEndX.current = null;
    touchEndY.current = null;
  };

  const handleTouchMove = (e: React.TouchEvent<HTMLDivElement>) => {
    if (touchStartX.current === null) return;
    touchEndX.current = e.touches[0].clientX;
    touchEndY.current = e.touches[0].clientY;
  };

  const handleTouchEnd = () => {
    setIsPaused(false);
    if (
      validItems.length <= 1 ||
      touchStartX.current === null ||
      touchEndX.current === null
    ) {
      touchStartX.current = null;
      touchStartY.current = null;
      return;
    }

    const deltaX = touchStartX.current - touchEndX.current;
    const deltaY =
      touchStartY.current !== null && touchEndY.current !== null
        ? Math.abs(touchStartY.current - touchEndY.current)
        : 0;

    if (Math.abs(deltaX) > 40 && Math.abs(deltaX) > deltaY) {
      didSwipeRef.current = true;
      if (deltaX > 0) {
        setCurrentIndex(prev => (prev + 1) % validItems.length);
      } else {
        setCurrentIndex(prev => (prev - 1 + validItems.length) % validItems.length);
      }
    }

    touchStartX.current = null;
    touchStartY.current = null;
    touchEndX.current = null;
    touchEndY.current = null;
  };

  return (
    <div
      className="hero-slider-outer"
      style={{ margin: '14px auto' }}
      onMouseEnter={() => setIsPaused(true)}
      onMouseLeave={() => setIsPaused(false)}
    >
      <div
        onTouchStart={handleTouchStart}
        onTouchMove={handleTouchMove}
        onTouchEnd={handleTouchEnd}
        style={{
          position: 'relative',
          borderRadius: '16px',
          overflow: 'hidden',
          aspectRatio: '16 / 7',
          minHeight: '160px',
          backgroundColor: validColor || '#0F111A',
          border: validColor ? `2px solid ${validColor}` : undefined,
          boxShadow: '0 8px 30px rgba(0,0,0,0.12)',
          touchAction: 'pan-y'
        }}
      >
        {validLink && currentItem.LINK ? (
          <a
            href={currentItem.LINK}
            target="_blank"
            rel="noopener noreferrer"
            onClick={(e) => {
              if (didSwipeRef.current) {
                e.preventDefault();
                didSwipeRef.current = false;
              }
            }}
            style={{ display: 'block', width: '100%', height: '100%' }}
          >
            {renderBannerContent(currentItem, headline, validColor, validLink)}
          </a>
        ) : (
          renderBannerContent(currentItem, headline, validColor, validLink)
        )}

        {/* Previous / Next Controls */}
        {validItems.length > 1 && (
          <>
            <button
              type="button"
              aria-label="Previous banner"
              className="hero-nav-btn hero-nav-prev"
              onClick={(e) => {
                e.preventDefault();
                e.stopPropagation();
                setCurrentIndex(prev => (prev - 1 + validItems.length) % validItems.length);
              }}
              style={{
                position: 'absolute',
                top: '50%',
                transform: 'translateY(-50%)',
                backgroundColor: 'rgba(15, 17, 26, 0.65)',
                color: '#ffffff',
                borderRadius: '50%',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                backdropFilter: 'blur(4px)'
              }}
            >
              <ChevronLeft size={18} />
            </button>
            <button
              type="button"
              aria-label="Next banner"
              className="hero-nav-btn hero-nav-next"
              onClick={(e) => {
                e.preventDefault();
                e.stopPropagation();
                setCurrentIndex(prev => (prev + 1) % validItems.length);
              }}
              style={{
                position: 'absolute',
                top: '50%',
                transform: 'translateY(-50%)',
                backgroundColor: 'rgba(15, 17, 26, 0.65)',
                color: '#ffffff',
                borderRadius: '50%',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                backdropFilter: 'blur(4px)'
              }}
            >
              <ChevronRight size={18} />
            </button>

            {/* Dots */}
            <div
              role="group"
              aria-label="Banner slides"
              style={{
                position: 'absolute',
                bottom: '4px',
                left: '50%',
                transform: 'translateX(-50%)',
                display: 'flex',
                alignItems: 'center',
                gap: '2px'
              }}
            >
              {validItems.map((_, idx) => (
                <button
                  type="button"
                  key={idx}
                  aria-label={`Go to banner ${idx + 1} of ${validItems.length}`}
                  aria-current={idx === safeIndex ? 'true' : undefined}
                  onClick={(e) => {
                    e.preventDefault();
                    e.stopPropagation();
                    setCurrentIndex(idx);
                  }}
                  className="hero-dot-hit"
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    padding: '9px 4px',
                    cursor: 'pointer'
                  }}
                >
                  <span
                    className="hero-dot-pill"
                    style={{
                      display: 'block',
                      width: idx === safeIndex ? '20px' : '6px',
                      height: '6px',
                      borderRadius: '3px',
                      backgroundColor: idx === safeIndex ? (validColor || 'var(--color-saffron)') : 'rgba(255,255,255,0.55)'
                    }}
                  />
                </button>
              ))}
            </div>
          </>
        )}
      </div>
    </div>
  );
};

function renderBannerContent(
  item: HeroItem,
  headline: string,
  validColor: string | null,
  validLink: boolean
) {
  const showOverlay = Boolean(headline) || validLink || Boolean(validColor);

  return (
    <div style={{ position: 'relative', width: '100%', height: '100%' }}>
      {item.IMAGE ? (
        <img
          src={item.IMAGE}
          alt={headline || 'SAINIWALAA Deals Banner'}
          style={{ width: '100%', height: '100%', objectFit: 'cover' }}
          loading="eager"
          decoding="async"
          {...({ fetchpriority: 'high' } as Record<string, string>)}
        />
      ) : (
        <div style={{
          width: '100%',
          height: '100%',
          background: validColor
            ? `linear-gradient(135deg, ${validColor}, #0F111A)`
            : 'linear-gradient(135deg, #0F111A, #181B26, #E11D48)'
        }} />
      )}

      {/* Subtle gradient overlay only when text, link, or COLOR CORD accent is present */}
      {showOverlay && (
        <div style={{
          position: 'absolute',
          inset: 0,
          background: validColor
            ? `linear-gradient(to top, ${colorWithAlpha(validColor, 0.8)} 0%, ${colorWithAlpha(validColor, 0.2)} 45%, transparent 100%)`
            : 'linear-gradient(to top, rgba(15, 17, 26, 0.85) 0%, rgba(15, 17, 26, 0.2) 60%, transparent 100%)'
        }} />
      )}

      {/* Text Info & Grab Deal Link */}
      {(headline || validLink) && (
        <div className="hero-overlay-content">
          {headline && (
            <h2
              className="hero-overlay-title"
              style={{
                marginBottom: validLink ? '4px' : '0'
              }}
            >
              {headline}
            </h2>
          )}
          {validLink && (
            <div style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '4px',
              backgroundColor: headline ? 'transparent' : 'rgba(15, 17, 26, 0.72)',
              padding: headline ? '0' : '4px 10px',
              borderRadius: headline ? '0' : '999px',
              color: 'var(--color-saffron-gold)',
              fontSize: '0.8rem',
              fontWeight: 700
            }}>
              <span>Grab Deal</span>
              <ExternalLink size={12} />
            </div>
          )}
        </div>
      )}
    </div>
  );
}
