import React, { useMemo, useState } from 'react';
import { Crown } from 'lucide-react';
import { HeaderCategory } from '../types/deals';
import { hasValidLink } from '../utils/productUtils';

interface CategoryNavProps {
  categories: string[];
  headerCategories?: HeaderCategory[];
  selectedCategory: string;
  onSelectCategory: (cat: string) => void;
  onlyTopPicks: boolean;
  onToggleTopPicks: () => void;
}

export const CategoryNav: React.FC<CategoryNavProps> = ({
  categories,
  headerCategories = [],
  selectedCategory,
  onSelectCategory,
  onlyTopPicks,
  onToggleTopPicks
}) => {
  const [failedIcons, setFailedIcons] = useState<Set<string>>(() => new Set());

  const headerMetaMap = useMemo(() => {
    const map = new Map<string, HeaderCategory>();
    headerCategories.forEach(item => {
      const key = (item.CATEGORY || '').trim().toLowerCase();
      if (key && !map.has(key)) {
        map.set(key, item);
      }
    });
    return map;
  }, [headerCategories]);

  return (
    <div style={{
      backgroundColor: '#ffffff',
      borderBottom: '1px solid var(--color-border)',
      padding: '8px 16px',
      boxShadow: '0 2px 8px rgba(0,0,0,0.02)'
    }}>
      <div style={{
        maxWidth: '1280px',
        margin: '0 auto',
        display: 'flex',
        alignItems: 'center',
        gap: '8px',
        overflowX: 'auto'
      }} className="no-scrollbar">
        {/* Top Picks Special Chip */}
        <button
          onClick={onToggleTopPicks}
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: '5px',
            padding: '6px 14px',
            borderRadius: '20px',
            fontSize: '0.8rem',
            fontWeight: 700,
            whiteSpace: 'nowrap',
            backgroundColor: onlyTopPicks ? 'var(--color-jaipur-rose)' : '#fff',
            color: onlyTopPicks ? '#fff' : 'var(--color-text-main)',
            border: `1px solid ${onlyTopPicks ? 'var(--color-jaipur-rose)' : 'var(--color-border)'}`,
            transition: 'all 0.15s ease'
          }}
        >
          <Crown size={14} color={onlyTopPicks ? '#fff' : 'var(--color-saffron)'} />
          <span>Top Picks</span>
        </button>

        {/* Dynamic Categories from Google Sheets */}
        {categories.map(category => {
          const isSelected = !onlyTopPicks && selectedCategory.toLowerCase() === category.toLowerCase();
          const meta = headerMetaMap.get(category.trim().toLowerCase());
          const textInfo = (meta?.TEXTINFO || '').trim();
          const iconUrl = (meta?.ICON || '').trim();
          const validIcon = hasValidLink(iconUrl) && !failedIcons.has(iconUrl);
          const validPageLink = hasValidLink(meta?.PAGELINK);

          return (
            <button
              key={category}
              title={textInfo || undefined}
              onClick={() => {
                if (onlyTopPicks) onToggleTopPicks();
                onSelectCategory(category);
                if (validPageLink && meta?.PAGELINK) {
                  window.open(meta.PAGELINK.trim(), '_blank', 'noopener,noreferrer');
                }
              }}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '6px',
                padding: '6px 14px',
                borderRadius: '20px',
                fontSize: '0.8rem',
                fontWeight: isSelected ? 700 : 500,
                whiteSpace: 'nowrap',
                backgroundColor: isSelected ? 'var(--color-saffron)' : '#fff',
                color: isSelected ? '#fff' : 'var(--color-text-main)',
                border: `1px solid ${isSelected ? 'var(--color-saffron)' : 'var(--color-border)'}`,
                transition: 'all 0.15s ease'
              }}
            >
              {validIcon && (
                <img
                  src={iconUrl}
                  alt=""
                  aria-hidden="true"
                  style={{
                    width: '16px',
                    height: '16px',
                    objectFit: 'contain',
                    borderRadius: '3px',
                    flexShrink: 0
                  }}
                  onError={() => {
                    setFailedIcons(prev => {
                      const next = new Set(prev);
                      next.add(iconUrl);
                      return next;
                    });
                  }}
                />
              )}
              <span>{category}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
};
