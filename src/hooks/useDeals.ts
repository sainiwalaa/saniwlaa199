import { useState, useEffect, useMemo, useCallback, useRef } from 'react';
import { ApiResponse, FooterItem, Product, SortOption } from '../types/deals';
import { fetchDealsApi } from '../services/apiService';
import {
  getCachedApiResponse,
  getWishlistIds,
  saveWishlistIds
} from '../services/cacheService';
import { filterAndRankProducts } from '../services/rankingService';
import {
  getCategories,
  getDiscountPercentage,
  getStableId,
  isTopPick,
  isVisible,
  normalizeMarket
} from '../utils/productUtils';
import {
  AppRoute,
  findCategoryByUrlParam,
  findProductByUrlParam,
  getCategoryPath,
  getInfoPagePath,
  getProductPath,
  InfoPageSlug,
  navigateToPath,
  parseQueryFilterParams,
  parseRouteFromPathname
} from '../utils/urlUtils';
import {
  clearDealsFilterState,
  clearSavedScrollForLocation,
  isReloadNavigation,
  readDealsFilterState,
  saveDealsFilterState,
  scrollToTopForNavigation
} from '../utils/navigationState';

const EMPTY_WISHLIST = new Set<string>();

function decodeRouteLabel(param: string): string {
  let decoded = param;
  try {
    decoded = decodeURIComponent(param);
  } catch {
    // keep raw param
  }
  return decoded.replace(/-/g, ' ').trim();
}

function buildCategoriesList(data: ApiResponse | null): string[] {
  const visibleProds = (data?.products || []).filter(isVisible);
  const visibleHdrs = (data?.header || []).filter(c => String(c.SHOW).toUpperCase() !== 'NO');
  const ordered: string[] = [];
  const seenLower = new Set<string>();

  visibleHdrs.forEach(h => {
    const clean = (h.CATEGORY || '').trim();
    const lower = clean.toLowerCase();
    if (clean && !seenLower.has(lower)) {
      seenLower.add(lower);
      ordered.push(clean);
    }
  });

  const extra: string[] = [];
  visibleProds.forEach(p => {
    getCategories(p).forEach(c => {
      const clean = c.trim();
      const lower = clean.toLowerCase();
      if (clean && !seenLower.has(lower)) {
        seenLower.add(lower);
        extra.push(clean);
      }
    });
  });

  extra.sort((a, b) => a.localeCompare(b));
  return ['All', ...ordered, ...extra];
}

export interface UseDealsOptions {
  initialApiData?: ApiResponse | null;
  initialPathname?: string;
}

export function useDeals(options: UseDealsOptions = {}) {
  const initialApiData = options.initialApiData ?? null;
  const hasInitialSnapshot = Boolean(initialApiData && Array.isArray(initialApiData.products));
  const resolvedPathname =
    options.initialPathname ?? (typeof window !== 'undefined' ? window.location.pathname : '/');
  const initialRoute = parseRouteFromPathname(resolvedPathname);

  const initialVisibleProducts = hasInitialSnapshot
    ? (initialApiData!.products || []).filter(isVisible)
    : [];
  const initialCategories = hasInitialSnapshot ? buildCategoriesList(initialApiData) : ['All'];

  const initialMatchedCategory =
    hasInitialSnapshot && initialRoute.type === 'category'
      ? findCategoryByUrlParam(initialCategories, initialRoute.param)
      : null;

  const initialCategoryCount = initialMatchedCategory
    ? initialVisibleProducts.filter(p =>
        getCategories(p).some(c => c.trim().toLowerCase() === initialMatchedCategory.toLowerCase())
      ).length
    : 0;

  const initialSelectedCategory =
    initialMatchedCategory && initialCategoryCount > 0 ? initialMatchedCategory : 'All';

  const initialSelectedProduct =
    hasInitialSnapshot && initialRoute.type === 'product'
      ? findProductByUrlParam(initialVisibleProducts, initialRoute.param)
      : null;

  const initialIsNotFound = (() => {
    if (initialRoute.type === 'not-found') return true;
    if (hasInitialSnapshot && initialRoute.type === 'product' && !initialSelectedProduct) return true;
    if (
      hasInitialSnapshot &&
      initialRoute.type === 'category' &&
      (!initialMatchedCategory || initialCategoryCount === 0)
    ) {
      return true;
    }
    return false;
  })();

  const hasDataRef = useRef<boolean>(hasInitialSnapshot);
  const pendingRouteRef = useRef<AppRoute | null>(
    !hasInitialSnapshot &&
      initialRoute.type !== 'page' &&
      initialRoute.type !== 'home' &&
      initialRoute.type !== 'not-found'
      ? initialRoute
      : null
  );

  const [apiData, setApiData] = useState<ApiResponse | null>(initialApiData);
  const [isLoading, setIsLoading] = useState<boolean>(!hasInitialSnapshot);
  const [isRefreshing, setIsRefreshing] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const [isNotFoundRoute, setIsNotFoundRoute] = useState<boolean>(initialIsNotFound);

  // Filters & State
  const [searchQuery, setSearchQueryState] = useState('');
  const [selectedCategory, setSelectedCategoryState] = useState(initialSelectedCategory);
  const [selectedMarket, setSelectedMarketState] = useState('All');
  const [sortOption, setSortOption] = useState<SortOption>('smart');
  const [onlyTopPicks, setOnlyTopPicksState] = useState(false);
  const [onlyWishlist, setOnlyWishlistState] = useState(false);

  // Info Pages & Modals
  const [activeInfoPage, setActiveInfoPage] = useState<InfoPageSlug | null>(
    initialRoute.type === 'page' ? initialRoute.slug : null
  );
  const [selectedProduct, setSelectedProductState] = useState<Product | null>(initialSelectedProduct);
  const [selectedFooterPage, setSelectedFooterPage] = useState<FooterItem | null>(null);

  // Wishlist (hydrated after mount to avoid localStorage SSR mismatch)
  const [wishlist, setWishlist] = useState<Set<string>>(() => new Set());

  const toggleWishlist = useCallback((id: string) => {
    setWishlist(prev => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      saveWishlistIds(next);
      return next;
    });
  }, []);

  const isMountedRef = useRef<boolean>(true);
  const activeLoadsRef = useRef<number>(0);

  useEffect(() => {
    isMountedRef.current = true;
    return () => {
      isMountedRef.current = false;
    };
  }, []);

  const isManualRefreshInFlightRef = useRef<boolean>(false);

  const loadData = useCallback(async (isManualRefresh = false) => {
    if (isManualRefresh && isManualRefreshInFlightRef.current) return;
    if (isManualRefresh) isManualRefreshInFlightRef.current = true;
    activeLoadsRef.current += 1;
    if (isManualRefresh) setIsRefreshing(true);
    else if (!hasDataRef.current) setIsLoading(true);

    try {
      const data = await fetchDealsApi(2);
      if (!isMountedRef.current) return;
      hasDataRef.current = true;
      setApiData(data);
      setError(null);
    } catch (err: any) {
      console.error('Failed to load deals data:', err);
      if (!isMountedRef.current) return;
      if (!hasDataRef.current) {
        setError(err?.message || 'Unable to connect to SAINIWALAA Deals server.');
      } else if (isManualRefresh) {
        setError('Could not refresh latest deals. Showing saved deals.');
      }
    } finally {
      if (isManualRefresh) isManualRefreshInFlightRef.current = false;
      activeLoadsRef.current = Math.max(0, activeLoadsRef.current - 1);
      if (isMountedRef.current && activeLoadsRef.current === 0) {
        setIsLoading(false);
        setIsRefreshing(false);
      }
    }
  }, []);

  const [filterHydrated, setFilterHydrated] = useState<boolean>(false);
  const prevRouteTypeRef = useRef<AppRoute['type']>(initialRoute.type);

  useEffect(() => {
    setWishlist(getWishlistIds());

    if (typeof window !== 'undefined') {
      const currentRoute = parseRouteFromPathname(window.location.pathname);
      prevRouteTypeRef.current = currentRoute.type;
      const queryFilters = parseQueryFilterParams(window.location.search);
      const hasUrlQuery = Boolean(queryFilters.query);
      const hasUrlStore = Boolean(queryFilters.store);

      if (currentRoute.type === 'home' || currentRoute.type === 'category') {
        if (queryFilters.query) {
          setSearchQueryState(queryFilters.query);
        }
        if (queryFilters.store) {
          const normalized = normalizeMarket(queryFilters.store);
          if (normalized && normalized !== 'Online') {
            setSelectedMarketState(normalized);
          }
        }
        if (currentRoute.type === 'home' && queryFilters.category) {
          pendingRouteRef.current = { type: 'category', param: queryFilters.category };
        }
      }

      if (
        isReloadNavigation() &&
        (currentRoute.type === 'home' || currentRoute.type === 'category')
      ) {
        const saved = readDealsFilterState(window.location.pathname);
        if (saved) {
          if (!hasUrlQuery && saved.searchQuery) {
            setSearchQueryState(saved.searchQuery);
          }
          if (!hasUrlStore && saved.selectedMarket && saved.selectedMarket !== 'All') {
            setSelectedMarketState(saved.selectedMarket);
          }
          if (saved.sortOption && saved.sortOption !== 'smart') {
            setSortOption(saved.sortOption);
          }
          if (saved.onlyTopPicks) {
            setOnlyTopPicksState(true);
          }
          if (saved.onlyWishlist) {
            setOnlyWishlistState(true);
          }
        }
      }
    }

    setFilterHydrated(true);

    const cached = getCachedApiResponse();
    if (cached) {
      hasDataRef.current = true;
      setApiData(cached);
      setIsLoading(false);
    } else {
      loadData(false);
    }
  }, [loadData]);

  // Raw visible lists
  const allProducts = useMemo(() => {
    return (apiData?.products || []).filter(isVisible);
  }, [apiData]);

  const productIndexMap = useMemo(() => {
    const map = new Map<Product, number>();
    for (let i = 0; i < allProducts.length; i++) {
      map.set(allProducts[i], i);
    }
    return map;
  }, [allProducts]);

  const heroItems = useMemo(() => {
    return (apiData?.hero || []).filter(h => String(h.SHOW).toUpperCase() !== 'NO');
  }, [apiData]);

  const headerCategories = useMemo(() => {
    return (apiData?.header || []).filter(c => String(c.SHOW).toUpperCase() !== 'NO');
  }, [apiData]);

  const footerPages = useMemo(() => {
    return (apiData?.footer || []).filter(f => String(f.SHOW).toUpperCase() !== 'NO');
  }, [apiData]);

  // Dynamic categories list preserving Google Sheet header order first, then extra product categories
  const categories = useMemo(() => {
    const ordered: string[] = [];
    const seenLower = new Set<string>();

    headerCategories.forEach(h => {
      const clean = (h.CATEGORY || '').trim();
      const lower = clean.toLowerCase();
      if (clean && !seenLower.has(lower)) {
        seenLower.add(lower);
        ordered.push(clean);
      }
    });

    const extra: string[] = [];
    allProducts.forEach(p => {
      getCategories(p).forEach(c => {
        const clean = c.trim();
        const lower = clean.toLowerCase();
        if (clean && !seenLower.has(lower)) {
          seenLower.add(lower);
          extra.push(clean);
        }
      });
    });

    extra.sort((a, b) => a.localeCompare(b));
    return ['All', ...ordered, ...extra];
  }, [headerCategories, allProducts]);

  const categoryCounts = useMemo(() => {
    const counts: Record<string, number> = {};
    allProducts.forEach(p => {
      getCategories(p).forEach(cat => {
        const key = cat.trim().toLowerCase();
        if (key) counts[key] = (counts[key] || 0) + 1;
      });
    });
    return counts;
  }, [allProducts]);

  const marketCounts = useMemo(() => {
    const counts: Record<string, number> = {
      All: allProducts.length
    };
    allProducts.forEach(p => {
      const norm = normalizeMarket(p.MARKET);
      if (norm && norm !== 'Online') {
        counts[norm] = (counts[norm] || 0) + 1;
      }
    });
    return counts;
  }, [allProducts]);

  const liveMarkets = useMemo(() => {
    const set = new Set<string>();
    allProducts.forEach(p => {
      const norm = normalizeMarket(p.MARKET);
      if (norm && norm !== 'Online') set.add(norm);
    });
    return Array.from(set).sort();
  }, [allProducts]);

  const isKnownCategory = useMemo(() => {
    if (selectedCategory === 'All') return true;
    return categories.some(c => c !== 'All' && c.toLowerCase() === selectedCategory.toLowerCase());
  }, [categories, selectedCategory]);

  // Resolve initial deep-linked URL (/product/... or /category/...) once data finishes loading
  useEffect(() => {
    if (isLoading || !pendingRouteRef.current) return;

    const route = pendingRouteRef.current;
    pendingRouteRef.current = null;

    if (route.type === 'product') {
      const matched = findProductByUrlParam(allProducts, route.param);
      if (matched) {
        const idx = Math.max(0, allProducts.indexOf(matched));
        setSelectedProductState(matched);
        setIsNotFoundRoute(false);
        prevRouteTypeRef.current = 'product';
        navigateToPath(getProductPath(matched, idx), true);
      } else if (allProducts.length > 0) {
        setSelectedProductState(null);
        setIsNotFoundRoute(true);
        prevRouteTypeRef.current = 'not-found';
      }
    } else if (route.type === 'category') {
      const matched = findCategoryByUrlParam(categories, route.param);
      const matchedCount = matched ? categoryCounts[matched.trim().toLowerCase()] || 0 : 0;
      if (matched && matchedCount > 0) {
        setSelectedCategoryState(matched);
        setIsNotFoundRoute(false);
        prevRouteTypeRef.current = 'category';
      } else if (allProducts.length > 0) {
        setSelectedCategoryState('All');
        setIsNotFoundRoute(true);
        prevRouteTypeRef.current = 'not-found';
      } else {
        const readable = decodeRouteLabel(route.param);
        setSelectedCategoryState(readable || 'All');
        prevRouteTypeRef.current = 'category';
      }
    }
  }, [isLoading, allProducts, categories, categoryCounts]);

  // Keep selectedProduct synced if apiData refreshes while modal is open
  useEffect(() => {
    if (!selectedProduct || allProducts.length === 0) return;
    if (allProducts.includes(selectedProduct)) return;
    const currentId = getStableId(selectedProduct, 0);
    const refreshedMatch = allProducts.find((p, idx) => getStableId(p, idx) === currentId) || null;
    if (refreshedMatch) {
      setSelectedProductState(refreshedMatch);
    }
  }, [allProducts, selectedProduct]);

  // Browser Back & Forward button handling
  useEffect(() => {
    const applyListRouteFilters = (returningFromProduct: boolean) => {
      const queryFilters = parseQueryFilterParams(window.location.search);
      const hasUrlQuery = Boolean(queryFilters.query);
      const hasUrlStore = Boolean(queryFilters.store);
      const saved = returningFromProduct ? readDealsFilterState(window.location.pathname) : null;

      if (hasUrlQuery) {
        setSearchQueryState(queryFilters.query || '');
      } else {
        setSearchQueryState(saved?.searchQuery || '');
      }

      if (hasUrlStore) {
        const normalized = normalizeMarket(queryFilters.store || '');
        setSelectedMarketState(normalized && normalized !== 'Online' ? normalized : 'All');
      } else {
        setSelectedMarketState(saved?.selectedMarket || 'All');
      }

      setSortOption(saved?.sortOption || 'smart');
      setOnlyTopPicksState(Boolean(saved?.onlyTopPicks));
      setOnlyWishlistState(Boolean(saved?.onlyWishlist));
    };

    const handlePopState = () => {
      const route = parseRouteFromPathname(window.location.pathname);
      if (
        route.type === 'resources' ||
        route.type === 'sarkari-kaam' ||
        route.type === 'blog' ||
        route.type === 'community'
      ) {
        return;
      }

      const wasProductRoute = prevRouteTypeRef.current === 'product';
      prevRouteTypeRef.current = route.type;
      setSelectedFooterPage(null);

      if (route.type === 'not-found') {
        setActiveInfoPage(null);
        setSelectedProductState(null);
        setSelectedCategoryState('All');
        setSearchQueryState('');
        setSelectedMarketState('All');
        setSortOption('smart');
        setOnlyTopPicksState(false);
        setOnlyWishlistState(false);
        setIsNotFoundRoute(true);
      } else if (route.type === 'page') {
        setActiveInfoPage(route.slug);
        setSelectedProductState(null);
        setSearchQueryState('');
        setSelectedMarketState('All');
        setSortOption('smart');
        setOnlyTopPicksState(false);
        setOnlyWishlistState(false);
        setSelectedCategoryState('All');
        setIsNotFoundRoute(false);
      } else if (route.type === 'product') {
        setActiveInfoPage(null);
        const matched = findProductByUrlParam(allProducts, route.param);
        setSelectedProductState(matched);
        setIsNotFoundRoute(allProducts.length > 0 && !matched);
      } else if (route.type === 'category') {
        setActiveInfoPage(null);
        setSelectedProductState(null);
        applyListRouteFilters(wasProductRoute);
        const matched = findCategoryByUrlParam(categories, route.param);
        const matchedCount = matched ? categoryCounts[matched.trim().toLowerCase()] || 0 : 0;
        if (matched && matchedCount > 0) {
          setSelectedCategoryState(matched);
          setIsNotFoundRoute(false);
        } else {
          setSelectedCategoryState('All');
          setIsNotFoundRoute(allProducts.length > 0);
        }
      } else {
        setActiveInfoPage(null);
        setSelectedProductState(null);
        setSelectedCategoryState('All');
        setIsNotFoundRoute(false);
        applyListRouteFilters(wasProductRoute);
      }
    };

    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, [allProducts, categories, categoryCounts]);

  // Persist non-sensitive UI filters per route path for safe reload restoration
  useEffect(() => {
    const currentRouteType =
      typeof window !== 'undefined'
        ? parseRouteFromPathname(window.location.pathname).type
        : 'home';
    if (
      !filterHydrated ||
      activeInfoPage ||
      isNotFoundRoute ||
      selectedProduct ||
      (currentRouteType !== 'home' && currentRouteType !== 'category')
    ) {
      return;
    }
    saveDealsFilterState({
      searchQuery,
      selectedMarket,
      sortOption,
      onlyTopPicks,
      onlyWishlist
    });
  }, [
    filterHydrated,
    searchQuery,
    selectedMarket,
    sortOption,
    onlyTopPicks,
    onlyWishlist,
    activeInfoPage,
    isNotFoundRoute,
    selectedProduct
  ]);

  // Filtered & Ranked Products (skip wishlist dependency when not viewing wishlist)
  const activeWishlistFilter = onlyWishlist ? wishlist : EMPTY_WISHLIST;
  const filteredProducts = useMemo(() => {
    return filterAndRankProducts(
      allProducts,
      searchQuery,
      selectedCategory,
      selectedMarket,
      sortOption,
      onlyTopPicks,
      activeWishlistFilter,
      onlyWishlist
    );
  }, [
    allProducts,
    searchQuery,
    selectedCategory,
    selectedMarket,
    sortOption,
    onlyTopPicks,
    activeWishlistFilter,
    onlyWishlist
  ]);

  // Curated Deal Sections
  const trendingDeals = useMemo(() => {
    return allProducts
      .filter(p => (p.BADGE && p.BADGE.trim()) || getDiscountPercentage(p) >= 30)
      .sort((a, b) => getDiscountPercentage(b) - getDiscountPercentage(a))
      .slice(0, 10);
  }, [allProducts]);

  const topPicks = useMemo(() => {
    return allProducts.filter(isTopPick).slice(0, 10);
  }, [allProducts]);

  const bestDiscounts = useMemo(() => {
    return allProducts
      .filter(p => getDiscountPercentage(p) >= 40)
      .sort((a, b) => getDiscountPercentage(b) - getDiscountPercentage(a))
      .slice(0, 10);
  }, [allProducts]);

  const setSearchQuery = useCallback(
    (q: string) => {
      setIsNotFoundRoute(false);
      if (q.trim().length > 0 && activeInfoPage) {
        setActiveInfoPage(null);
        navigateToPath('/');
      }
      setSearchQueryState(q);
    },
    [activeInfoPage]
  );

  const setSelectedMarket = useCallback(
    (market: string) => {
      setIsNotFoundRoute(false);
      if (activeInfoPage) {
        setActiveInfoPage(null);
        navigateToPath('/');
      }
      setSelectedMarketState(market);
    },
    [activeInfoPage]
  );

  const setOnlyTopPicks = useCallback(
    (val: boolean) => {
      setIsNotFoundRoute(false);
      if (activeInfoPage) {
        setActiveInfoPage(null);
        navigateToPath('/');
      }
      setOnlyTopPicksState(val);
    },
    [activeInfoPage]
  );

  const setOnlyWishlist = useCallback(
    (val: boolean) => {
      setIsNotFoundRoute(false);
      if (activeInfoPage) {
        setActiveInfoPage(null);
        navigateToPath('/');
      }
      setOnlyWishlistState(val);
    },
    [activeInfoPage]
  );

  const setSelectedCategory = useCallback((cat: string) => {
    setIsNotFoundRoute(false);
    setActiveInfoPage(null);
    setSelectedProductState(null);
    setSelectedCategoryState(cat);
    prevRouteTypeRef.current = cat === 'All' ? 'home' : 'category';
    navigateToPath(cat === 'All' ? '/' : getCategoryPath(cat));
  }, []);

  const setSelectedProduct = useCallback(
    (product: Product | null) => {
      setIsNotFoundRoute(false);
      if (product) {
        const directIdx = allProducts.indexOf(product);
        const idx = directIdx >= 0 ? directIdx : 0;
        const currentDepth =
          typeof window !== 'undefined'
            ? (window.history.state as { modalDepth?: unknown } | null)?.modalDepth
            : undefined;
        const nextModalDepth =
          typeof currentDepth === 'number' && Number.isInteger(currentDepth) && currentDepth >= 1
            ? currentDepth + 1
            : 1;
        setActiveInfoPage(null);
        setSelectedProductState(product);
        prevRouteTypeRef.current = 'product';
        navigateToPath(getProductPath(product, idx), false, { modalDepth: nextModalDepth });
      } else {
        const modalDepth =
          typeof window !== 'undefined'
            ? (window.history.state as { modalDepth?: unknown } | null)?.modalDepth
            : undefined;
        setSelectedProductState(null);
        if (
          typeof window !== 'undefined' &&
          typeof modalDepth === 'number' &&
          Number.isInteger(modalDepth) &&
          modalDepth >= 1
        ) {
          if (modalDepth === 1) {
            window.history.back();
          } else {
            window.history.go(-modalDepth);
          }
          return;
        }
        prevRouteTypeRef.current = selectedCategory !== 'All' ? 'category' : 'home';
        navigateToPath(selectedCategory !== 'All' ? getCategoryPath(selectedCategory) : '/');
      }
    },
    [allProducts, selectedCategory]
  );

  const navigateToInfoPage = useCallback((slug: InfoPageSlug) => {
    setIsNotFoundRoute(false);
    setSearchQueryState('');
    setSelectedCategoryState('All');
    setSelectedMarketState('All');
    setSortOption('smart');
    setOnlyTopPicksState(false);
    setOnlyWishlistState(false);
    setSelectedProductState(null);
    setSelectedFooterPage(null);
    setActiveInfoPage(slug);
    prevRouteTypeRef.current = 'page';
    clearDealsFilterState('/');
    const nextPath = getInfoPagePath(slug);
    clearSavedScrollForLocation(nextPath);
    navigateToPath(nextPath);
    scrollToTopForNavigation('auto');
  }, []);

  const resetFilters = useCallback(() => {
    setIsNotFoundRoute(false);
    setSearchQueryState('');
    setSelectedCategoryState('All');
    setSelectedMarketState('All');
    setSortOption('smart');
    setOnlyTopPicksState(false);
    setOnlyWishlistState(false);
    setSelectedProductState(null);
    setActiveInfoPage(null);
    prevRouteTypeRef.current = 'home';
    clearDealsFilterState('/');
    clearDealsFilterState();
    navigateToPath('/');
  }, []);

  const refresh = useCallback(() => {
    loadData(true);
  }, [loadData]);

  const selectedProductIndex = useMemo(() => {
    if (!selectedProduct) return 0;
    const directIdx = productIndexMap.get(selectedProduct);
    if (directIdx !== undefined) return directIdx;
    const targetId = getStableId(selectedProduct, 0);
    const matchedIdx = allProducts.findIndex((p, i) => getStableId(p, i) === targetId);
    return matchedIdx >= 0 ? matchedIdx : 0;
  }, [allProducts, productIndexMap, selectedProduct]);

  return {
    isLoading,
    isRefreshing,
    error,
    refresh,
    allProducts,
    productIndexMap,
    filteredProducts,
    trendingDeals,
    topPicks,
    bestDiscounts,
    heroItems,
    headerCategories,
    footerPages,
    categories,
    categoryCounts,
    liveMarkets,
    marketCounts,
    isKnownCategory,
    isNotFoundRoute,
    // Filters
    searchQuery,
    setSearchQuery,
    selectedCategory,
    setSelectedCategory,
    selectedMarket,
    setSelectedMarket,
    sortOption,
    setSortOption,
    onlyTopPicks,
    setOnlyTopPicks,
    onlyWishlist,
    setOnlyWishlist,
    resetFilters,
    // Info Pages & Modals
    activeInfoPage,
    navigateToInfoPage,
    wishlist,
    toggleWishlist,
    selectedProduct,
    selectedProductIndex,
    setSelectedProduct,
    selectedFooterPage,
    setSelectedFooterPage
  };
}
