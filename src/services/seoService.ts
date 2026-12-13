import { Product } from '../types/deals';
import { BlogArticle } from '../types/blog';
import { INFO_PAGES_META } from '../data/sitePages';
import { BLOG_ARTICLES, SARKARI_ARTICLES } from '../data/blogData';
import {
  BLOG_INDEX_SEO,
  buildProductSeoMetadata,
  getCategorySeoMetadata,
  HOME_BASE_KEYWORDS,
  HOME_SEO_DEFAULT,
  SARKARI_KAAM_HUB_SEO
} from '../data/seoKeywordMap';
import { hasValidLink } from '../utils/productUtils';
import {
  getBlogArticlePath,
  getCategoryPath,
  getInfoPagePath,
  getResourcesPath,
  getSarkariKaamPath,
  InfoPageSlug,
  isValidHomePathname,
  parseRouteFromPathname,
  SITE_ORIGIN
} from '../utils/urlUtils';

interface SeoUpdateInput {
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
  fallbackImage?: string;
}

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
  fallbackImage
}: SeoUpdateInput): void {
  document.documentElement.lang = 'en';

  const hasSearch = searchQuery.trim().length > 0;
  const hasUrlQueryParams =
    typeof window !== 'undefined' && window.location.search.trim().length > 1;
  const hasLowValueFilter =
    hasSearch || onlyWishlist || onlyTopPicks || selectedMarket !== 'All' || hasUrlQueryParams;
  const validFallbackImage = hasValidLink(fallbackImage) ? fallbackImage!.trim() : null;

  let title = HOME_SEO_DEFAULT.title;
  let description = HOME_SEO_DEFAULT.description;
  let keywords: string | null = HOME_BASE_KEYWORDS.join(', ');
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
      const productSchema: Record<string, unknown> = {
        '@type': 'Product',
        name: prodName,
        url: canonicalUrl,
        description: prodSeo.cleanDescription || prodSeo.description,
        offers: {
          '@type': 'Offer',
          priceCurrency: 'INR',
          price: prodSeo.priceAmount,
          url: hasValidLink(selectedProduct.LINK) ? selectedProduct.LINK!.trim() : canonicalUrl
        }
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
      graph.push({
        '@type': 'CollectionPage',
        name: `${selectedCategory} Deals & Offers`,
        description: catMeta.description,
        url: canonicalUrl
      });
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
    // Deep-linked product/category route while live catalog data is still loading:
    // keep self-referencing canonical and indexable robots so crawlers don't snapshot a false noindex/home canonical.
    canonicalUrl = `${SITE_ORIGIN}${currentPathname}`;
    robots = hasLowValueFilter ? 'noindex, follow' : 'index, follow';
    if (parsedWindowRoute.type === 'category') {
      const catLabel = parsedWindowRoute.param.replace(/-/g, ' ').trim();
      if (catLabel) {
        title = `${catLabel} Deals & Offers – SAINIWALAA Deals`;
        description = `Browse ${catLabel} deals and offers from Amazon, Flipkart, Meesho & AJIO on SAINIWALAA Deals.`;
      }
    } else {
      const rawNamePart = parsedWindowRoute.param.split('--')[0]?.replace(/-/g, ' ').trim();
      if (rawNamePart) {
        title = `${rawNamePart} – Deal | SAINIWALAA Deals`;
      }
    }
  } else if (typeof window !== 'undefined' && !isValidHomePathname(window.location.pathname)) {
    // Unrecognized path falling back to Home shell should not be indexed as a separate URL
    robots = 'noindex, follow';
    canonicalUrl = `${SITE_ORIGIN}/`;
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

export function updateBlogIndexSeo(): void {
  document.documentElement.lang = 'hi';

  const canonicalUrl = `${SITE_ORIGIN}${getResourcesPath()}`;
  const title = BLOG_INDEX_SEO.title;
  const description = BLOG_INDEX_SEO.description;
  const ogImage = `${SITE_ORIGIN}/blog/rajasthan-sso-id.svg`;
  const hasUrlQueryParams =
    typeof window !== 'undefined' && window.location.search.trim().length > 1;

  document.title = title;
  upsertCanonical(canonicalUrl);
  upsertMeta('name', 'description', description);
  upsertMeta('name', 'keywords', BLOG_INDEX_SEO.keywords.join(', '));
  upsertMeta('name', 'robots', hasUrlQueryParams ? 'noindex, follow' : 'index, follow');

  upsertMeta('property', 'og:site_name', 'SAINIWALAA Deals');
  upsertMeta('property', 'og:type', 'website');
  upsertMeta('property', 'og:title', title);
  upsertMeta('property', 'og:description', description);
  upsertMeta('property', 'og:url', canonicalUrl);
  upsertMeta('property', 'og:image', ogImage);
  upsertMeta('property', 'product:price:amount', null);
  upsertMeta('property', 'product:price:currency', null);

  upsertMeta('name', 'twitter:card', 'summary_large_image');
  upsertMeta('name', 'twitter:title', title);
  upsertMeta('name', 'twitter:description', description);
  upsertMeta('name', 'twitter:image', ogImage);

  upsertMeta('property', 'article:published_time', null);
  upsertMeta('property', 'article:modified_time', null);

  upsertJsonLd({
    '@context': 'https://schema.org',
    '@graph': [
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
      },
      {
        '@type': 'Blog',
        name: 'SAINIWALAA हिंदी ज्ञान ब्लॉग और उपयोगी वेबसाइट्स',
        description,
        url: canonicalUrl,
        inLanguage: 'hi',
        keywords: BLOG_INDEX_SEO.keywords
      },
      {
        '@type': 'ItemList',
        name: 'SAINIWALAA Hindi Knowledge Guides',
        itemListElement: BLOG_ARTICLES.map((article, idx) => ({
          '@type': 'ListItem',
          position: idx + 1,
          name: article.title,
          url: `${SITE_ORIGIN}${getBlogArticlePath(article.slug)}`
        }))
      },
      {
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
            name: 'Blog & Useful Websites',
            item: canonicalUrl
          }
        ]
      }
    ]
  });
}

export function updateSarkariKaamHubSeo(): void {
  document.documentElement.lang = 'hi';

  const canonicalUrl = `${SITE_ORIGIN}${getSarkariKaamPath()}`;
  const title = SARKARI_KAAM_HUB_SEO.title;
  const description = SARKARI_KAAM_HUB_SEO.description;
  const ogImage = `${SITE_ORIGIN}/blog/sarkari-kaam-hub.svg`;
  const hasUrlQueryParams =
    typeof window !== 'undefined' && window.location.search.trim().length > 1;

  document.title = title;
  upsertCanonical(canonicalUrl);
  upsertMeta('name', 'description', description);
  upsertMeta('name', 'keywords', SARKARI_KAAM_HUB_SEO.keywords.join(', '));
  upsertMeta('name', 'robots', hasUrlQueryParams ? 'noindex, follow' : 'index, follow');

  upsertMeta('property', 'og:site_name', 'SAINIWALAA Deals');
  upsertMeta('property', 'og:type', 'website');
  upsertMeta('property', 'og:title', title);
  upsertMeta('property', 'og:description', description);
  upsertMeta('property', 'og:url', canonicalUrl);
  upsertMeta('property', 'og:image', ogImage);
  upsertMeta('property', 'product:price:amount', null);
  upsertMeta('property', 'product:price:currency', null);

  upsertMeta('name', 'twitter:card', 'summary_large_image');
  upsertMeta('name', 'twitter:title', title);
  upsertMeta('name', 'twitter:description', description);
  upsertMeta('name', 'twitter:image', ogImage);

  upsertMeta('property', 'article:published_time', null);
  upsertMeta('property', 'article:modified_time', null);

  upsertJsonLd({
    '@context': 'https://schema.org',
    '@graph': [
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
      },
      {
        '@type': 'CollectionPage',
        name: 'Sarkari Kaam – सरकारी काम और Online Citizen Services',
        description,
        url: canonicalUrl,
        inLanguage: 'hi',
        keywords: SARKARI_KAAM_HUB_SEO.keywords
      },
      {
        '@type': 'ItemList',
        name: 'Verified Government Citizen Services Guides',
        itemListElement: SARKARI_ARTICLES.map((article, idx) => ({
          '@type': 'ListItem',
          position: idx + 1,
          name: article.title,
          url: `${SITE_ORIGIN}${getBlogArticlePath(article.slug)}`
        }))
      },
      {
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
            name: 'Blog & Useful Websites',
            item: `${SITE_ORIGIN}${getResourcesPath()}`
          },
          {
            '@type': 'ListItem',
            position: 3,
            name: 'Sarkari Kaam',
            item: canonicalUrl
          }
        ]
      }
    ]
  });
}

export function updateBlogArticleSeo(article: BlogArticle | undefined | null): void {
  document.documentElement.lang = 'hi';

  if (!article) {
    const fallbackUrl = `${SITE_ORIGIN}${getResourcesPath()}`;
    const title = 'लेख नहीं मिला – SAINIWALAA ज्ञान ब्लॉग';
    const description = 'यह ब्लॉग लेख उपलब्ध नहीं है। SAINIWALAA ज्ञान ब्लॉग पर अन्य उपयोगी हिंदी गाइड पढ़ें।';

    document.title = title;
    upsertCanonical(fallbackUrl);
    upsertMeta('name', 'description', description);
    upsertMeta('name', 'keywords', null);
    upsertMeta('name', 'robots', 'noindex, follow');
    upsertMeta('property', 'og:type', 'website');
    upsertMeta('property', 'og:title', title);
    upsertMeta('property', 'og:description', description);
    upsertMeta('property', 'og:url', fallbackUrl);
    upsertMeta('property', 'og:image', null);
    upsertMeta('property', 'product:price:amount', null);
    upsertMeta('property', 'product:price:currency', null);
    upsertMeta('name', 'twitter:card', 'summary');
    upsertMeta('name', 'twitter:title', title);
    upsertMeta('name', 'twitter:description', description);
    upsertMeta('name', 'twitter:image', null);
    upsertJsonLd({
      '@context': 'https://schema.org',
      '@graph': [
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
      ]
    });
    return;
  }

  const canonicalUrl = `${SITE_ORIGIN}${getBlogArticlePath(article.slug)}`;
  const imageUrl = article.image.startsWith('http') ? article.image : `${SITE_ORIGIN}${article.image}`;
  const hasUrlQueryParams =
    typeof window !== 'undefined' && window.location.search.trim().length > 1;

  document.title = article.seoTitle;
  upsertCanonical(canonicalUrl);
  upsertMeta('name', 'description', article.seoDescription);
  upsertMeta('name', 'keywords', article.keywords.join(', '));
  upsertMeta('name', 'robots', hasUrlQueryParams ? 'noindex, follow' : 'index, follow');

  upsertMeta('property', 'og:site_name', 'SAINIWALAA Deals');
  upsertMeta('property', 'og:type', 'article');
  upsertMeta('property', 'og:title', article.seoTitle);
  upsertMeta('property', 'og:description', article.seoDescription);
  upsertMeta('property', 'og:url', canonicalUrl);
  upsertMeta('property', 'og:image', imageUrl);
  upsertMeta('property', 'article:published_time', article.publishedAt);
  upsertMeta('property', 'article:modified_time', article.updatedAt);
  upsertMeta('property', 'product:price:amount', null);
  upsertMeta('property', 'product:price:currency', null);

  upsertMeta('name', 'twitter:card', 'summary_large_image');
  upsertMeta('name', 'twitter:title', article.seoTitle);
  upsertMeta('name', 'twitter:description', article.seoDescription);
  upsertMeta('name', 'twitter:image', imageUrl);

  const breadcrumbElements: Record<string, unknown>[] = [
    {
      '@type': 'ListItem',
      position: 1,
      name: 'Home',
      item: `${SITE_ORIGIN}/`
    },
    {
      '@type': 'ListItem',
      position: 2,
      name: 'Blog & Useful Websites',
      item: `${SITE_ORIGIN}${getResourcesPath()}`
    }
  ];

  if (article.categoryId === 'sarkari-kaam') {
    breadcrumbElements.push({
      '@type': 'ListItem',
      position: 3,
      name: 'Sarkari Kaam',
      item: `${SITE_ORIGIN}${getSarkariKaamPath()}`
    });
    breadcrumbElements.push({
      '@type': 'ListItem',
      position: 4,
      name: article.title,
      item: canonicalUrl
    });
  } else {
    breadcrumbElements.push({
      '@type': 'ListItem',
      position: 3,
      name: article.title,
      item: canonicalUrl
    });
  }

  const graphNodes: Record<string, unknown>[] = [
    {
      '@type': 'Organization',
      name: 'SAINIWALAA Deals',
      url: `${SITE_ORIGIN}/`,
      logo: `${SITE_ORIGIN}/favicon.svg`
    },
    {
      '@type': 'Article',
      headline: article.title,
      description: article.seoDescription,
      keywords: article.keywords.join(', '),
      image: [imageUrl],
      datePublished: article.publishedAt,
      dateModified: article.updatedAt,
      inLanguage: 'hi',
      mainEntityOfPage: {
        '@type': 'WebPage',
        '@id': canonicalUrl
      },
      author: {
        '@type': 'Organization',
        name: 'SAINIWALAA Deals Editorial'
      },
      publisher: {
        '@type': 'Organization',
        name: 'SAINIWALAA Deals',
        logo: {
          '@type': 'ImageObject',
          url: `${SITE_ORIGIN}/favicon.svg`
        }
      }
    },
    {
      '@type': 'BreadcrumbList',
      itemListElement: breadcrumbElements
    }
  ];

  if (article.faqs && article.faqs.length > 0) {
    graphNodes.push({
      '@type': 'FAQPage',
      mainEntity: article.faqs.map(faq => ({
        '@type': 'Question',
        name: faq.question,
        acceptedAnswer: {
          '@type': 'Answer',
          text: faq.answer
        }
      }))
    });
  }

  upsertJsonLd({
    '@context': 'https://schema.org',
    '@graph': graphNodes
  });
}
