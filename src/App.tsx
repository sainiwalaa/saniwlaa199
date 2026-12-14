import React, { Suspense, useEffect, useMemo, useRef, useState } from 'react';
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
import { ApiResponse, Product, SortOption } from './types/deals';
import { getStableId } from './utils/productUtils';
import {
  AppRoute,
  getBlogArticlePath,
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

const BlogLayoutShell = blogLayoutShellMod.Component;
const BlogHomeView = blogHomeViewMod.Component;
const SarkariKaamView = sarkariKaamViewMod.Component;
const BlogArticleView = blogArticleViewMod.Component;

export async function preloadBlogRoute(pathname: string): Promise<void> {
  const parsed = parseRouteFromPathname(pathname);
  if (parsed.type === 'resources') {
    await Promise.all([blogLayoutShellMod.preload(), blogHomeViewMod.preload()]);
  } else if (parsed.type === 'sarkari-kaam') {
    await Promise.all([blogLayoutShellMod.preload(), sarkariKaamViewMod.preload()]);
  } else if (parsed.type === 'blog') {
    await Promise.all([blogLayoutShellMod.preload(), blogArticleViewMod.preload()]);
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
  initialApiData = null,
  initialPathname
}) => {
  const {
    isLoading,
    isRefreshing,
    error,
    refresh,
    allProducts,
    filteredProducts,
    trendingDeals,
    topPicks,
    bestDiscounts,
    heroItems,
    headerCategories,
    footerPages,
    categories,
    liveMarkets,
    marketCounts,
    isKnownCategory,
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
    heroItems
  ]);

  const handleLogoClick = () => {
    resetFilters();
    setSelectedFooterPage(null);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleOpenProduct = (product: Product) => {
    setSelectedProduct(product);
    setActivityStats(recordProductView());
  };

  const handleAffiliateClick = () => {
    setActivityStats(recordMarketplaceClick());
  };

  const handleFocusSearch = () => {
    if (activeInfoPage) {
      resetFilters();
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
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
    <div style={{ minHeight: '100vh', display: 'flex', flexDirection: 'column' }}>
      {/* Unified Sticky Header + Dark Category Navigation */}
      <div style={{ position: 'sticky', top: 0, zIndex: 40, boxShadow: '0 4px 20px rgba(15, 23, 42, 0.16)' }}>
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
          selectedCategory={selectedCategory}
          onSelectCategory={setSelectedCategory}
          onlyTopPicks={onlyTopPicks}
          onToggleTopPicks={() => setOnlyTopPicks(!onlyTopPicks)}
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
      <main style={{ flexGrow: 1 }}>
        {!(activeInfoPage && !isFiltering) && !isLoading && (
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
        ) : isFiltering ? (
          /* Active Search / Category / Store Filter Results View */
          <div style={{ maxWidth: '1440px', margin: '12px auto 28px', padding: '0 16px' }}>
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
              style={{
                backgroundColor: '#ffffff',
                border: '1px solid var(--color-border)',
                borderRadius: '14px',
                padding: '16px 20px',
                marginBottom: '18px',
                boxShadow: '0 2px 8px rgba(15, 23, 42, 0.03)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                flexWrap: 'wrap',
                gap: '14px'
              }}
            >
              <div>
                {/* Breadcrumb */}
                <div style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '0.76rem', color: '#64748b', marginBottom: '4px' }}>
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
                  <h1 style={{ fontSize: '1.35rem', fontWeight: 800, color: '#0f172a', lineHeight: 1.25 }}>
                    {getFilteredHeading()}
                  </h1>
                ) : (
                  <h2 style={{ fontSize: '1.35rem', fontWeight: 800, color: '#0f172a', lineHeight: 1.25 }}>
                    {getFilteredHeading()}
                  </h2>
                )}

                <p style={{ fontSize: '0.82rem', color: 'var(--color-text-muted)', marginTop: '2px' }}>
                  Showing <strong>{filteredProducts.length}</strong> verified{' '}
                  {filteredProducts.length === 1 ? 'deal' : 'deals'}
                  {selectedMarket !== 'All' ? ` from ${selectedMarket}` : ''}
                  {searchQuery.trim() && selectedCategory !== 'All' ? ` in ${selectedCategory}` : ''}
                </p>
              </div>

              {/* Sort Dropdown & Clear Filters */}
              <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap' }}>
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
                      outline: 'none',
                      cursor: 'pointer'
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
                {filteredProducts.map((product, idx) => {
                  const globalIdx = Math.max(0, allProducts.indexOf(product));
                  const id = getStableId(product, globalIdx);
                  return (
                    <ProductCard
                      key={id}
                      product={product}
                      index={globalIdx}
                      productPath={getProductPath(product, globalIdx)}
                      onCardClick={() => handleOpenProduct(product)}
                      isWishlisted={wishlist.has(id)}
                      onToggleWishlist={() => toggleWishlist(id)}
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
                onProductClick={handleOpenProduct}
                wishlist={wishlist}
                onToggleWishlist={toggleWishlist}
                onAffiliateClick={handleAffiliateClick}
              />
            )}

            {/* 5. Main Product Discovery Grid (6 Columns Desktop) */}
            <div id="explore-deals" style={{ maxWidth: '1440px', margin: '26px auto 20px', padding: '0 16px' }}>
              <div
                style={{
                  backgroundColor: '#ffffff',
                  border: '1px solid var(--color-border)',
                  borderRadius: '14px',
                  padding: '16px 20px',
                  marginBottom: '18px',
                  boxShadow: '0 2px 8px rgba(15, 23, 42, 0.03)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  flexWrap: 'wrap',
                  gap: '12px'
                }}
              >
                <div>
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
                  style={{ display: 'inline-flex', alignItems: 'center', gap: '8px', fontSize: '0.82rem', color: '#64748b', fontWeight: 600 }}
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
                      outline: 'none',
                      cursor: 'pointer'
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
                {filteredProducts.map((product, idx) => {
                  const globalIdx = Math.max(0, allProducts.indexOf(product));
                  const id = getStableId(product, globalIdx);
                  return (
                    <ProductCard
                      key={id}
                      product={product}
                      index={globalIdx}
                      productPath={getProductPath(product, globalIdx)}
                      onCardClick={() => handleOpenProduct(product)}
                      isWishlisted={wishlist.has(id)}
                      onToggleWishlist={() => toggleWishlist(id)}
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
        onClose={() => setSelectedProduct(null)}
        isWishlisted={selectedProductId ? wishlist.has(selectedProductId) : false}
        onToggleWishlist={() => {
          if (selectedProductId) toggleWishlist(selectedProductId);
        }}
        onAffiliateClick={handleAffiliateClick}
        onSelectCategory={setSelectedCategory}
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
        onSelectMarket={setSelectedMarket}
        activityStats={activityStats}
      />

      {/* Mobile Bottom Navigation */}
      <MobileBottomNav
        isHomeActive={!isFiltering && !activeInfoPage}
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

  // Track internal SPA navigation depth so Blog Back button uses browser history when prior page exists
  const inAppHistoryRef = useRef<number>(0);

  useEffect(() => {
    const handlePopState = () => {
      inAppHistoryRef.current = Math.max(0, inAppHistoryRef.current - 1);
      setRoute(parseRouteFromPathname(window.location.pathname));
      window.scrollTo({ top: 0, behavior: 'smooth' });
    };

    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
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

  const navigateToResources = () => {
    inAppHistoryRef.current += 1;
    navigateToPath(getResourcesPath());
    setRoute({ type: 'resources' });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const navigateToSarkariKaam = () => {
    inAppHistoryRef.current += 1;
    navigateToPath(getSarkariKaamPath());
    setRoute({ type: 'sarkari-kaam' });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const navigateToBlogArticle = (slug: string) => {
    inAppHistoryRef.current += 1;
    navigateToPath(getBlogArticlePath(slug));
    setRoute({ type: 'blog', slug });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const navigateToDealsHome = () => {
    inAppHistoryRef.current += 1;
    navigateToPath('/');
    setRoute({ type: 'home' });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleBlogBack = () => {
    const hasSameOriginReferrer =
      typeof document !== 'undefined' &&
      Boolean(document.referrer) &&
      document.referrer.startsWith(window.location.origin);

    if (inAppHistoryRef.current > 0 || (hasSameOriginReferrer && window.history.length > 1)) {
      window.history.back();
      return;
    }

    navigateToPath('/');
    setRoute({ type: 'home' });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const blogFallback = (
    <div style={{ minHeight: '60vh', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#475569', fontWeight: 700 }}>
      लोड हो रहा है...
    </div>
  );

  if (route.type === 'resources') {
    return (
      <Suspense fallback={blogFallback}>
        <BlogLayoutShell
          onBack={handleBlogBack}
          onOpenResources={navigateToResources}
          onOpenSarkariKaam={navigateToSarkariKaam}
        >
          <BlogHomeView
            onOpenArticle={navigateToBlogArticle}
            onOpenSarkariKaam={navigateToSarkariKaam}
          />
        </BlogLayoutShell>
      </Suspense>
    );
  }

  if (route.type === 'sarkari-kaam') {
    return (
      <Suspense fallback={blogFallback}>
        <BlogLayoutShell
          onBack={handleBlogBack}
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
    );
  }

  if (route.type === 'blog') {
    return (
      <Suspense fallback={blogFallback}>
        <BlogLayoutShell
          onBack={handleBlogBack}
          onOpenResources={navigateToResources}
          onOpenSarkariKaam={navigateToSarkariKaam}
        >
          <BlogArticleView
            slug={route.slug}
            onBack={handleBlogBack}
            onOpenArticle={navigateToBlogArticle}
            onOpenResourcesIndex={navigateToResources}
            onOpenSarkariKaam={navigateToSarkariKaam}
          />
        </BlogLayoutShell>
      </Suspense>
    );
  }

  return (
    <DealsWorkspace
      onNavigateResources={navigateToResources}
      initialApiData={initialApiData}
      initialPathname={resolvedInitialPath}
    />
  );
};
