import { Product } from '../types/deals';
import { INFO_PAGES_META } from '../data/sitePages';
import {
  formatPrice,
  getCategories,
  getDiscountPercentage,
  getParsedPrice,
  hasValidLink,
  normalizeMarket
} from '../utils/productUtils';
import {
  getCategoryPath,
  getInfoPagePath,
  getProductPath,
  InfoPageSlug,
  SITE_ORIGIN
} from '../utils/urlUtils';

interface SeoUpdateInput {
  selectedProduct: Product | null;
  selectedProductIndex: number;
  activeInfoPage: InfoPageSlug | null;
  selectedCategory: string;
  selectedMarket: string;
  searchQuery: string;
  onlyTopPicks: boolean;
  onlyWishlist: boolean;
  filteredCount: number;
  isLoading: boolean;
  isKnownCategory: boolean;
  fallbackImage?: string;
}

const DEFAULT_TITLE = 'SAINIWALAA Deals – Amazon, Flipkart & Meesho Best Deals';
const DEFAULT_DESCRIPTION =
  'Best deals, trending products and offers from Amazon, Flipkart, Meesho & AJIO. Shop smarter with SAINIWALAA Deals.';

function upsertMeta(attrName: 'name' | 'property', attrValue: string, content: string | null) {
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

function upsertCanonical(url: string) {
  let link = document.head.querySelector<HTMLLinkElement>('link[rel="canonical"]');
  if (!link) {
    link = document.createElement('link');
    link.setAttribute('rel', 'canonical');
    document.head.appendChild(link);
  }
  link.setAttribute('href', url);
}

function upsertJsonLd(data: Record<string, unknown>) {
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

export function updateDocumentSeo({
  selectedProduct,
  selectedProductIndex,
  activeInfoPage,
  selectedCategory,
  selectedMarket,
  searchQuery,
  onlyTopPicks,
  onlyWishlist,
  filteredCount,
  isLoading,
  isKnownCategory,
  fallbackImage
}: SeoUpdateInput): void {
  const hasSearch = searchQuery.trim().length > 0;
  const hasLowValueFilter = hasSearch || onlyWishlist || onlyTopPicks || selectedMarket !== 'All';
  const validFallbackImage = hasValidLink(fallbackImage) ? fallbackImage!.trim() : null;

  let title = DEFAULT_TITLE;
  let description = DEFAULT_DESCRIPTION;
  let canonicalUrl = `${SITE_ORIGIN}/`;
  let ogType = 'website';
  let ogImage: string | null = validFallbackImage;
  let robots = 'index, follow';
  let productPriceAmount: number | null = null;

  const graph: Record<string, unknown>[] = [
    {
      '@type': 'Organization',
      name: 'SAINIWALAA Deals',
      url: `${SITE_ORIGIN}/`,
      logo: `${SITE_ORIGIN}/favicon.svg`
    },
    {
      '@type': 'WebSite',
      name: 'SAINIWALAA Deals',
      url: `${SITE_ORIGIN}/`
    }
  ];

  if (selectedProduct && (selectedProduct.NAME || '').trim()) {
    const prodName = selectedProduct.NAME!.trim();
    const market = normalizeMarket(selectedProduct.MARKET);
    const parsedPrice = getParsedPrice(selectedProduct);
    const priceStr = parsedPrice !== null ? formatPrice(selectedProduct) : '';
    const discount = getDiscountPercentage(selectedProduct);
    const prodDesc =
      selectedProduct.DESCRIPTION && selectedProduct.DESCRIPTION.trim() !== '...'
        ? selectedProduct.DESCRIPTION.trim()
        : '';
    const prodPath = getProductPath(selectedProduct, selectedProductIndex);

    title = priceStr
      ? `${prodName} (${priceStr}) – SAINIWALAA Deals`
      : `${prodName} – SAINIWALAA Deals`;

    description = prodDesc
      ? prodDesc.slice(0, 160)
      : `${prodName} on ${market}${priceStr ? ` at ${priceStr}` : ''}${discount > 0 ? ` (${discount}% off)` : ''} – SAINIWALAA Deals.`;

    canonicalUrl = `${SITE_ORIGIN}${prodPath}`;
    ogType = 'product';
    ogImage = hasValidLink(selectedProduct.IMAGE) ? selectedProduct.IMAGE!.trim() : validFallbackImage;
    robots = 'index, follow';

    if (parsedPrice !== null && parsedPrice > 0) {
      productPriceAmount = parsedPrice;
    }

    const productSchema: Record<string, unknown> = {
      '@type': 'Product',
      name: prodName,
      url: canonicalUrl
    };

    if (hasValidLink(selectedProduct.IMAGE)) {
      productSchema.image = [selectedProduct.IMAGE!.trim()];
    }
    if (prodDesc) {
      productSchema.description = prodDesc;
    }
    const cats = getCategories(selectedProduct);
    if (cats.length > 0) {
      productSchema.category = cats.join(' > ');
    }
    if (parsedPrice !== null && parsedPrice > 0) {
      productSchema.offers = {
        '@type': 'Offer',
        priceCurrency: 'INR',
        price: parsedPrice,
        url: hasValidLink(selectedProduct.LINK) ? selectedProduct.LINK!.trim() : canonicalUrl
      };
    }

    graph.push(productSchema);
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
          name: prodName,
          item: canonicalUrl
        }
      ]
    });
  } else if (onlyWishlist) {
    title = 'Saved Wishlist – SAINIWALAA Deals';
    description = 'Your saved wishlist deals on SAINIWALAA Deals.';
    robots = 'noindex, follow';
    canonicalUrl = `${SITE_ORIGIN}/`;
  } else if (hasSearch) {
    title = `Search: ${searchQuery.trim()} – SAINIWALAA Deals`;
    description = `Deals matching "${searchQuery.trim()}" on SAINIWALAA Deals.`;
    robots = 'noindex, follow';
    canonicalUrl = `${SITE_ORIGIN}/`;
  } else if (activeInfoPage && !hasLowValueFilter) {
    const pageMeta = INFO_PAGES_META[activeInfoPage];
    const pagePath = getInfoPagePath(activeInfoPage);
    title = pageMeta.seoTitle;
    description = pageMeta.seoDescription;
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
    canonicalUrl = `${SITE_ORIGIN}${catPath}`;
    title = `${selectedCategory} Deals & Offers – SAINIWALAA Deals`;
    description =
      filteredCount > 0
        ? `Browse ${filteredCount} ${selectedCategory} deals and offers from Amazon, Flipkart, Meesho & AJIO on SAINIWALAA Deals.`
        : `Explore ${selectedCategory} deals on SAINIWALAA Deals.`;

    if (hasLowValueFilter || (!isLoading && (filteredCount === 0 || !isKnownCategory))) {
      robots = 'noindex, follow';
    } else {
      robots = 'index, follow';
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
  } else if (hasLowValueFilter || (!isLoading && filteredCount === 0)) {
    robots = 'noindex, follow';
    canonicalUrl = `${SITE_ORIGIN}/`;
    if (onlyTopPicks) {
      title = 'Top Picks – SAINIWALAA Deals';
    } else if (selectedMarket !== 'All') {
      title = `${selectedMarket} Deals – SAINIWALAA Deals`;
    }
  }

  document.title = title;
  upsertCanonical(canonicalUrl);
  upsertMeta('name', 'description', description);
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

  upsertJsonLd({
    '@context': 'https://schema.org',
    '@graph': graph
  });
}
