import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

export const API_URL =
  'https://script.google.com/macros/s/AKfycbzA_hAO03gKPWIJ0UwhREB62hEbUusiyqZPO1_yrlmkGfOYsvnh46KZi3CC4rqANrzE/exec';
export const SITE_ORIGIN = 'https://sainiwalaa-deals-27762.web.app';
export const SNAPSHOT_PATH = path.resolve(process.cwd(), '.build-cache', 'catalog-snapshot.json');
export const BLOG_INDEX_PATH = path.resolve(process.cwd(), 'src', 'data', 'blogIndex.json');

export const INFO_PAGES = [
  '/about-us',
  '/contact-us',
  '/privacy-policy',
  '/affiliate-disclosure',
  '/terms-and-conditions'
];

export function slugify(text) {
  return String(text || '')
    .toLowerCase()
    .trim()
    .replace(/['’`]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

export function isVisible(item) {
  return String(item?.SHOW || '').toUpperCase().trim() !== 'NO';
}

export function isVisibleProduct(product) {
  if (!isVisible(product)) return false;
  return String(product?.NAME ?? '').trim().length > 0;
}

export function getCategories(product) {
  if (!product?.CATEGORY) return [];
  return String(product.CATEGORY)
    .split(/[|,>/\\]/)
    .map(c => c.trim())
    .filter(Boolean);
}

export function computeLegacyStableId(product, index = 0) {
  const namePart = String(product?.NAME || '').slice(0, 15).replace(/[^a-zA-Z0-9]/g, '');
  const linkPart = String(product?.LINK || '').slice(-10).replace(/[^a-zA-Z0-9]/g, '');
  return `${product?._ROW ?? index}_${namePart}_${linkPart}`;
}

export function getProductPath(product, index) {
  const stableId =
    typeof product?.stableId === 'string' && product.stableId.trim()
      ? product.stableId
      : computeLegacyStableId(product, index);
  const nameSlug = slugify(product?.NAME || '').slice(0, 60).replace(/-+$/g, '');
  const slug = nameSlug ? `${nameSlug}--${stableId}` : stableId;
  return `/product/${slug}`;
}

export function isValidIsoDate(val) {
  return typeof val === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(val.trim());
}

export function readBlogEntries() {
  if (!fs.existsSync(BLOG_INDEX_PATH)) {
    throw new Error(`Missing required blogIndex.json at ${BLOG_INDEX_PATH}`);
  }
  const parsed = JSON.parse(fs.readFileSync(BLOG_INDEX_PATH, 'utf8'));
  if (!Array.isArray(parsed) || parsed.length === 0) {
    throw new Error('blogIndex.json is empty or malformed');
  }
  return parsed.filter(item => item && typeof item.slug === 'string' && item.slug.trim());
}

export function getLatestBlogDate(blogEntries) {
  const dates = blogEntries
    .map(e => (isValidIsoDate(e.updatedAt) ? e.updatedAt : isValidIsoDate(e.publishedAt) ? e.publishedAt : null))
    .filter(Boolean)
    .sort();
  return dates.length > 0 ? dates[dates.length - 1] : null;
}

function sanitizeProduct(raw, visibleIndex) {
  const stableId = computeLegacyStableId(raw, visibleIndex);
  const sortOrder = typeof raw?._ROW === 'number' && Number.isFinite(raw._ROW) ? raw._ROW : visibleIndex;

  return {
    NAME: raw?.NAME ?? '',
    LINK: raw?.LINK ?? '',
    IMAGE: raw?.IMAGE ?? '',
    MARKET: raw?.MARKET ?? '',
    PRICE: raw?.PRICE ?? null,
    MRP: raw?.MRP ?? null,
    DISCOUNT: raw?.DISCOUNT ?? null,
    CATEGORY: raw?.CATEGORY ?? '',
    RATING: raw?.RATING ?? null,
    BADGE: raw?.BADGE ?? '',
    KEYWORDS: raw?.KEYWORDS ?? '',
    DESCRIPTION: raw?.DESCRIPTION ?? '',
    TOP: raw?.TOP ?? '',
    SHOW: raw?.SHOW ?? '',
    stableId,
    sortOrder
  };
}

function sanitizeHero(raw) {
  return {
    IMAGE: raw?.IMAGE ?? '',
    'COLOR CORD': raw?.['COLOR CORD'] ?? '',
    TAXT: raw?.TAXT ?? '',
    LINK: raw?.LINK ?? '',
    SHOW: raw?.SHOW ?? ''
  };
}

function sanitizeHeader(raw) {
  return {
    CATEGORY: raw?.CATEGORY ?? '',
    TEXTINFO: raw?.TEXTINFO ?? '',
    PAGELINK: raw?.PAGELINK ?? '',
    ICON: raw?.ICON ?? '',
    SHOW: raw?.SHOW ?? ''
  };
}

function sanitizeFooter(raw) {
  return {
    'PAGE NAME': raw?.['PAGE NAME'] ?? '',
    CONTENT: raw?.CONTENT ?? '',
    SHOW: raw?.SHOW ?? ''
  };
}

function filterObjectArray(val) {
  if (!Array.isArray(val)) return [];
  return val.filter(item => Boolean(item) && typeof item === 'object' && !Array.isArray(item));
}

async function fetchApiJson(apiUrl, retries = 3, timeoutMs = 30000) {
  let lastError;
  for (let attempt = 1; attempt <= retries; attempt++) {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), timeoutMs);
    try {
      const res = await fetch(apiUrl, {
        method: 'GET',
        signal: controller.signal,
        headers: { Accept: 'application/json' }
      });
      if (!res.ok) {
        throw new Error(`HTTP ${res.status}`);
      }
      return await res.json();
    } catch (err) {
      lastError = err;
      if (attempt < retries) {
        await new Promise(r => setTimeout(r, 1500));
      }
    } finally {
      clearTimeout(timeout);
    }
  }
  throw lastError instanceof Error ? lastError : new Error(String(lastError));
}

export async function createAtomicSnapshot() {
  const apiUrl = process.env.DEALS_SNAPSHOT_TEST_API_URL || API_URL;
  const raw = await fetchApiJson(apiUrl);

  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
    throw new Error('Malformed API payload: expected JSON object');
  }
  if (raw.success === false) {
    throw new Error('Deals API reported success=false');
  }
  if (!Array.isArray(raw.products) || raw.products.length === 0) {
    throw new Error('Deals API returned empty or invalid products array');
  }

  const rawProducts = filterObjectArray(raw.products);
  const rawVisibleProducts = rawProducts.filter(isVisibleProduct);
  if (rawVisibleProducts.length === 0) {
    throw new Error('Deals API returned 0 visible named products');
  }

  // Replicate exact useDeals visible filtering & stableId computation while stripping _ROW
  const visibleProducts = rawVisibleProducts.map((p, idx) => sanitizeProduct(p, idx));
  const rawHeaders = filterObjectArray(raw.header);
  const visibleHeaders = rawHeaders.filter(isVisible).map(sanitizeHeader);
  const visibleHero = filterObjectArray(raw.hero).filter(isVisible).map(sanitizeHero);
  const visibleFooter = filterObjectArray(raw.footer).filter(isVisible).map(sanitizeFooter);

  const hiddenProductCount = rawProducts.filter(p => !isVisible(p)).length;
  const unnamedProductCount = rawProducts.filter(p => isVisible(p) && !String(p?.NAME ?? '').trim()).length;
  const hiddenHeaderCount = rawHeaders.filter(h => !isVisible(h)).length;

  const snapshot = {
    generatedAt: new Date().toISOString(),
    sourceOrigin: SITE_ORIGIN,
    stats: {
      rawProductCount: rawProducts.length,
      visibleProductCount: visibleProducts.length,
      hiddenProductCount,
      unnamedProductCount,
      hiddenHeaderCount
    },
    apiData: {
      success: true,
      products: visibleProducts,
      hero: visibleHero,
      header: visibleHeaders,
      footer: visibleFooter
    }
  };

  fs.mkdirSync(path.dirname(SNAPSHOT_PATH), { recursive: true });
  const tmpPath = `${SNAPSHOT_PATH}.tmp`;
  fs.writeFileSync(tmpPath, JSON.stringify(snapshot, null, 2), 'utf8');
  fs.renameSync(tmpPath, SNAPSHOT_PATH);

  console.log(
    `Created atomic catalog snapshot: ${visibleProducts.length} visible products, ${visibleHeaders.length} headers, ${visibleHero.length} hero banners, ${visibleFooter.length} footer items.`
  );
  return snapshot;
}

export function readSnapshot() {
  if (!fs.existsSync(SNAPSHOT_PATH)) {
    throw new Error(`Catalog snapshot not found at ${SNAPSHOT_PATH}. Run catalogSnapshot.mjs first.`);
  }
  const parsed = JSON.parse(fs.readFileSync(SNAPSHOT_PATH, 'utf8'));
  if (
    !parsed ||
    !parsed.apiData ||
    !Array.isArray(parsed.apiData.products) ||
    parsed.apiData.products.length === 0
  ) {
    throw new Error('Catalog snapshot is empty or invalid');
  }
  return parsed;
}

export function discoverIndexableRoutes(snapshot) {
  const blogEntries = readBlogEntries();
  const latestBlogDate = getLatestBlogDate(blogEntries);
  const visibleProducts = snapshot.apiData.products.filter(isVisibleProduct);
  const visibleHeaders = (snapshot.apiData.header || []).filter(isVisible);

  const categorySet = new Set();
  for (const h of visibleHeaders) {
    const cat = String(h?.CATEGORY || '').trim();
    if (cat) categorySet.add(cat);
  }
  for (const p of visibleProducts) {
    for (const cat of getCategories(p)) {
      categorySet.add(cat);
    }
  }

  const populatedCategoryPaths = new Map();
  for (const cat of categorySet) {
    const target = cat.toLowerCase();
    const matchingCount = visibleProducts.filter(p => {
      const cats = getCategories(p).map(c => c.toLowerCase());
      const catField = String(p?.CATEGORY || '').toLowerCase();
      return cats.some(c => c.includes(target) || target.includes(c)) || catField.includes(target);
    }).length;
    if (matchingCount > 0) {
      const slug = slugify(cat);
      if (slug) {
        const catPath = `/category/${slug}`;
        if (!populatedCategoryPaths.has(catPath)) {
          populatedCategoryPaths.set(catPath, { category: cat, count: matchingCount });
        }
      }
    }
  }

  const routes = [];

  // 1. Homepage
  routes.push({
    path: '/',
    url: `${SITE_ORIGIN}/`,
    group: 'home',
    changefreq: 'daily',
    priority: '1.0',
    lastmod: null
  });

  // 2. Static info & policy pages
  for (const pagePath of INFO_PAGES) {
    routes.push({
      path: pagePath,
      url: `${SITE_ORIGIN}${pagePath}`,
      group: 'info',
      changefreq: 'monthly',
      priority: '0.6',
      lastmod: null
    });
  }

  // 3. Blog index, Sarkari Kaam hub, & articles
  routes.push({
    path: '/resources',
    url: `${SITE_ORIGIN}/resources`,
    group: 'blog_index',
    changefreq: 'weekly',
    priority: '0.8',
    lastmod: latestBlogDate
  });
  routes.push({
    path: '/sarkari-kaam',
    url: `${SITE_ORIGIN}/sarkari-kaam`,
    group: 'sarkari_hub',
    changefreq: 'weekly',
    priority: '0.8',
    lastmod: latestBlogDate
  });
  for (const entry of blogEntries) {
    const articleDate = isValidIsoDate(entry.updatedAt)
      ? entry.updatedAt
      : isValidIsoDate(entry.publishedAt)
        ? entry.publishedAt
        : null;
    const p = `/blog/${entry.slug.trim()}`;
    routes.push({
      path: p,
      url: `${SITE_ORIGIN}${p}`,
      group: 'blog_article',
      changefreq: 'monthly',
      priority: '0.8',
      lastmod: articleDate
    });
  }

  // 3b. Community hub
  routes.push({
    path: '/community',
    url: `${SITE_ORIGIN}/community`,
    group: 'community',
    changefreq: 'daily',
    priority: '0.8',
    lastmod: null
  });

  // 4. Populated categories
  for (const catPath of Array.from(populatedCategoryPaths.keys()).sort()) {
    const info = populatedCategoryPaths.get(catPath);
    routes.push({
      path: catPath,
      url: `${SITE_ORIGIN}${catPath}`,
      group: 'category',
      category: info.category,
      count: info.count,
      changefreq: 'daily',
      priority: '0.8',
      lastmod: null
    });
  }

  // 5. Visible named products
  visibleProducts.forEach((product, idx) => {
    const prodPath = getProductPath(product, idx);
    routes.push({
      path: prodPath,
      url: `${SITE_ORIGIN}${prodPath}`,
      group: 'product',
      product,
      index: idx,
      changefreq: 'weekly',
      priority: '0.7',
      lastmod: null
    });
  });

  return routes;
}

if (import.meta.url === pathToFileURL(process.argv[1] || '').href) {
  createAtomicSnapshot().catch(err => {
    console.error(`FAIL-CLOSED: Unable to create catalog snapshot: ${err?.message || err}`);
    process.exit(1);
  });
}
