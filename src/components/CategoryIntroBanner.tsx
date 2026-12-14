import React from 'react';
import { Product } from '../types/deals';
import { getCategorySeoIntro } from '../data/categorySeoContent';
import { getProductPath } from '../utils/urlUtils';

interface CategoryIntroBannerProps {
  category: string;
  products: Product[];
  allProducts?: Product[];
  headingAs?: 'h1' | 'h2';
  onSelectProduct?: (product: Product) => void;
}

export const CategoryIntroBanner: React.FC<CategoryIntroBannerProps> = ({
  category,
  products,
  allProducts,
  headingAs = 'h1',
  onSelectProduct
}) => {
  const intro = getCategorySeoIntro(category, products);
  const HeadingTag = headingAs;
  const featuredLinks = products.filter(p => (p.NAME || '').trim()).slice(0, 3);

  return (
    <section
      aria-label={`${category} overview`}
      style={{
        backgroundColor: '#ffffff',
        border: '1px solid var(--color-border)',
        borderRadius: '14px',
        padding: '14px 16px',
        marginBottom: '16px',
        boxShadow: '0 2px 8px rgba(15, 17, 26, 0.03)',
        minWidth: 0
      }}
    >
      <HeadingTag
        style={{
          fontSize: '1.1rem',
          fontWeight: 800,
          color: 'var(--color-text-main)',
          marginBottom: '4px',
          lineHeight: 1.35,
          overflowWrap: 'anywhere'
        }}
      >
        {intro.heading}
      </HeadingTag>
      <p
        style={{
          fontSize: '0.86rem',
          color: '#334155',
          lineHeight: 1.55,
          marginBottom: '4px',
          overflowWrap: 'anywhere'
        }}
      >
        {intro.summary}
      </p>
      <p
        style={{
          fontSize: '0.8rem',
          color: 'var(--color-text-muted)',
          lineHeight: 1.5,
          overflowWrap: 'anywhere'
        }}
      >
        {intro.browsingTip}
      </p>

      {featuredLinks.length > 0 && (
        <div
          style={{
            display: 'flex',
            flexWrap: 'wrap',
            alignItems: 'center',
            gap: '6px',
            marginTop: '10px',
            paddingTop: '8px',
            borderTop: '1px solid var(--color-border)'
          }}
        >
          <span style={{ fontSize: '0.74rem', fontWeight: 700, color: '#475569' }}>
            Featured in {category}:
          </span>
          {featuredLinks.map((prod, i) => {
            const globalIdx = allProducts ? Math.max(0, allProducts.indexOf(prod)) : i;
            const path = getProductPath(prod, globalIdx);
            const shortName =
              (prod.NAME || '').trim().length > 42
                ? `${(prod.NAME || '').trim().slice(0, 40)}...`
                : (prod.NAME || '').trim();
            return (
              <a
                key={path}
                href={path}
                onClick={(e) => {
                  if (onSelectProduct) {
                    e.preventDefault();
                    onSelectProduct(prod);
                  }
                }}
                style={{
                  fontSize: '0.73rem',
                  fontWeight: 600,
                  color: '#0f172a',
                  backgroundColor: '#f8fafc',
                  border: '1px solid var(--color-border)',
                  padding: '3px 9px',
                  borderRadius: '999px',
                  maxWidth: '100%',
                  overflowWrap: 'anywhere'
                }}
              >
                {shortName}
              </a>
            );
          })}
        </div>
      )}
    </section>
  );
};
