import React from 'react';
import { Product } from '../types/deals';
import { getCategorySeoIntro } from '../data/categorySeoContent';

interface CategoryIntroBannerProps {
  category: string;
  products: Product[];
}

export const CategoryIntroBanner: React.FC<CategoryIntroBannerProps> = ({
  category,
  products
}) => {
  const intro = getCategorySeoIntro(category, products);

  return (
    <section
      aria-label={`${category} overview`}
      style={{
        backgroundColor: '#ffffff',
        border: '1px solid var(--color-border)',
        borderRadius: '14px',
        padding: '14px 18px',
        marginBottom: '16px',
        boxShadow: '0 2px 8px rgba(15, 17, 26, 0.03)'
      }}
    >
      <h1
        style={{
          fontSize: '1.1rem',
          fontWeight: 800,
          color: 'var(--color-text-main)',
          marginBottom: '4px',
          lineHeight: 1.35
        }}
      >
        {intro.heading}
      </h1>
      <p
        style={{
          fontSize: '0.86rem',
          color: '#334155',
          lineHeight: 1.55,
          marginBottom: '4px'
        }}
      >
        {intro.summary}
      </p>
      <p
        style={{
          fontSize: '0.8rem',
          color: 'var(--color-text-muted)',
          lineHeight: 1.5
        }}
      >
        {intro.browsingTip}
      </p>
    </section>
  );
};
