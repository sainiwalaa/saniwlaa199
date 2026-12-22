import React, { Suspense, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useDeals } from './hooks/useDeals';
import { Header } from './components/Header';
import { CategoryNav } from './components/CategoryNav';
import { StoreFilterBar } from './components/StoreFilterBar';
import { CategoryIntroBanner } from './components/CategoryIntroBanner';
import { HeroSlider } from './components/HeroSlider';
import { DealSection } from './components/DealSection';
import { ProductCard } from './components/ProductCard';
import { ProductDetailModal } from './components/ProductDetailModal';
import { InfoPageView } from './components/InfoPageView';
import { FooterModal } from './components/FooterModal';
import { Footer } from './components/Footer';
import { MobileBottomNav } from './components/MobileBottomNav';
import { LoadingSkeleton } from './components/LoadingSkeleton';
import { EmptyState } from './components/EmptyState';
import { BrandLoader, BrandLoaderVariant } from './components/BrandLoader';
import { AssistantLauncher } from './components/assistant/AssistantLauncher';
import { ApiResponse, Product, SortOption } from './types/deals';
import { AssistantContextData, AssistantDealFilterAction } from './types/assistant';
import { getCachedApiResponse } from './services/cacheService';
import { getStableId } from './utils/productUtils';
import {
  clearProgrammaticScrollGuard,
  clearSavedScrollForLocation,
  configureManualScrollRestoration,
  getLocationKey,
  getSavedScrollForLocation,
  isProgrammaticScrollActive,
  isReloadNavigation,
  restoreScrollWhenStable,
  saveScrollForLocation,
  ScrollRestoreResult,
  scrollToTopForNavigation
} from './utils/navigationState';
import {
  AppRoute,
  getBlogArticlePath,
  getCommunityPath,
  getCommunityPostPath,
  getCommunityProfilePath,
  getProductPath,
  getResourcesPath,
  getSarkariKaamPath,
  navigateToPath,
  parseRouteFromPathname
} from './utils/urlUtils';
import { filterAndRankProducts } from './services/rankingService';
import { updateDocumentSeo } from './services/dealsSeoService';

function createPreloadableLazy<T extends React.ComponentType<any>>(
  loader: () => Promise<{ default: T }>
) {
  let Resolved: T | null = null;
  const LazyComp = React.lazy(async () => {
    const mod = await loader();
    Resolved = mod.default;
    return mod;
  });
  const preload = async () => {
    if (!Resolved) {
      const mod = await loader();
      Resolved = mod.default;
    }
  };
  const Component: React.FC<React.ComponentProps<T>> = (props) =>
    Resolved ? <Resolved {...props} /> : <LazyComp {...props} />;
  return { Component, preload };
}

const blogLayoutShellMod = createPreloadableLazy(() =>
  import('./components/blog/BlogLayoutShell').then(m => ({ default: m.BlogLayoutShell }))
);
const blogHomeViewMod = createPreloadableLazy(() =>
  import('./components/blog/BlogHomeView').then(m => ({ default: m.BlogHomeView }))
);
const sarkariKaamViewMod = createPreloadableLazy(() =>
  import('./components/blog/SarkariKaamView').then(m => ({ default: m.SarkariKaamView }))
);
const blogArticleViewMod = createPreloadableLazy(() =>
  import('./components/blog/BlogArticleView').then(m => ({ default: m.BlogArticleView }))
);
const communityWorkspaceMod = createPreloadableLazy(() =>
  import('./components/community/CommunityWorkspace').then(m => ({ default: m.CommunityWorkspace }))
);

const BlogLayoutShell = blogLayoutShellMod.Component;
const BlogHomeView = blogHomeViewMod.Component;
const SarkariKaamView = sarkariKaamViewMod.Component;
const BlogArticleView = blogArticleViewMod.Component;
const CommunityWorkspace = communityWorkspaceMod.Component;

export async function preloadBlogRoute(pathname: string): Promise<void> {
  const parsed = parseRouteFromPathname(pathname);
  if (parsed.type === 'resources') {
    await Promise.all([blogLayoutShellMod.preload(), blogHomeViewMod.preload()]);
  } else if (parsed.type === 'sarkari-kaam') {
    await Promise.all([blogLayoutShellMod.preload(), sarkariKaamViewMod.preload()]);
  } else if (parsed.type === 'blog') {
    await Promise.all([blogLayoutShellMod.preload(), blogArticleViewMod.preload()]);
  } else if (parsed.type === 'community') {
    await communityWorkspaceMod.preload();
  }
}
import {
  recordMarketplaceClick,
  recordProductView,
  recordSessionVisit,
  SiteActivityStats
} from './services/activityService';
import { AlertCircle } from 'lucide-react';

interface DealsWorkspaceProps {
  onNavigateResources: () => void;
  onNavigateSarkariKaam: () => void;
  onNavigateCommunity: () => void;
  onNavigateBlogArticle: (slug: string) => void;
  initialApiData?: ApiResponse | null;
  initialPathname?: string;
}

const DEFAULT_ACTIVITY_STATS: SiteActivityStats = {
  visitors: 1,
  productViews: 0,
  marketplaceClicks: 0
};

const DealsWorkspace: React.FC<DealsWorkspaceProps> = ({
  onNavigateResources,
  onNavigateSarkariKaam,
  onNavigateCommunity,
  onNavigateBlogArticle,
  initialApiData = null,
  initialPathname
}) => {
  const {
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
    activeInfoPage,
    navigateToInfoPage,
    wishlist,
    toggleWishlist,
    selectedProduct,
    selectedProductIndex,
    setSelectedProduct,
    selectedFooterPage,
    setSelectedFooterPage
  } = useDeals({ initialApiData, initialPathname });

  const searchInputRef = useRef<HTMLInputElement>(null);
  const [activityStats, setActivityStats] = useState<SiteActivityStats>(DEFAULT_ACTIVITY_STATS);
  const [isDirectProductLanding, setIsDirectProductLanding] = useState<boolean>(() =>
    parseRouteFromPathname(initialPathname ?? (typeof window !== 'undefined' ? window.location.pathname : '/')).type === 'product'
  );

  useEffect(() => {
    setActivityStats(recordSessionVisit());
  }, []);

  const isFiltering =
    searchQuery.trim().length > 0 ||
    selectedCategory !== 'All' ||
    selectedMarket !== 'All' ||
    onlyTopPicks ||
    onlyWishlist;

  const showCategoryIntro =
    selectedCategory !== 'All' &&
    isKnownCategory &&
    !searchQuery.trim() &&
    selectedMarket === 'All' &&
    !onlyTopPicks &&
    !onlyWishlist;

  const sortOptions: { id: SortOption; label: string }[] = [
    { id: 'smart', label: 'Relevance' },
    { id: 'discount-high', label: 'Highest Discount' },
    { id: 'price-low', label: 'Price: Low to High' },
    { id: 'price-high', label: 'Price: High to Low' },
    { id: 'rating-high', label: 'Customer Rating' }
  ];

  const selectedProductId = selectedProduct
    ? getStableId(selectedProduct, selectedProductIndex)
    : null;

  const categoryTotalCount = useMemo(() => {
    if (filteredProducts.length > 0 || selectedCategory === 'All') return 0;
    return filterAndRankProducts(allProducts, '', selectedCategory, 'All', 'smart', false).length;
  }, [filteredProducts.length, selectedCategory, allProducts]);

  const marketTotalCount = useMemo(() => {
    if (filteredProducts.length > 0 || selectedMarket === 'All') return 0;
    return marketCounts[selectedMarket] ?? 0;
  }, [filteredProducts.length, selectedMarket, marketCounts]);

  useEffect(() => {
    updateDocumentSeo({
      selectedProduct,
      selectedProductIndex,
      allProducts,
      activeInfoPage,
      selectedCategory,
      selectedMarket,
      searchQuery,
      onlyTopPicks,
      onlyWishlist,
      filteredCount: filteredProducts.length,
      isLoading,
      isKnownCategory,
      isNotFound: isNotFoundRoute,
      fallbackImage: heroItems.find(h => h.IMAGE && h.IMAGE.trim())?.IMAGE
    });
  }, [
    selectedProduct,
    selectedProductIndex,
    allProducts,
    activeInfoPage,
    selectedCategory,
    selectedMarket,
    searchQuery,
    onlyTopPicks,
    onlyWishlist,
    filteredProducts.length,
    isLoading,
    isKnownCategory,
    isNotFoundRoute,
    heroItems
  ]);

  const handleLogoClick = () => {
    const wasDifferentRoute = typeof window !== 'undefined' && window.location.pathname !== '/';
    if (wasDifferentRoute) {
      clearSavedScrollForLocation('/');
    }
    setIsDirectProductLanding(false);
    resetFilters();
    setSelectedFooterPage(null);
    scrollToTopForNavigation(wasDifferentRoute ? 'auto' : 'smooth');
  };

  const handleOpenProduct = useCallback(
    (product: Product) => {
      setSelectedProduct(product);
      setActivityStats(recordProductView());
    },
    [setSelectedProduct]
  );

  const handleAffiliateClick = useCallback(() => {
    setActivityStats(recordMarketplaceClick());
  }, []);

  const handleFocusSearch = () => {
    if (activeInfoPage) {
      resetFilters();
    }
    scrollToTopForNavigation('smooth');
    setTimeout(() => {
      searchInputRef.current?.focus();
    }, 120);
  };

  const getFilteredHeading = () => {
    if (onlyWishlist) return 'Saved Wishlist';
    if (onlyTopPicks) return 'Top Picks Deals';
    if (selectedCategory !== 'All') return `${selectedCategory} Deals`;
    if (searchQuery.trim()) return `Results for "${searchQuery.trim()}"`;
    if (selectedMarket !== 'All') return `${selectedMarket} Deals`;
    return 'Explore All Deals';
  };

  const getBreadcrumbLabel = () => {
    if (onlyWishlist) return 'Saved Wishlist';
    if (onlyTopPicks) return 'Top Picks';
    if (selectedCategory !== 'All') return selectedCategory;
    if (searchQuery.trim()) return 'Search';
    if (selectedMarket !== 'All') return selectedMarket;
    return 'Deals';
  };

  return (
    <div style={{ minHeight: '100vh', display: 'flex', flexDirection: 'column', width: '100%', maxWidth: '100%' }}>
      {/* Unified Sticky Header + Dark Category Navigation */}
      <div style={{ position: 'sticky', top: 0, zIndex: 40, width: '100%', maxWidth: '100%', minWidth: 0, boxShadow: '0 4px 20px rgba(15, 23, 42, 0.16)' }}>
        <Header
          searchQuery={searchQuery}
          onSearchChange={setSearchQuery}
          wishlistCount={wishlist.size}
          onlyWishlist={onlyWishlist}
          onToggleWishlist={() => setOnlyWishlist(!onlyWishlist)}
          isRefreshing={isRefreshing}
          onRefresh={refresh}
          onLogoClick={handleLogoClick}
          searchInputRef={searchInputRef}
        />

        <CategoryNav
          categories={categories}
          headerCategories={headerCategories}
          categoryCounts={categoryCounts}
          selectedCategory={selectedCategory}
          onSelectCategory={(cat) => {
            setIsDirectProductLanding(false);
            setSelectedCategory(cat);
          }}
          onlyTopPicks={onlyTopPicks}
          onToggleTopPicks={() => {
            setIsDirectProductLanding(false);
            setOnlyTopPicks(!onlyTopPicks);
          }}
        />
      </div>

      {/* Error or Offline Banner */}
      {error && (
        <div
          style={{
            backgroundColor: '#FEF3C7',
            color: '#92400E',
            padding: '10px 16px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            flexWrap: 'wrap',
            textAlign: 'center',
            gap: '8px',
            fontSize: '0.85rem',
            borderBottom: '1px solid #FDE68A'
          }}
        >
          <AlertCircle size={16} />
          <span>{error}</span>
          <button
            type="button"
            onClick={refresh}
            style={{ fontWeight: 700, textDecoration: 'underline', color: '#B45309' }}
          >
            Retry
          </button>
        </div>
      )}

      {/* Main Content Area */}
      <main style={{ flexGrow: 1, minWidth: 0, width: '100%' }}>
        {!(activeInfoPage && !isFiltering) && !isNotFoundRoute && !isLoading && (
          <StoreFilterBar
            selectedMarket={selectedMarket}
            onSelectMarket={setSelectedMarket}
            marketCounts={marketCounts}
            liveMarkets={liveMarkets}
          />
        )}

        {activeInfoPage && !isFiltering ? (
          <InfoPageView
            slug={activeInfoPage}
            liveCategories={categories.filter(c => c !== 'All')}
            liveMarkets={liveMarkets}
            onBackHome={handleLogoClick}
            onNavigatePage={navigateToInfoPage}
          />
        ) : isLoading ? (
          <LoadingSkeleton />
        ) : isNotFoundRoute && !isFiltering && !selectedProduct ? (
          <section
            aria-label="Page not found"
            className="deals-section-outer"
            style={{ margin: '32px auto', maxWidth: '720px' }}
          >
            <div
              style={{
                backgroundColor: '#ffffff',
                border: '1px solid var(--color-border)',
                borderRadius: '18px',
                padding: '36px 24px',
                textAlign: 'center',
                boxShadow: '0 8px 24px rgba(15, 23, 42, 0.05)'
              }}
            >
              <div
                style={{
                  display: 'inline-block',
                  backgroundColor: '#FEF3C7',
                  color: '#B45309',
                  fontSize: '0.78rem',
                  fontWeight: 800,
                  padding: '4px 12px',
                  borderRadius: '999px',
                  marginBottom: '12px'
                }}
              >
                404 ERROR
              </div>
              <h1 style={{ fontSize: '1.5rem', fontWeight: 800, color: '#0f172a', marginBottom: '10px' }}>
                Page Not Found
              </h1>
              <p style={{ fontSize: '0.92rem', color: '#475569', lineHeight: 1.65, marginBottom: '22px' }}>
                The deal, category, or page URL you requested could not be found or is no longer active.
              </p>
              <div style={{ display: 'flex', justifyContent: 'center', flexWrap: 'wrap', gap: '10px' }}>
                <a
                  href="/"
                  onClick={(e) => {
                    e.preventDefault();
                    handleLogoClick();
                  }}
                  style={{
                    backgroundColor: '#0f172a',
                    color: '#fbbf24',
                    padding: '10px 18px',
                    borderRadius: '10px',
                    fontWeight: 800,
                    fontSize: '0.86rem',
                    textDecoration: 'none'
                  }}
                >
                  Explore All Deals
                </a>
                <a
                  href={getResourcesPath()}
                  onClick={(e) => {
                    e.preventDefault();
                    onNavigateResources();
                  }}
                  style={{
                    backgroundColor: '#fffbeb',
                    border: '1px solid #fcd34d',
                    color: '#92400e',
                    padding: '10px 18px',
                    borderRadius: '10px',
                    fontWeight: 800,
                    fontSize: '0.86rem',
                    textDecoration: 'none'
                  }}
                >
                  Blog &amp; Useful Websites
                </a>
                <a
                  href={getSarkariKaamPath()}
                  onClick={(e) => {
                    e.preventDefault();
                    onNavigateSarkariKaam();
                  }}
                  style={{
                    backgroundColor: '#f0fdfa',
                    border: '1px solid #5eead4',
                    color: '#0f766e',
                    padding: '10px 18px',
                    borderRadius: '10px',
                    fontWeight: 800,
                    fontSize: '0.86rem',
                    textDecoration: 'none'
                  }}
                >
                  Sarkari Kaam Portal
                </a>
              </div>
            </div>
          </section>
        ) : isDirectProductLanding && selectedProduct && !isFiltering ? (
          <section
            aria-label="Product deal context"
            className="deals-section-outer"
            style={{ margin: '20px auto 32px', maxWidth: '820px' }}
          >
            <div
              style={{
                backgroundColor: '#ffffff',
                border: '1px solid var(--color-border)',
                borderRadius: '16px',
                padding: '24px',
                textAlign: 'center',
                boxShadow: '0 4px 14px rgba(15, 23, 42, 0.04)'
              }}
            >
              <p style={{ fontSize: '0.9rem', color: '#475569', marginBottom: '12px', fontWeight: 600 }}>
                Viewing verified product deal on SAINIWALAA Deals
              </p>
              <a
                href="/"
                onClick={(e) => {
                  e.preventDefault();
                  setIsDirectProductLanding(false);
                  setSelectedProduct(null);
                }}
                style={{
                  display: 'inline-block',
                  backgroundColor: '#0f172a',
                  color: '#fbbf24',
                  padding: '9px 18px',
                  borderRadius: '10px',
                  fontWeight: 800,
                  fontSize: '0.84rem',
                  textDecoration: 'none'
                }}
              >
                Explore All {allProducts.length} Live Deals
              </a>
            </div>
          </section>
        ) : isFiltering ? (
          /* Active Search / Category / Store Filter Results View */
          <div className="deals-section-outer" style={{ margin: '12px auto 28px', minWidth: 0, width: '100%' }}>
            {showCategoryIntro && (
              <CategoryIntroBanner
                category={selectedCategory}
                products={filteredProducts}
                allProducts={allProducts}
                headingAs={selectedProduct ? 'h2' : 'h1'}
                onSelectProduct={handleOpenProduct}
              />
            )}

            {/* Original White Results Header Card */}
            <div
              className="deals-results-header"
              style={{
                backgroundColor: '#ffffff',
                border: '1px solid var(--color-border)',
                borderRadius: '14px',
                marginBottom: '18px',
                boxShadow: '0 2px 8px rgba(15, 23, 42, 0.03)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                flexWrap: 'wrap',
                gap: '14px'
              }}
            >
              <div style={{ minWidth: 0, maxWidth: '100%' }}>
                {/* Breadcrumb */}
                <div style={{ display: 'flex', alignItems: 'center', flexWrap: 'wrap', gap: '6px', fontSize: '0.76rem', color: '#64748b', marginBottom: '4px' }}>
                  <button
                    type="button"
                    onClick={handleLogoClick}
                    style={{
                      color: '#475569',
                      textDecoration: 'underline',
                      fontWeight: 600,
                      fontSize: '0.76rem'
                    }}
                  >
                    Home
                  </button>
                  <span>/</span>
                  <span style={{ color: '#0f172a', fontWeight: 600 }}>{getBreadcrumbLabel()}</span>
                  {selectedMarket !== 'All' && selectedCategory !== 'All' && (
                    <>
                      <span>/</span>
                      <span style={{ color: '#0f172a', fontWeight: 600 }}>{selectedMarket}</span>
                    </>
                  )}
                </div>

                {!showCategoryIntro && !selectedProduct ? (
                  <h1 style={{ fontSize: '1.35rem', fontWeight: 800, color: '#0f172a', lineHeight: 1.25, overflowWrap: 'anywhere' }}>
                    {getFilteredHeading()}
                  </h1>
                ) : (
                  <h2 style={{ fontSize: '1.35rem', fontWeight: 800, color: '#0f172a', lineHeight: 1.25, overflowWrap: 'anywhere' }}>
                    {getFilteredHeading()}
                  </h2>
                )}

                <p style={{ fontSize: '0.82rem', color: 'var(--color-text-muted)', marginTop: '2px', overflowWrap: 'anywhere' }}>
                  Showing <strong>{filteredProducts.length}</strong> verified{' '}
                  {filteredProducts.length === 1 ? 'deal' : 'deals'}
                  {selectedMarket !== 'All' ? ` from ${selectedMarket}` : ''}
                  {searchQuery.trim() && selectedCategory !== 'All' ? ` in ${selectedCategory}` : ''}
                </p>
              </div>

              {/* Sort Dropdown & Clear Filters */}
              <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap', maxWidth: '100%' }}>
                <label
                  htmlFor="filtered-sort-select"
                  style={{ display: 'inline-flex', alignItems: 'center', gap: '8px', fontSize: '0.82rem', color: '#64748b', fontWeight: 600 }}
                >
                  <span>Sort:</span>
                  <select
                    id="filtered-sort-select"
                    value={sortOption}
                    onChange={(e) => setSortOption(e.target.value as SortOption)}
                    style={{
                      padding: '7px 12px',
                      borderRadius: '9px',
                      border: '1px solid var(--color-border)',
                      backgroundColor: '#ffffff',
                      color: '#0f172a',
                      fontSize: '0.82rem',
                      fontWeight: 700,
                      cursor: 'pointer',
                      minWidth: 0,
                      maxWidth: '100%'
                    }}
                  >
                    {sortOptions.map(opt => (
                      <option key={opt.id} value={opt.id}>
                        {opt.label}
                      </option>
                    ))}
                  </select>
                </label>

                <button
                  type="button"
                  onClick={resetFilters}
                  style={{
                    fontSize: '0.82rem',
                    fontWeight: 700,
                    color: '#334155',
                    padding: '7px 14px',
                    borderRadius: '9px',
                    backgroundColor: '#ffffff',
                    border: '1px solid var(--color-border)'
                  }}
                >
                  Clear Filters
                </button>
              </div>
            </div>

            {/* Products Grid or Smart Empty State */}
            {filteredProducts.length === 0 ? (
              <EmptyState
                searchQuery={searchQuery}
                selectedCategory={selectedCategory}
                selectedMarket={selectedMarket}
                categoryTotalCount={categoryTotalCount}
                marketTotalCount={marketTotalCount}
                onClearMarket={() => setSelectedMarket('All')}
                onClearCategory={() => setSelectedCategory('All')}
                onReset={resetFilters}
              />
            ) : (
              <div className="products-grid">
                {filteredProducts.map((product) => {
                  const globalIdx = productIndexMap.get(product) ?? 0;
                  const id = getStableId(product, globalIdx);
                  return (
                    <ProductCard
                      key={id}
                      product={product}
                      index={globalIdx}
                      productPath={getProductPath(product, globalIdx)}
                      onCardClick={handleOpenProduct}
                      isWishlisted={wishlist.has(id)}
                      onToggleWishlist={toggleWishlist}
                      onAffiliateClick={handleAffiliateClick}
                    />
                  );
                })}
              </div>
            )}
          </div>
        ) : (
          /* Standard Curated Marketplace Flow */
          <>
            {/* 1. Hero Banner Slider */}
            <HeroSlider
              heroItems={heroItems}
              onExploreClick={() => {
                const el = document.getElementById('explore-deals');
                el?.scrollIntoView({ behavior: 'smooth' });
              }}
            />

            {/* 2. Trending Deals Shelf */}
            {trendingDeals.length > 0 && (
              <DealSection
                title="⚡ Trending Deals"
                subtitle="Most popular offers on Amazon, Flipkart & Meesho right now"
                products={trendingDeals}
                allProducts={allProducts}
                productIndexMap={productIndexMap}
                onProductClick={handleOpenProduct}
                wishlist={wishlist}
                onToggleWishlist={toggleWishlist}
                onAffiliateClick={handleAffiliateClick}
              />
            )}

            {/* 3. Top Picks Shelf */}
            {topPicks.length > 0 && (
              <DealSection
                title="👑 Top Picks For You"
                subtitle="Handpicked verified high-value deals"
                products={topPicks}
                allProducts={allProducts}
                productIndexMap={productIndexMap}
                onProductClick={handleOpenProduct}
                wishlist={wishlist}
                onToggleWishlist={toggleWishlist}
                onViewAllClick={() => setOnlyTopPicks(true)}
                onAffiliateClick={handleAffiliateClick}
              />
            )}

            {/* 4. Best Discounts Shelf */}
            {bestDiscounts.length > 0 && (
              <DealSection
                title="🔥 Mega Discounts (40%+ Off)"
                subtitle="Unbeatable price drops verified across partners"
                products={bestDiscounts}
                allProducts={allProducts}
                productIndexMap={productIndexMap}
                onProductClick={handleOpenProduct}
                wishlist={wishlist}
                onToggleWishlist={toggleWishlist}
                onAffiliateClick={handleAffiliateClick}
              />
            )}

            {/* 5. Main Product Discovery Grid (6 Columns Desktop) */}
            <div id="explore-deals" className="deals-section-outer" style={{ margin: '26px auto 20px', minWidth: 0, width: '100%' }}>
              <div
                className="deals-results-header"
                style={{
                  backgroundColor: '#ffffff',
                  border: '1px solid var(--color-border)',
                  borderRadius: '14px',
                  marginBottom: '18px',
                  boxShadow: '0 2px 8px rgba(15, 23, 42, 0.03)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  flexWrap: 'wrap',
                  gap: '12px'
                }}
              >
                <div style={{ minWidth: 0, maxWidth: '100%' }}>
                  {!selectedProduct ? (
                    <h1 style={{ fontSize: '1.3rem', fontWeight: 800, color: '#0f172a' }}>
                      Explore All Deals
                    </h1>
                  ) : (
                    <h2 style={{ fontSize: '1.3rem', fontWeight: 800, color: '#0f172a' }}>
                      Explore All Deals
                    </h2>
                  )}
                  <p style={{ fontSize: '0.82rem', color: 'var(--color-text-muted)' }}>
                    Showing <strong>{filteredProducts.length}</strong> verified deals across Amazon, Flipkart, Meesho &amp; AJIO
                  </p>
                </div>

                <label
                  htmlFor="home-sort-select"
                  style={{ display: 'inline-flex', alignItems: 'center', gap: '8px', fontSize: '0.82rem', color: '#64748b', fontWeight: 600, maxWidth: '100%' }}
                >
                  <span>Sort:</span>
                  <select
                    id="home-sort-select"
                    value={sortOption}
                    onChange={(e) => setSortOption(e.target.value as SortOption)}
                    style={{
                      padding: '7px 12px',
                      borderRadius: '9px',
                      border: '1px solid var(--color-border)',
                      backgroundColor: '#ffffff',
                      color: '#0f172a',
                      fontSize: '0.82rem',
                      fontWeight: 700,
                      cursor: 'pointer',
                      minWidth: 0,
                      maxWidth: '100%'
                    }}
                  >
                    {sortOptions.map(opt => (
                      <option key={opt.id} value={opt.id}>
                        {opt.label}
                      </option>
                    ))}
                  </select>
                </label>
              </div>

              <div className="products-grid">
                {filteredProducts.map((product) => {
                  const globalIdx = productIndexMap.get(product) ?? 0;
                  const id = getStableId(product, globalIdx);
                  return (
                    <ProductCard
                      key={id}
                      product={product}
                      index={globalIdx}
                      productPath={getProductPath(product, globalIdx)}
                      onCardClick={handleOpenProduct}
                      isWishlisted={wishlist.has(id)}
                      onToggleWishlist={toggleWishlist}
                      onAffiliateClick={handleAffiliateClick}
                    />
                  );
                })}
              </div>
            </div>
          </>
        )}
      </main>

      {/* Product Detail Modal */}
      <ProductDetailModal
        product={selectedProduct}
        productIndex={selectedProductIndex}
        allProducts={allProducts}
        onClose={() => {
          setIsDirectProductLanding(false);
          setSelectedProduct(null);
        }}
        isWishlisted={selectedProductId ? wishlist.has(selectedProductId) : false}
        onToggleWishlist={() => {
          if (selectedProductId) toggleWishlist(selectedProductId);
        }}
        onAffiliateClick={handleAffiliateClick}
        onSelectCategory={(cat) => {
          setIsDirectProductLanding(false);
          setSelectedCategory(cat);
        }}
        onSelectProduct={handleOpenProduct}
      />

      {/* Legal & About Footer Page Modal */}
      <FooterModal
        page={selectedFooterPage}
        onClose={() => setSelectedFooterPage(null)}
      />

      {/* Original Dark Footer */}
      <Footer
        footerPages={footerPages}
        onSelectPage={setSelectedFooterPage}
        onNavigateInfoPage={navigateToInfoPage}
        onNavigateResources={onNavigateResources}
        onNavigateSarkariKaam={onNavigateSarkariKaam}
        onNavigateCommunity={onNavigateCommunity}
        onSelectMarket={setSelectedMarket}
        activityStats={activityStats}
      />

      {/* Mobile Bottom Navigation */}
      <MobileBottomNav
        isHomeActive={!isFiltering && !activeInfoPage && !isNotFoundRoute}
        onlyTopPicks={onlyTopPicks}
        onlyWishlist={onlyWishlist}
        wishlistCount={wishlist.size}
        isRefreshing={isRefreshing}
        onHomeClick={handleLogoClick}
        onToggleTopPicks={() => setOnlyTopPicks(!onlyTopPicks)}
        onFocusSearch={handleFocusSearch}
        onToggleWishlist={() => setOnlyWishlist(!onlyWishlist)}
        onRefresh={refresh}
      />

      {/* Lazy-Loaded SAINIWALAA AI Assistant (Phase 1A) */}
      <AssistantLauncher
        context={{
          products: allProducts,
          productIndexMap,
          selectedProduct,
          selectedProductIndex,
          isDealsRoute: true,
          onOpenProduct: (product) => handleOpenProduct(product),
          onApplyDealsFilter: (action: AssistantDealFilterAction) => {
            setIsDirectProductLanding(false);
            setOnlyTopPicks(false);
            setOnlyWishlist(false);
            if (action.market !== undefined) setSelectedMarket(action.market);
            if (action.category !== undefined) setSelectedCategory(action.category);
            if (action.searchQuery !== undefined) setSearchQuery(action.searchQuery);
            if (action.sortOption !== undefined) setSortOption(action.sortOption);
            scrollToTopForNavigation('auto');
          },
          onOpenArticle: onNavigateBlogArticle,
          onOpenSarkariKaam: onNavigateSarkariKaam,
          onOpenResources: onNavigateResources,
          onOpenCommunity: onNavigateCommunity
        }}
      />
    </div>
  );
};

export interface AppProps {
  initialPathname?: string;
  initialApiData?: ApiResponse | null;
}

export const App: React.FC<AppProps> = ({
  initialPathname,
  initialApiData = null
}) => {
  const resolvedInitialPath =
    initialPathname ?? (typeof window !== 'undefined' ? window.location.pathname : '/');
  const [route, setRoute] = useState<AppRoute>(() => parseRouteFromPathname(resolvedInitialPath));

  // Track internal SPA navigation depth & popstate so browser Back never auto-redirects back forward
  const inAppHistoryRef = useRef<number>(0);
  const wasPopStateRef = useRef<boolean>(false);

  const cancelScrollRestoreRef = useRef<(() => void) | null>(null);
  const clearScrollTimerRef = useRef<(() => void) | null>(null);
  const isRestoringScrollRef = useRef<boolean>(false);
  const pendingRestoreRef = useRef<{ key: string; targetY: number; retried: boolean } | null>(null);
  const runRestoreRef = useRef<((key: string, targetY: number, isRetry?: boolean) => void) | null>(null);

  useEffect(() => {
    configureManualScrollRestoration();

    let scrollTimer: ReturnType<typeof setTimeout> | null = null;
    const clearScrollTimer = () => {
      if (scrollTimer) {
        clearTimeout(scrollTimer);
        scrollTimer = null;
      }
    };
    clearScrollTimerRef.current = clearScrollTimer;

    const runRestore = (key: string, targetY: number, isRetry = false) => {
      clearScrollTimer();
      clearProgrammaticScrollGuard();
      cancelScrollRestoreRef.current?.();
      isRestoringScrollRef.current = true;
      pendingRestoreRef.current = { key, targetY, retried: isRetry };
      const stop = restoreScrollWhenStable(
        targetY,
        () => getLocationKey() !== key,
        (result: ScrollRestoreResult) => {
          isRestoringScrollRef.current = false;
          if (result === 'done' || result === 'cancelled' || isRetry) {
            if (pendingRestoreRef.current?.key === key) {
              pendingRestoreRef.current = null;
            }
          }
        }
      );
      cancelScrollRestoreRef.current = stop;
    };
    runRestoreRef.current = runRestore;

    // Restore scroll position on full page reload if saved for this exact URL
    const initialKey = getLocationKey();
    if (isReloadNavigation()) {
      const savedY = getSavedScrollForLocation(initialKey);
      if (savedY !== null && savedY > 0) {
        runRestore(initialKey, savedY);
      }
    }

    const handleScroll = () => {
      if (isRestoringScrollRef.current || isProgrammaticScrollActive()) {
        clearScrollTimer();
        return;
      }
      pendingRestoreRef.current = null;
      clearScrollTimer();
      const liveKey = getLocationKey();
      scrollTimer = setTimeout(() => {
        scrollTimer = null;
        if (
          !isRestoringScrollRef.current &&
          !isProgrammaticScrollActive() &&
          getLocationKey() === liveKey
        ) {
          saveScrollForLocation(liveKey);
        }
      }, 160);
    };

    const persistCurrentScroll = () => {
      clearScrollTimer();
      if (!isRestoringScrollRef.current && !isProgrammaticScrollActive()) {
        saveScrollForLocation(getLocationKey());
      }
    };

    const handlePopState = () => {
      clearScrollTimer();
      clearProgrammaticScrollGuard();
      cancelScrollRestoreRef.current?.();
      cancelScrollRestoreRef.current = null;
      pendingRestoreRef.current = null;
      isRestoringScrollRef.current = false;

      inAppHistoryRef.current = Math.max(0, inAppHistoryRef.current - 1);
      wasPopStateRef.current = true;

      const nextKey = getLocationKey();
      setRoute(parseRouteFromPathname(window.location.pathname));

      const savedY = getSavedScrollForLocation(nextKey);
      if (savedY !== null && savedY > 0) {
        runRestore(nextKey, savedY);
      } else {
        scrollToTopForNavigation('auto');
      }
    };

    window.addEventListener('scroll', handleScroll, { passive: true });
    window.addEventListener('popstate', handlePopState);
    window.addEventListener('pagehide', persistCurrentScroll);
    window.addEventListener('beforeunload', persistCurrentScroll);
    return () => {
      clearScrollTimer();
      clearScrollTimerRef.current = null;
      clearProgrammaticScrollGuard();
      cancelScrollRestoreRef.current?.();
      cancelScrollRestoreRef.current = null;
      pendingRestoreRef.current = null;
      runRestoreRef.current = null;
      isRestoringScrollRef.current = false;
      window.removeEventListener('scroll', handleScroll);
      window.removeEventListener('popstate', handlePopState);
      window.removeEventListener('pagehide', persistCurrentScroll);
      window.removeEventListener('beforeunload', persistCurrentScroll);
    };
  }, []);

  const handleScrollContentReady = useCallback(() => {
    const pending = pendingRestoreRef.current;
    if (!pending || pending.retried || isRestoringScrollRef.current) return;
    if (typeof window === 'undefined' || pending.key !== getLocationKey()) {
      pendingRestoreRef.current = null;
      return;
    }
    runRestoreRef.current?.(pending.key, pending.targetY, true);
  }, []);

  useEffect(() => {
    let cancelled = false;
    if (route.type !== 'resources' && route.type !== 'sarkari-kaam' && route.type !== 'blog') {
      return;
    }

    (async () => {
      const seoMod = await import('./services/seoService');
      if (cancelled) return;
      if (route.type === 'resources') {
        seoMod.updateBlogIndexSeo();
      } else if (route.type === 'sarkari-kaam') {
        seoMod.updateSarkariKaamHubSeo();
      } else if (route.type === 'blog') {
        const blogMod = await import('./data/blogData');
        if (cancelled) return;
        seoMod.updateBlogArticleSeo(blogMod.getBlogArticleBySlug(route.slug));
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [route]);

  const cancelPendingRestoreAndSave = () => {
    clearScrollTimerRef.current?.();
    const shouldSaveCurrent = !isRestoringScrollRef.current && !isProgrammaticScrollActive();
    clearProgrammaticScrollGuard();
    cancelScrollRestoreRef.current?.();
    cancelScrollRestoreRef.current = null;
    pendingRestoreRef.current = null;
    isRestoringScrollRef.current = false;
    if (shouldSaveCurrent && typeof window !== 'undefined') {
      saveScrollForLocation(getLocationKey());
    }
  };

  const navigateToResources = () => {
    cancelPendingRestoreAndSave();
    inAppHistoryRef.current += 1;
    const nextPath = getResourcesPath();
    clearSavedScrollForLocation(nextPath);
    navigateToPath(nextPath, false, undefined, true);
    setRoute({ type: 'resources' });
    scrollToTopForNavigation('auto');
  };

  const navigateToSarkariKaam = () => {
    cancelPendingRestoreAndSave();
    inAppHistoryRef.current += 1;
    const nextPath = getSarkariKaamPath();
    clearSavedScrollForLocation(nextPath);
    navigateToPath(nextPath, false, undefined, true);
    setRoute({ type: 'sarkari-kaam' });
    scrollToTopForNavigation('auto');
  };

  const navigateToBlogArticle = (slug: string) => {
    cancelPendingRestoreAndSave();
    inAppHistoryRef.current += 1;
    const nextPath = getBlogArticlePath(slug);
    clearSavedScrollForLocation(nextPath);
    navigateToPath(nextPath, false, undefined, true);
    setRoute({ type: 'blog', slug });
    scrollToTopForNavigation('auto');
  };

  const navigateToDealsHome = () => {
    cancelPendingRestoreAndSave();
    inAppHistoryRef.current += 1;
    clearSavedScrollForLocation('/');
    navigateToPath('/', false, undefined, true);
    setRoute({ type: 'home' });
    scrollToTopForNavigation('auto');
  };

  const navigateToCommunityHub = () => {
    cancelPendingRestoreAndSave();
    wasPopStateRef.current = false;
    inAppHistoryRef.current += 1;
    const nextPath = getCommunityPath();
    clearSavedScrollForLocation(nextPath);
    navigateToPath(nextPath, false, undefined, true);
    setRoute({ type: 'community', subRoute: { kind: 'hub' } });
    scrollToTopForNavigation('auto');
  };

  const navigateToCommunityProfile = (username: string) => {
    cancelPendingRestoreAndSave();
    wasPopStateRef.current = false;
    const clean = username.trim().replace(/^@+/, '').toLowerCase();
    inAppHistoryRef.current += 1;
    const nextPath = getCommunityProfilePath(clean);
    clearSavedScrollForLocation(nextPath);
    navigateToPath(nextPath, false, undefined, true);
    setRoute({ type: 'community', subRoute: { kind: 'profile', username: clean } });
    scrollToTopForNavigation('auto');
  };

  const navigateToCommunityPost = (postId: string) => {
    cancelPendingRestoreAndSave();
    wasPopStateRef.current = false;
    inAppHistoryRef.current += 1;
    const nextPath = getCommunityPostPath(postId);
    clearSavedScrollForLocation(nextPath);
    navigateToPath(nextPath, false, undefined, true);
    setRoute({ type: 'community', subRoute: { kind: 'post', postId } });
    scrollToTopForNavigation('auto');
  };

  const handleRestoreCommunitySubPath = (path: string) => {
    const parsed = parseRouteFromPathname(path);
    if (parsed.type === 'community' && parsed.subRoute.kind !== 'hub') {
      navigateToPath(path, true);
      setRoute(parsed);
    }
  };

  const handleBlogBack = () => {
    cancelPendingRestoreAndSave();
    const hasSameOriginReferrer =
      typeof document !== 'undefined' &&
      Boolean(document.referrer) &&
      document.referrer.startsWith(window.location.origin);

    if (inAppHistoryRef.current > 0 || (hasSameOriginReferrer && window.history.length > 1)) {
      window.history.back();
      return;
    }

    clearSavedScrollForLocation('/');
    navigateToPath('/', false, undefined, true);
    setRoute({ type: 'home' });
    scrollToTopForNavigation('auto');
  };

  const renderRouteFallback = (variant: BrandLoaderVariant) => (
    <BrandLoader variant={variant} fullHeight showSkeletonBars />
  );

  const buildSharedAssistantContext = (): AssistantContextData => {
    const products =
      (initialApiData?.products && initialApiData.products.length > 0
        ? initialApiData.products
        : typeof window !== 'undefined'
          ? getCachedApiResponse(true)?.products || []
          : []) as Product[];
    const indexMap = new Map<Product, number>();
    products.forEach((p, idx) => indexMap.set(p, idx));
    return {
      products,
      productIndexMap: indexMap,
      selectedProduct: null,
      selectedProductIndex: -1,
      isDealsRoute: false,
      onOpenProduct: (product, index) => {
        cancelPendingRestoreAndSave();
        inAppHistoryRef.current += 1;
        const nextPath = getProductPath(product, index);
        clearSavedScrollForLocation(nextPath);
        navigateToPath(nextPath, false, undefined, true);
        setRoute({ type: 'product', param: nextPath.replace(/^\/product\//, '') });
        scrollToTopForNavigation('auto');
      },
      onOpenArticle: navigateToBlogArticle,
      onOpenSarkariKaam: navigateToSarkariKaam,
      onOpenResources: navigateToResources,
      onOpenCommunity: navigateToCommunityHub
    };
  };

  if (route.type === 'resources') {
    return (
      <>
        <Suspense fallback={renderRouteFallback('blog')}>
          <BlogLayoutShell
            onBack={handleBlogBack}
            onGoHomeDeals={navigateToDealsHome}
            onOpenResources={navigateToResources}
            onOpenSarkariKaam={navigateToSarkariKaam}
          >
            <BlogHomeView
              onOpenArticle={navigateToBlogArticle}
              onOpenSarkariKaam={navigateToSarkariKaam}
              onGoHomeDeals={navigateToDealsHome}
            />
          </BlogLayoutShell>
        </Suspense>
        <AssistantLauncher context={buildSharedAssistantContext()} />
      </>
    );
  }

  if (route.type === 'sarkari-kaam') {
    return (
      <>
        <Suspense fallback={renderRouteFallback('sarkari')}>
          <BlogLayoutShell
            onBack={handleBlogBack}
            onGoHomeDeals={navigateToDealsHome}
            onOpenResources={navigateToResources}
            onOpenSarkariKaam={navigateToSarkariKaam}
          >
            <SarkariKaamView
              onOpenArticle={navigateToBlogArticle}
              onOpenResourcesIndex={navigateToResources}
              onGoHomeDeals={navigateToDealsHome}
            />
          </BlogLayoutShell>
        </Suspense>
        <AssistantLauncher context={buildSharedAssistantContext()} />
      </>
    );
  }

  if (route.type === 'blog') {
    return (
      <>
        <Suspense fallback={renderRouteFallback('blog')}>
          <BlogLayoutShell
            onBack={handleBlogBack}
            onGoHomeDeals={navigateToDealsHome}
            onOpenResources={navigateToResources}
            onOpenSarkariKaam={navigateToSarkariKaam}
          >
            <BlogArticleView
              slug={route.slug}
              onBack={handleBlogBack}
              onOpenArticle={navigateToBlogArticle}
              onOpenResourcesIndex={navigateToResources}
              onOpenSarkariKaam={navigateToSarkariKaam}
              onGoHomeDeals={navigateToDealsHome}
            />
          </BlogLayoutShell>
        </Suspense>
        <AssistantLauncher context={buildSharedAssistantContext()} />
      </>
    );
  }

  if (route.type === 'community') {
    return (
      <>
        <Suspense fallback={renderRouteFallback('community')}>
          <CommunityWorkspace
            subRoute={route.subRoute}
            allowSubPathRestore={!wasPopStateRef.current && inAppHistoryRef.current > 0}
            onRestoreSubPath={handleRestoreCommunitySubPath}
            onScrollContentReady={handleScrollContentReady}
            onGoHomeDeals={navigateToDealsHome}
            onOpenResources={navigateToResources}
            onOpenSarkariKaam={navigateToSarkariKaam}
            onNavigateCommunityHub={navigateToCommunityHub}
            onNavigateProfile={navigateToCommunityProfile}
            onNavigatePost={navigateToCommunityPost}
          />
        </Suspense>
        <AssistantLauncher context={buildSharedAssistantContext()} />
      </>
    );
  }

  return (
    <DealsWorkspace
      onNavigateResources={navigateToResources}
      onNavigateSarkariKaam={navigateToSarkariKaam}
      onNavigateCommunity={navigateToCommunityHub}
      onNavigateBlogArticle={navigateToBlogArticle}
      initialApiData={initialApiData}
      initialPathname={initialPathname}
    />
  );
};
