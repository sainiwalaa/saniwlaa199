import { Product } from '../types/deals';
import { INFO_PAGES_META } from '../data/sitePages';
import {
  buildProductSeoMetadata,
  getCategorySeoMetadata,
  HOME_BASE_KEYWORDS,
  HOME_SEO_DEFAULT
} from '../data/dealsSeoMap';
import { hasValidLink } from '../utils/productUtils';
import {
  getCategoryPath,
  getInfoPagePath,
  InfoPageSlug,
  isValidHomePathname,
  parseRouteFromPathname,
  SITE_ORIGIN
} from '../utils/urlUtils';

import { filterAndRankProducts } from './rankingService';
import { getProductPath } from '../utils/urlUtils';

export interface SeoUpdateInput {
  selectedProduct: Product | null;
  selectedProductIndex: number;
  allProducts?: Product[];
  activeInfoPage: InfoPageSlug | null;
  selectedCategory: string;
  selectedMarket: string;
  searchQuery: string;
  onlyTopPicks: boolean;
  onlyWishlist: boolean;
  filteredCount: number;
  isLoading: boolean;
  isKnownCategory: boolean;
  isNotFound?: boolean;
  fallbackImage?: string;
}

export function upsertMeta(attrName: 'name' | 'property', attrValue: string, content: string | null) {
  const selector = `meta[${attrName}="${attrValue}"]`;
  let el = document.head.querySelector<HTMLMetaElement>(selector);
  if (!content) {
    if (el) el.remove();
    return;
  }
  if (!el) {
    el = document.createElement('meta');
    el.setAttribute(attrName, attrValue);
    document.head.appendChild(el);
  }
  el.setAttribute('content', content);
}

export function upsertCanonical(url: string | null) {
  let link = document.head.querySelector<HTMLLinkElement>('link[rel="canonical"]');
  if (!url) {
    if (link) link.remove();
    return;
  }
  if (!link) {
    link = document.createElement('link');
    link.setAttribute('rel', 'canonical');
    document.head.appendChild(link);
  }
  link.setAttribute('href', url);
}

export function upsertJsonLd(data: Record<string, unknown>) {
  const scriptId = 'sainiwalaa-ld-json';
  let script = document.getElementById(scriptId) as HTMLScriptElement | null;
  if (!script) {
    script = document.createElement('script');
    script.id = scriptId;
    script.type = 'application/ld+json';
    document.head.appendChild(script);
  }
  script.textContent = JSON.stringify(data);
}

export function buildOrganizationJsonLd(): Record<string, unknown> {
  return {
    '@type': 'Organization',
    name: 'SAINIWALAA Deals',
    url: `${SITE_ORIGIN}/`,
    logo: {
      '@type': 'ImageObject',
      url: `${SITE_ORIGIN}/logo-512.png`
    },
    sameAs: [
      'https://www.instagram.com/sainiwalaa.in/',
      'https://www.youtube.com/@SAINIWALAA'
    ],
    contactPoint: {
      '@type': 'ContactPoint',
      contactType: 'customer support',
      url: `${SITE_ORIGIN}/contact-us`
    }
  };
}

export function buildWebSiteJsonLd(): Record<string, unknown> {
  return {
    '@type': 'WebSite',
    name: 'SAINIWALAA Deals',
    url: `${SITE_ORIGIN}/`,
    potentialAction: {
      '@type': 'SearchAction',
      target: `${SITE_ORIGIN}/?q={search_term_string}`,
      'query-input': 'required name=search_term_string'
    }
  };
}

export function updateDocumentSeo({
  selectedProduct,
  selectedProductIndex,
  allProducts,
  activeInfoPage,
  selectedCategory,
  selectedMarket,
  searchQuery,
  onlyTopPicks,
  onlyWishlist,
  filteredCount,
  isLoading,
  isKnownCategory,
  isNotFound = false,
  fallbackImage
}: SeoUpdateInput): void {
  document.documentElement.lang = 'en';

  const hasSearch = searchQuery.trim().length > 0;
  const hasUrlQueryParams =
    typeof window !== 'undefined' && window.location.search.trim().length > 1;
  const hasLowValueFilter =
    hasSearch || onlyWishlist || onlyTopPicks || selectedMarket !== 'All' || hasUrlQueryParams;
  const defaultSiteOgImage = `${SITE_ORIGIN}/og-deals-banner.png`;
  const validFallbackImage = hasValidLink(fallbackImage) ? fallbackImage!.trim() : defaultSiteOgImage;

  let title = HOME_SEO_DEFAULT.title;
  let description = HOME_SEO_DEFAULT.description;
  let keywords: string | null = HOME_BASE_KEYWORDS.join(', ');
  let canonicalUrl: string | null = `${SITE_ORIGIN}/`;
  let ogType = 'website';
  let ogImage: string | null = defaultSiteOgImage;
  let robots = 'index, follow';
  let productPriceAmount: number | null = null;

  const graph: Record<string, unknown>[] = [
    buildOrganizationJsonLd(),
    buildWebSiteJsonLd()
  ];

  const currentPathname =
    typeof window !== 'undefined' ? window.location.pathname.replace(/\/+$/, '') || '/' : '/';
  const parsedWindowRoute =
    typeof window !== 'undefined' ? parseRouteFromPathname(currentPathname) : null;

  if (selectedProduct && (selectedProduct.NAME || '').trim()) {
    const prodSeo = buildProductSeoMetadata(selectedProduct, selectedProductIndex, allProducts);
    const prodName = (selectedProduct.NAME || '').trim();

    title = prodSeo.title;
    description = prodSeo.description;
    keywords = prodSeo.keywords.join(', ');
    canonicalUrl = `${SITE_ORIGIN}${prodSeo.canonicalPath}`;
    ogType = 'product';
    ogImage = hasValidLink(selectedProduct.IMAGE) ? selectedProduct.IMAGE!.trim() : validFallbackImage;
    robots = hasUrlQueryParams ? 'noindex, follow' : 'index, follow';
    productPriceAmount = prodSeo.priceAmount;

    if (prodSeo.priceAmount !== null) {
      const offerObj: Record<string, unknown> = {
        '@type': 'Offer',
        priceCurrency: 'INR',
        price: prodSeo.priceAmount,
        availability: hasValidLink(selectedProduct.LINK)
          ? 'https://schema.org/InStock'
          : 'https://schema.org/OutOfStock',
        url: hasValidLink(selectedProduct.LINK) ? selectedProduct.LINK!.trim() : canonicalUrl
      };
      if (prodSeo.market && prodSeo.market !== 'Online') {
        offerObj.seller = {
          '@type': 'Organization',
          name: prodSeo.market
        };
      }

      const productSchema: Record<string, unknown> = {
        '@type': 'Product',
        name: prodName,
        url: canonicalUrl,
        description: prodSeo.cleanDescription || prodSeo.description,
        offers: offerObj
      };

      if (hasValidLink(selectedProduct.IMAGE)) {
        productSchema.image = [selectedProduct.IMAGE!.trim()];
      }
      if (prodSeo.categories.length > 0) {
        productSchema.category = prodSeo.categories.join(' > ');
      }

      graph.push(productSchema);
    } else {
      const itemPageSchema: Record<string, unknown> = {
        '@type': 'ItemPage',
        name: prodName,
        url: canonicalUrl,
        description: prodSeo.cleanDescription || prodSeo.description
      };
      if (hasValidLink(selectedProduct.IMAGE)) {
        itemPageSchema.primaryImageOfPage = {
          '@type': 'ImageObject',
          url: selectedProduct.IMAGE!.trim()
        };
      }
      graph.push(itemPageSchema);
    }

    const breadcrumbItems: Record<string, unknown>[] = [
      {
        '@type': 'ListItem',
        position: 1,
        name: 'Home',
        item: `${SITE_ORIGIN}/`
      }
    ];
    if (prodSeo.categories.length > 0) {
      const primaryCat = prodSeo.categories[0];
      breadcrumbItems.push({
        '@type': 'ListItem',
        position: 2,
        name: primaryCat,
        item: `${SITE_ORIGIN}${getCategoryPath(primaryCat)}`
      });
      breadcrumbItems.push({
        '@type': 'ListItem',
        position: 3,
        name: prodName,
        item: canonicalUrl
      });
    } else {
      breadcrumbItems.push({
        '@type': 'ListItem',
        position: 2,
        name: prodName,
        item: canonicalUrl
      });
    }

    graph.push({
      '@type': 'BreadcrumbList',
      itemListElement: breadcrumbItems
    });
  } else if (onlyWishlist) {
    title = 'Saved Wishlist – SAINIWALAA Deals';
    description = 'Your saved wishlist deals on SAINIWALAA Deals.';
    keywords = null;
    robots = 'noindex, follow';
    canonicalUrl = `${SITE_ORIGIN}/`;
  } else if (hasSearch) {
    title = `Search: ${searchQuery.trim()} – SAINIWALAA Deals`;
    description = `Deals matching "${searchQuery.trim()}" on SAINIWALAA Deals.`;
    keywords = null;
    robots = 'noindex, follow';
    canonicalUrl = `${SITE_ORIGIN}/`;
  } else if (activeInfoPage && !hasLowValueFilter) {
    const pageMeta = INFO_PAGES_META[activeInfoPage];
    const pagePath = getInfoPagePath(activeInfoPage);
    title = pageMeta.seoTitle;
    description = pageMeta.seoDescription;
    keywords = `${pageMeta.navLabel}, SAINIWALAA Deals, Online Shopping Deals India`;
    canonicalUrl = `${SITE_ORIGIN}${pagePath}`;
    robots = 'index, follow';
    ogType = 'website';

    graph.push({
      '@type': pageMeta.schemaType,
      name: pageMeta.title,
      description: pageMeta.seoDescription,
      url: canonicalUrl
    });
    graph.push({
      '@type': 'BreadcrumbList',
      itemListElement: [
        {
          '@type': 'ListItem',
          position: 1,
          name: 'Home',
          item: `${SITE_ORIGIN}/`
        },
        {
          '@type': 'ListItem',
          position: 2,
          name: pageMeta.navLabel,
          item: canonicalUrl
        }
      ]
    });
  } else if (selectedCategory !== 'All') {
    const catPath = getCategoryPath(selectedCategory);
    const catMeta = getCategorySeoMetadata(selectedCategory, filteredCount, isKnownCategory);
    canonicalUrl = `${SITE_ORIGIN}${catPath}`;
    title = catMeta.title;
    description = catMeta.description;
    keywords = hasLowValueFilter ? null : catMeta.keywords.join(', ');

    if (hasLowValueFilter || (!isLoading && (filteredCount === 0 || !isKnownCategory))) {
      robots = 'noindex, follow';
    } else {
      robots = 'index, follow';
    }

    if (isKnownCategory && !hasLowValueFilter && filteredCount > 0) {
      const categoryCollection: Record<string, unknown> = {
        '@type': 'CollectionPage',
        name: `${selectedCategory} Deals & Offers`,
        description: catMeta.description,
        url: canonicalUrl
      };

      if (allProducts && allProducts.length > 0) {
        const categoryItems = filterAndRankProducts(
          allProducts,
          '',
          selectedCategory,
          'All',
          'smart',
          false
        ).slice(0, 20);
        if (categoryItems.length > 0) {
          categoryCollection.mainEntity = {
            '@type': 'ItemList',
            numberOfItems: filteredCount,
            itemListElement: categoryItems.map((item, pos) => {
              const globalIdx = Math.max(0, allProducts.indexOf(item));
              return {
                '@type': 'ListItem',
                position: pos + 1,
                name: (item.NAME || 'Deal').trim(),
                url: `${SITE_ORIGIN}${getProductPath(item, globalIdx)}`
              };
            })
          };
        }
      }

      graph.push(categoryCollection);
    }

    if (isKnownCategory) {
      graph.push({
        '@type': 'BreadcrumbList',
        itemListElement: [
          {
            '@type': 'ListItem',
            position: 1,
            name: 'Home',
            item: `${SITE_ORIGIN}/`
          },
          {
            '@type': 'ListItem',
            position: 2,
            name: selectedCategory,
            item: canonicalUrl
          }
        ]
      });
    }
  } else if (isNotFound) {
    title = '404 Page Not Found – SAINIWALAA Deals';
    description = 'The requested deal, category, or page could not be found on SAINIWALAA Deals.';
    keywords = null;
    robots = 'noindex, nofollow';
    canonicalUrl = null;
  } else if (hasLowValueFilter || (!isLoading && filteredCount === 0)) {
    robots = 'noindex, follow';
    keywords = null;
    canonicalUrl = `${SITE_ORIGIN}/`;
    if (onlyTopPicks) {
      title = 'Top Picks – SAINIWALAA Deals';
    } else if (selectedMarket !== 'All') {
      title = `${selectedMarket} Deals – SAINIWALAA Deals`;
    }
  } else if (
    isLoading &&
    (parsedWindowRoute?.type === 'product' || parsedWindowRoute?.type === 'category')
  ) {
    const formatSlugLabel = (rawSlug: string): string => {
      let decoded = rawSlug;
      try {
        decoded = decodeURIComponent(rawSlug);
      } catch {
        decoded = rawSlug;
      }
      const cleaned = decoded
        .replace(/[-_]+/g, ' ')
        .replace(/[^\p{L}\p{N}\s&]/gu, ' ')
        .replace(/\s+/g, ' ')
        .trim()
        .slice(0, 60);
      if (!cleaned) return '';
      return cleaned.replace(/\b[a-z]/g, ch => ch.toUpperCase());
    };

    canonicalUrl = `${SITE_ORIGIN}${currentPathname}`;
    robots = hasLowValueFilter ? 'noindex, follow' : 'index, follow';
    if (parsedWindowRoute.type === 'category') {
      const catLabel = formatSlugLabel(parsedWindowRoute.param);
      if (catLabel) {
        title = `${catLabel} Deals & Offers – SAINIWALAA Deals`;
        description = `Browse ${catLabel} deals and offers from Amazon, Flipkart, Meesho & AJIO on SAINIWALAA Deals.`;
      }
    } else {
      const rawNamePart = formatSlugLabel(parsedWindowRoute.param.split('--')[0] || '');
      if (rawNamePart) {
        title = `${rawNamePart} – Deal | SAINIWALAA Deals`;
        description = `View details and current store link for ${rawNamePart} on SAINIWALAA Deals.`;
      }
    }
  } else if (typeof window !== 'undefined' && !isValidHomePathname(window.location.pathname)) {
    robots = 'noindex, nofollow';
    canonicalUrl = null;
  }

  document.title = title;
  upsertCanonical(canonicalUrl);
  upsertMeta('name', 'description', description);
  upsertMeta('name', 'keywords', keywords);
  upsertMeta('name', 'robots', robots);

  upsertMeta('property', 'og:site_name', 'SAINIWALAA Deals');
  upsertMeta('property', 'og:type', ogType);
  upsertMeta('property', 'og:title', title);
  upsertMeta('property', 'og:description', description);
  upsertMeta('property', 'og:url', canonicalUrl);
  upsertMeta('property', 'og:image', ogImage);

  upsertMeta(
    'property',
    'product:price:amount',
    productPriceAmount !== null ? String(productPriceAmount) : null
  );
  upsertMeta(
    'property',
    'product:price:currency',
    productPriceAmount !== null ? 'INR' : null
  );

  upsertMeta('name', 'twitter:card', ogImage ? 'summary_large_image' : 'summary');
  upsertMeta('name', 'twitter:title', title);
  upsertMeta('name', 'twitter:description', description);
  upsertMeta('name', 'twitter:image', ogImage);

  upsertMeta('property', 'article:published_time', null);
  upsertMeta('property', 'article:modified_time', null);

  upsertJsonLd({
    '@context': 'https://schema.org',
    '@graph': graph
  });
}
