import { Product, SortOption } from '../types/deals';
import {
  getCategories,
  getDiscountPercentage,
  getOptionalRating,
  getParsedPrice,
  getStableId,
  isTopPick,
  isVisible,
  normalizeMarket
} from '../utils/productUtils';
import {
  buildProductSearchIndex,
  fieldMatchesVariant,
  getTokenVariants,
  matchesParsedSearch,
  parseSearchQuery,
  ParsedSearchQuery,
  ProductSearchIndex
} from '../utils/searchUtils';

export function filterAndRankProducts(
  products: Product[],
  searchQuery: string,
  selectedCategory: string,
  selectedMarket: string,
  sortOption: SortOption,
  onlyTopPicks: boolean,
  wishlistIds?: Set<string>,
  onlyWishlist?: boolean
): Product[] {
  const parsedQuery = parseSearchQuery(searchQuery);
  const indexCache = new Map<Product, ProductSearchIndex>();

  // 1. Initial Filtering
  const filtered = products.filter((product, idx) => {
    if (!isVisible(product)) return false;

    if (onlyWishlist) {
      if (!wishlistIds || wishlistIds.size === 0) return false;
      const stableId = getStableId(product, idx);
      if (!wishlistIds.has(stableId)) return false;
    }

    if (onlyTopPicks && !isTopPick(product)) return false;

    // Marketplace filter (normalized for Flipkard/Flipkart, Ajo/AJIO, etc.)
    if (selectedMarket !== 'All') {
      const normalized = normalizeMarket(product.MARKET).toLowerCase();
      if (normalized !== selectedMarket.toLowerCase()) return false;
    }

    // Category filter
    if (selectedCategory !== 'All') {
      const cats = getCategories(product).map(c => c.toLowerCase());
      const catField = (product.CATEGORY || '').toLowerCase();
      const target = selectedCategory.toLowerCase();
      const matched = cats.some(c => c.includes(target) || target.includes(c)) || catField.includes(target);
      if (!matched) return false;
    }

    // Enhanced search query matching (name, category, brand/market, ID, Hindi/Hinglish, spelling & price)
    if (parsedQuery.textTokens.length > 0 || parsedQuery.minPrice !== null || parsedQuery.maxPrice !== null) {
      const searchIdx = buildProductSearchIndex(product, idx);
      indexCache.set(product, searchIdx);
      if (!matchesParsedSearch(product, idx, parsedQuery, searchIdx)) {
        return false;
      }
    }

    return true;
  });

  // 2. Sorting / Ranking
  switch (sortOption) {
    case 'discount-high':
      return [...filtered].sort((a, b) => getDiscountPercentage(b) - getDiscountPercentage(a));

    case 'price-low':
      return [...filtered].sort((a, b) => {
        const pa = getParsedPrice(a) ?? Infinity;
        const pb = getParsedPrice(b) ?? Infinity;
        return pa - pb;
      });

    case 'price-high':
      return [...filtered].sort((a, b) => {
        const pa = getParsedPrice(a) ?? -Infinity;
        const pb = getParsedPrice(b) ?? -Infinity;
        return pb - pa;
      });

    case 'rating-high':
      return [...filtered].sort((a, b) => (getOptionalRating(b) ?? 0) - (getOptionalRating(a) ?? 0));

    case 'smart':
    default:
      return [...filtered].sort((a, b) => {
        const scoreB = computeSmartScore(b, parsedQuery, indexCache.get(b));
        const scoreA = computeSmartScore(a, parsedQuery, indexCache.get(a));
        if (scoreB !== scoreA) {
          return scoreB - scoreA;
        }
        return (a._ROW ?? a.sortOrder ?? 0) - (b._ROW ?? b.sortOrder ?? 0);
      });
  }
}

function computeSmartScore(
  product: Product,
  parsed: ParsedSearchQuery,
  searchIdx?: ProductSearchIndex
): number {
  let score = 0;
  const idx = searchIdx || buildProductSearchIndex(product, product._ROW ?? product.sortOrder ?? 0);
  const query = parsed.raw;
  const tokens = parsed.textTokens;

  // Search relevance
  if (query.length > 0 && tokens.length > 0) {
    if (idx.name === query) score += 1000;
    else if (idx.name.startsWith(query)) score += 500;
    else if (idx.name.includes(query)) score += 300;

    for (const token of tokens) {
      const originalLower = token.toLowerCase();
      const variants = getTokenVariants(token);
      if (variants.some(v => fieldMatchesVariant(idx.name, v, originalLower))) score += 150;
      if (variants.some(v => fieldMatchesVariant(idx.keywords, v, originalLower))) score += 100;
      if (variants.some(v => fieldMatchesVariant(idx.cat, v, originalLower))) score += 80;
      if (variants.some(v => fieldMatchesVariant(idx.market, v, originalLower))) score += 60;
      if (variants.some(v => fieldMatchesVariant(idx.idText, v, originalLower))) score += 50;
      if (variants.some(v => fieldMatchesVariant(idx.desc, v, originalLower))) score += 30;
    }
  }

  // TOP status boost
  if (isTopPick(product)) {
    score += 200;
  }

  // Discount boost
  const discount = getDiscountPercentage(product);
  score += discount * 1.5;

  // Rating boost (only real Sheet ratings)
  const rating = getOptionalRating(product) ?? 0;
  score += rating * 15;

  // Badge presence boost
  if (product.BADGE && product.BADGE.trim()) {
    score += 50;
  }

  // Completeness (image, description)
  if (product.IMAGE && product.IMAGE.trim()) {
    score += 20;
  }

  return score;
}
