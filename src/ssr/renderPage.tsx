import React from 'react';
import ReactDOMServer from 'react-dom/server';
import { App, preloadBlogRoute } from '../App';
import { ApiResponse, Product } from '../types/deals';
import { isVisible, getCategories } from '../utils/productUtils';
import { findCategoryByUrlParam, findProductByUrlParam, parseRouteFromPathname } from '../utils/urlUtils';
import { filterAndRankProducts } from '../services/rankingService';
import { updateDocumentSeo } from '../services/dealsSeoService';
import { updateBlogArticleSeo, updateBlogIndexSeo, updateSarkariKaamHubSeo } from '../services/seoService';
import { getBlogArticleBySlug } from '../data/blogData';

interface CollectedHead {
  lang: string;
  title: string;
  canonicalUrl: string;
  metaTags: Array<{ attrName: 'name' | 'property'; attrValue: string; content: string }>;
  jsonLd: string;
}

function buildHeadCollector(pathname: string): {
  install: () => void;
  restore: () => void;
  collect: () => CollectedHead;
} {
  const prevWindow = (globalThis as Record<string, unknown>).window;
  const prevDocument = (globalThis as Record<string, unknown>).document;

  const headChildren: Array<{
    tagName: string;
    attrs: Record<string, string>;
    id: string;
    type: string;
    textContent: string;
    setAttribute: (k: string, v: string) => void;
    getAttribute: (k: string) => string | undefined;
    remove: () => void;
  }> = [];

  const makeEl = (tag: string) => {
    const el = {
      tagName: tag.toUpperCase(),
      attrs: {} as Record<string, string>,
      id: '',
      type: '',
      textContent: '',
      setAttribute(k: string, v: string) {
        el.attrs[k] = String(v);
      },
      getAttribute(k: string) {
        return el.attrs[k];
      },
      remove() {
        const idx = headChildren.indexOf(el);
        if (idx >= 0) headChildren.splice(idx, 1);
      }
    };
    return el;
  };

  const mockDocument = {
    title: '',
    documentElement: { lang: 'en' },
    head: {
      appendChild(el: ReturnType<typeof makeEl>) {
        headChildren.push(el);
        return el;
      },
      querySelector(sel: string) {
        if (sel === 'link[rel="canonical"]') {
          return headChildren.find(e => e.tagName === 'LINK' && e.attrs.rel === 'canonical') || null;
        }
        const m = /^meta\[(name|property)="(.+)"\]$/.exec(sel);
        if (m) {
          return headChildren.find(e => e.tagName === 'META' && e.attrs[m[1]] === m[2]) || null;
        }
        return null;
      }
    },
    createElement: makeEl,
    getElementById: (id: string) => headChildren.find(e => e.id === id) || null
  };

  const mockWindow = {
    location: {
      pathname,
      search: ''
    }
  };

  return {
    install() {
      (globalThis as Record<string, unknown>).document = mockDocument;
      (globalThis as Record<string, unknown>).window = mockWindow;
    },
    restore() {
      if (prevWindow === undefined) {
        delete (globalThis as Record<string, unknown>).window;
      } else {
        (globalThis as Record<string, unknown>).window = prevWindow;
      }
      if (prevDocument === undefined) {
        delete (globalThis as Record<string, unknown>).document;
      } else {
        (globalThis as Record<string, unknown>).document = prevDocument;
      }
    },
    collect(): CollectedHead {
      const canonicalEl = headChildren.find(e => e.tagName === 'LINK' && e.attrs.rel === 'canonical');
      const jsonLdEl = headChildren.find(e => e.id === 'sainiwalaa-ld-json');
      const metaTags: CollectedHead['metaTags'] = [];

      for (const el of headChildren) {
        if (el.tagName !== 'META') continue;
        if (el.attrs.name && el.attrs.content) {
          metaTags.push({ attrName: 'name', attrValue: el.attrs.name, content: el.attrs.content });
        } else if (el.attrs.property && el.attrs.content) {
          metaTags.push({ attrName: 'property', attrValue: el.attrs.property, content: el.attrs.content });
        }
      }

      return {
        lang: mockDocument.documentElement.lang || 'en',
        title: mockDocument.title || '',
        canonicalUrl: canonicalEl?.attrs.href || '',
        metaTags,
        jsonLd: jsonLdEl?.textContent || '{}'
      };
    }
  };
}

function buildCategories(data: ApiResponse): string[] {
  const visibleProducts = (data.products || []).filter(isVisible);
  const visibleHeaders = (data.header || []).filter(c => String(c.SHOW).toUpperCase() !== 'NO');
  const ordered: string[] = [];
  const seen = new Set<string>();

  visibleHeaders.forEach(h => {
    const clean = (h.CATEGORY || '').trim();
    const lower = clean.toLowerCase();
    if (clean && !seen.has(lower)) {
      seen.add(lower);
      ordered.push(clean);
    }
  });

  const extra: string[] = [];
  visibleProducts.forEach(p => {
    getCategories(p).forEach(c => {
      const clean = c.trim();
      const lower = clean.toLowerCase();
      if (clean && !seen.has(lower)) {
        seen.add(lower);
        extra.push(clean);
      }
    });
  });
  extra.sort((a, b) => a.localeCompare(b));
  return ['All', ...ordered, ...extra];
}

export interface RenderSsrOutput extends CollectedHead {
  appHtml: string;
  includeInitialData: boolean;
}

export async function renderSsrRoute(
  pathname: string,
  publicApiData: ApiResponse
): Promise<RenderSsrOutput> {
  // Ensure global browser stubs are NOT active during React SSR renderToString
  delete (globalThis as Record<string, unknown>).window;
  delete (globalThis as Record<string, unknown>).document;

  await preloadBlogRoute(pathname);

  const appHtml = ReactDOMServer.renderToString(
    <React.StrictMode>
      <App initialPathname={pathname} initialApiData={publicApiData} />
    </React.StrictMode>
  );

  // Compute exact SEO metadata using existing seoService / dealsSeoService logic
  const route = parseRouteFromPathname(pathname);
  const collector = buildHeadCollector(pathname);
  collector.install();

  let includeInitialData = true;

  try {
    if (route.type === 'resources') {
      includeInitialData = false;
      updateBlogIndexSeo();
    } else if (route.type === 'sarkari-kaam') {
      includeInitialData = false;
      updateSarkariKaamHubSeo();
    } else if (route.type === 'blog') {
      includeInitialData = false;
      updateBlogArticleSeo(getBlogArticleBySlug(route.slug));
    } else {
      const visibleProducts: Product[] = (publicApiData.products || []).filter(isVisible);
      const categories = buildCategories(publicApiData);
      const fallbackImage = (publicApiData.hero || []).find(h => h.IMAGE && h.IMAGE.trim())?.IMAGE;

      if (route.type === 'page') {
        updateDocumentSeo({
          selectedProduct: null,
          selectedProductIndex: 0,
          allProducts: visibleProducts,
          activeInfoPage: route.slug,
          selectedCategory: 'All',
          selectedMarket: 'All',
          searchQuery: '',
          onlyTopPicks: false,
          onlyWishlist: false,
          filteredCount: visibleProducts.length,
          isLoading: false,
          isKnownCategory: true,
          fallbackImage
        });
      } else if (route.type === 'category') {
        const resolvedCat = findCategoryByUrlParam(categories, route.param) || 'All';
        const isKnownCategory = categories.some(
          c => c !== 'All' && c.toLowerCase() === resolvedCat.toLowerCase()
        );
        const matching = filterAndRankProducts(visibleProducts, '', resolvedCat, 'All', 'smart', false);
        const isEmptyOrUnknownCat = !isKnownCategory || matching.length === 0;
        updateDocumentSeo({
          selectedProduct: null,
          selectedProductIndex: 0,
          allProducts: visibleProducts,
          activeInfoPage: null,
          selectedCategory: isEmptyOrUnknownCat ? 'All' : resolvedCat,
          selectedMarket: 'All',
          searchQuery: '',
          onlyTopPicks: false,
          onlyWishlist: false,
          filteredCount: matching.length,
          isLoading: false,
          isKnownCategory,
          isNotFound: isEmptyOrUnknownCat,
          fallbackImage
        });
      } else if (route.type === 'product') {
        const matched = findProductByUrlParam(visibleProducts, route.param);
        const idx = matched ? Math.max(0, visibleProducts.indexOf(matched)) : 0;
        updateDocumentSeo({
          selectedProduct: matched,
          selectedProductIndex: idx,
          allProducts: visibleProducts,
          activeInfoPage: null,
          selectedCategory: 'All',
          selectedMarket: 'All',
          searchQuery: '',
          onlyTopPicks: false,
          onlyWishlist: false,
          filteredCount: visibleProducts.length,
          isLoading: false,
          isKnownCategory: true,
          isNotFound: !matched,
          fallbackImage
        });
      } else if (route.type === 'not-found') {
        updateDocumentSeo({
          selectedProduct: null,
          selectedProductIndex: 0,
          allProducts: visibleProducts,
          activeInfoPage: null,
          selectedCategory: 'All',
          selectedMarket: 'All',
          searchQuery: '',
          onlyTopPicks: false,
          onlyWishlist: false,
          filteredCount: visibleProducts.length,
          isLoading: false,
          isKnownCategory: true,
          isNotFound: true,
          fallbackImage
        });
      } else {
        updateDocumentSeo({
          selectedProduct: null,
          selectedProductIndex: 0,
          allProducts: visibleProducts,
          activeInfoPage: null,
          selectedCategory: 'All',
          selectedMarket: 'All',
          searchQuery: '',
          onlyTopPicks: false,
          onlyWishlist: false,
          filteredCount: visibleProducts.length,
          isLoading: false,
          isKnownCategory: true,
          fallbackImage
        });
      }
    }
  } finally {
    const head = collector.collect();
    collector.restore();
    return {
      ...head,
      appHtml,
      includeInitialData
    };
  }
}
