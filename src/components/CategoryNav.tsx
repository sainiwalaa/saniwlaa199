import React, { useMemo } from 'react';
import { Crown, Menu, Shirt, Tag } from 'lucide-react';
import { HeaderCategory } from '../types/deals';
import { hasValidLink } from '../utils/productUtils';
import { getCategoryPath } from '../utils/urlUtils';

interface CategoryNavProps {
  categories: string[];
  headerCategories?: HeaderCategory[];
  categoryCounts?: Record<string, number>;
  selectedCategory: string;
  onSelectCategory: (cat: string) => void;
  onlyTopPicks: boolean;
  onToggleTopPicks: () => void;
}

export const CategoryNav: React.FC<CategoryNavProps> = ({
  categories,
  headerCategories = [],
  categoryCounts,
  selectedCategory,
  onSelectCategory,
  onlyTopPicks,
  onToggleTopPicks
}) => {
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

  const hasCounts = Boolean(categoryCounts && Object.keys(categoryCounts).length > 0);
  const isAllActive = !onlyTopPicks && selectedCategory === 'All';

  return (
    <nav
      aria-label="Categories"
      style={{
        backgroundColor: 'var(--color-navy-dark)',
        borderTop: '1px solid #1e293b',
        borderBottom: '1px solid #1e293b',
        padding: '8px 16px'
      }}
    >
      <div
        style={{
          maxWidth: '1440px',
          margin: '0 auto',
          display: 'flex',
          alignItems: 'center',
          gap: '8px',
          overflowX: 'auto'
        }}
        className="no-scrollbar"
      >
        {/* All Categories Link */}
        <a
          href="/"
          aria-current={isAllActive ? 'page' : undefined}
          onClick={(e) => {
            e.preventDefault();
            if (onlyTopPicks) onToggleTopPicks();
            onSelectCategory('All');
          }}
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: '6px',
            padding: '7px 14px',
            borderRadius: '10px',
            fontSize: '0.8rem',
            fontWeight: isAllActive ? 700 : 600,
            whiteSpace: 'nowrap',
            backgroundColor: isAllActive ? 'var(--color-navy-surface)' : 'transparent',
            color: isAllActive ? '#ffffff' : '#cbd5e1',
            border: isAllActive ? '1px solid #334155' : '1px solid transparent',
            transition: 'all 0.15s ease'
          }}
        >
          <Menu size={14} color={isAllActive ? '#fbbf24' : '#94a3b8'} />
          <span>All Categories</span>
        </a>

        {/* Top Picks Chip */}
        <button
          type="button"
          aria-pressed={onlyTopPicks}
          onClick={onToggleTopPicks}
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: '5px',
            padding: '7px 14px',
            borderRadius: '10px',
            fontSize: '0.8rem',
            fontWeight: onlyTopPicks ? 700 : 600,
            whiteSpace: 'nowrap',
            backgroundColor: onlyTopPicks ? 'var(--color-navy-surface)' : 'transparent',
            color: onlyTopPicks ? '#fbbf24' : '#cbd5e1',
            border: onlyTopPicks ? '1px solid #f59e0b' : '1px solid transparent',
            transition: 'all 0.15s ease'
          }}
        >
          <Crown size={13} color={onlyTopPicks ? '#fbbf24' : '#f59e0b'} />
          <span>Top Picks</span>
        </button>

        {/* Dynamic Categories from Google Sheets */}
        {categories
          .filter(category => {
            if (category === 'All') return false;
            if (!hasCounts) return true;
            return (categoryCounts![category.trim().toLowerCase()] || 0) > 0;
          })
          .map(category => {
            const isSelected = !onlyTopPicks && selectedCategory.toLowerCase() === category.toLowerCase();
            const meta = headerMetaMap.get(category.trim().toLowerCase());
            const textInfo = (meta?.TEXTINFO || '').trim();
            const iconUrl = (meta?.ICON || '').trim();
            const validIcon = hasValidLink(iconUrl);
            const validPageLink = hasValidLink(meta?.PAGELINK);
            const categoryHref = getCategoryPath(category);
            const CategoryDecorIcon = category.toLowerCase().includes('fashion') ? Shirt : Tag;

            return (
              <a
                key={category}
                href={categoryHref}
                aria-current={isSelected ? 'page' : undefined}
                title={textInfo || undefined}
                onClick={(e) => {
                  e.preventDefault();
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
                  padding: '7px 14px',
                  borderRadius: '10px',
                  fontSize: '0.8rem',
                  fontWeight: isSelected ? 700 : 500,
                  whiteSpace: 'nowrap',
                  backgroundColor: isSelected ? 'var(--color-navy-surface)' : 'transparent',
                  color: isSelected ? '#fbbf24' : '#cbd5e1',
                  border: isSelected ? '1px solid #f59e0b' : '1px solid transparent',
                  transition: 'all 0.15s ease'
                }}
              >
                {validIcon && (
                  <CategoryDecorIcon
                    size={14}
                    aria-hidden="true"
                    color={isSelected ? '#fbbf24' : '#cbd5e1'}
                    style={{
                      width: '16px',
                      height: '16px',
                      padding: '1px',
                      borderRadius: '3px',
                      flexShrink: 0
                    }}
                  />
                )}
                <span>{category}</span>
              </a>
            );
          })}
      </div>
    </nav>
  );
};
