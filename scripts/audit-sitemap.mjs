import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const esbuild = require('esbuild');

const API_URL =
  'https://script.google.com/macros/s/AKfycbzA_hAO03gKPWIJ0UwhREB62hEbUusiyqZPO1_yrlmkGfOYsvnh46KZi3CC4rqANrzE/exec';
const SITE_ORIGIN = 'https://sainiwalaa-deals-27762.web.app';
const PUBLIC_SITEMAP_PATH = path.resolve(process.cwd(), 'public', 'sitemap.xml');
const DIST_SITEMAP_PATH = path.resolve(process.cwd(), 'dist', 'sitemap.xml');
const ROBOTS_PATH = path.resolve(process.cwd(), 'public', 'robots.txt');
const FIREBASE_PATH = path.resolve(process.cwd(), 'firebase.json');

function bundleCjs(entry, outfile) {
  esbuild.buildSync({
    entryPoints: [entry],
    bundle: true,
    platform: 'node',
    format: 'cjs',
    outfile,
    logLevel: 'silent'
  });
  return require(outfile);
}

function createMockDom() {
  const headChildren = [];
  const makeEl = (tag) => ({
    tagName: tag.toUpperCase(),
    attrs: {},
    id: '',
    type: '',
    textContent: '',
    setAttribute(k, v) {
      this.attrs[k] = String(v);
    },
    getAttribute(k) {
      return this.attrs[k];
    },
    remove() {
      const idx = headChildren.indexOf(this);
      if (idx >= 0) headChildren.splice(idx, 1);
    }
  });

  globalThis.document = {
    title: '',
    documentElement: { lang: 'en' },
    head: {
      appendChild(el) {
        headChildren.push(el);
        return el;
      },
      querySelector(sel) {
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
    getElementById: (id) => headChildren.find(e => e.id === id) || null
  };

  globalThis.window = {
    location: {
      pathname: '/',
      search: ''
    }
  };

  return {
    getMeta: (attr, val) =>
      headChildren.find(e => e.tagName === 'META' && e.attrs[attr] === val)?.attrs.content ?? null,
    getCanonical: () =>
      headChildren.find(e => e.tagName === 'LINK' && e.attrs.rel === 'canonical')?.attrs.href ?? null
  };
}

function validateXmlStructure(xmlText) {
  const errors = [];
  if (xmlText.charCodeAt(0) === 0xfeff) {
    errors.push('UTF-8 BOM detected');
  }
  if (!xmlText.startsWith('<?xml version="1.0" encoding="UTF-8"?>')) {
    errors.push('Missing or invalid XML UTF-8 declaration');
  }
  if (!xmlText.includes('<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">')) {
    errors.push('Missing standard sitemap <urlset> namespace');
  }
  if (!xmlText.trim().endsWith('</urlset>')) {
    errors.push('Sitemap does not end cleanly with </urlset>');
  }

  const urlBlocks = xmlText.match(/<url>[\s\S]*?<\/url>/g) || [];
  const openUrlCount = (xmlText.match(/<url>/g) || []).length;
  const closeUrlCount = (xmlText.match(/<\/url>/g) || []).length;
  if (urlBlocks.length !== openUrlCount || openUrlCount !== closeUrlCount) {
    errors.push(`Unbalanced <url> tags (${openUrlCount} open vs ${closeUrlCount} close)`);
  }

  const entries = [];
  for (const block of urlBlocks) {
    const locMatch = /<loc>([\s\S]*?)<\/loc>/.exec(block);
    const lastmodMatch = /<lastmod>([\s\S]*?)<\/lastmod>/.exec(block);
    const freqMatch = /<changefreq>([\s\S]*?)<\/changefreq>/.exec(block);
    const prioMatch = /<priority>([\s\S]*?)<\/priority>/.exec(block);
    if (!locMatch) {
      errors.push('A <url> block is missing <loc>');
      continue;
    }
    const rawLoc = locMatch[1];
    if (/&(?!amp;|lt;|gt;|quot;|apos;)/.test(rawLoc)) {
      errors.push(`Unescaped ampersand in <loc>: ${rawLoc}`);
    }
    const decodedLoc = rawLoc
      .replace(/&apos;/g, "'")
      .replace(/&quot;/g, '"')
      .replace(/&gt;/g, '>')
      .replace(/&lt;/g, '<')
      .replace(/&amp;/g, '&');

    entries.push({
      loc: decodedLoc,
      lastmod: lastmodMatch ? lastmodMatch[1].trim() : null,
      changefreq: freqMatch ? freqMatch[1].trim() : null,
      priority: prioMatch ? prioMatch[1].trim() : null
    });
  }

  return { errors, entries };
}

function parseRobotsTxt(robotsContent) {
  const lines = robotsContent.split(/\r?\n/).map(l => l.trim());
  const disallows = [];
  const sitemaps = [];
  let inStar = false;

  for (const line of lines) {
    if (!line || line.startsWith('#')) continue;
    const lower = line.toLowerCase();
    if (lower.startsWith('user-agent:')) {
      const ua = line.slice('user-agent:'.length).trim();
      inStar = ua === '*';
    } else if (lower.startsWith('disallow:') && inStar) {
      const rule = line.slice('disallow:'.length).trim();
      if (rule) disallows.push(rule);
    } else if (lower.startsWith('sitemap:')) {
      sitemaps.push(line.slice('sitemap:'.length).trim());
    }
  }
  return { disallows, sitemaps };
}

function isBlockedByRobots(pathnameWithQuery, disallows) {
  return disallows.some(rule => {
    const escaped = rule
      .replace(/[.+^${}()|[\]\\]/g, '\\$&')
      .replace(/\*/g, '.*');
    const regex = new RegExp(`^${escaped}`);
    return regex.test(pathnameWithQuery);
  });
}

async function runAudit() {
  const dom = createMockDom();
  const urlUtils = bundleCjs('src/utils/urlUtils.ts', '/tmp/audit_urlUtils.cjs');
  const prodUtils = bundleCjs('src/utils/productUtils.ts', '/tmp/audit_prodUtils.cjs');
  const ranking = bundleCjs('src/services/rankingService.ts', '/tmp/audit_ranking.cjs');
  const blogData = bundleCjs('src/data/blogData.ts', '/tmp/audit_blogData.cjs');
  const seo = bundleCjs('src/services/seoService.ts', '/tmp/audit_seoService.cjs');

  const res = await fetch(API_URL, { headers: { Accept: 'application/json' } });
  if (!res.ok) {
    throw new Error(`Google Sheets API HTTP ${res.status}`);
  }
  const apiData = await res.json();

  const rawProducts = apiData.products || [];
  const visibleProducts = rawProducts.filter(prodUtils.isVisible);
  const hiddenProducts = rawProducts.filter(p => !prodUtils.isVisible(p));
  const unnamedProducts = visibleProducts.filter(p => !(p.NAME || '').trim());

  const visibleHeaders = (apiData.header || []).filter(
    h => String(h?.SHOW || '').toUpperCase().trim() !== 'NO'
  );
  const hiddenHeaders = (apiData.header || []).filter(
    h => String(h?.SHOW || '').toUpperCase().trim() === 'NO'
  );

  // Reconstruct categories exactly as useDeals.ts does
  const ordered = [];
  const seenLower = new Set();
  visibleHeaders.forEach(h => {
    const clean = (h.CATEGORY || '').trim();
    const lower = clean.toLowerCase();
    if (clean && !seenLower.has(lower)) {
      seenLower.add(lower);
      ordered.push(clean);
    }
  });
  const extra = [];
  visibleProducts.forEach(p => {
    prodUtils.getCategories(p).forEach(c => {
      const clean = c.trim();
      const lower = clean.toLowerCase();
      if (clean && !seenLower.has(lower)) {
        seenLower.add(lower);
        extra.push(clean);
      }
    });
  });
  extra.sort((a, b) => a.localeCompare(b));
  const allCategories = ['All', ...ordered, ...extra];

  // Discover all valid indexable URLs
  const discoveredUrls = new Map();
  const excludedReasons = [];

  hiddenProducts.forEach(p => {
    excludedReasons.push({
      type: 'product',
      label: (p.NAME || `Row ${p._ROW}`).trim(),
      reason: 'SHOW=NO in Google Sheet'
    });
  });
  unnamedProducts.forEach(p => {
    excludedReasons.push({
      type: 'product',
      label: `Row ${p._ROW}`,
      reason: 'Empty product NAME'
    });
  });
  hiddenHeaders.forEach(h => {
    excludedReasons.push({
      type: 'category',
      label: (h.CATEGORY || '').trim(),
      reason: 'SHOW=NO in header sheet'
    });
  });

  // 1. Homepage
  discoveredUrls.set(`${SITE_ORIGIN}/`, { group: 'static', path: '/' });

  // 2. Static Info pages
  for (const slug of urlUtils.INFO_PAGE_SLUGS) {
    const p = urlUtils.getInfoPagePath(slug);
    discoveredUrls.set(`${SITE_ORIGIN}${p}`, { group: 'static', path: p, infoSlug: slug });
  }

  // 3. Blog index & articles
  const resourcesPath = urlUtils.getResourcesPath();
  discoveredUrls.set(`${SITE_ORIGIN}${resourcesPath}`, { group: 'blog_index', path: resourcesPath });

  for (const article of blogData.BLOG_ARTICLES) {
    const p = urlUtils.getBlogArticlePath(article.slug);
    discoveredUrls.set(`${SITE_ORIGIN}${p}`, { group: 'blog_article', path: p, article });
  }

  // 4. Categories (only populated ones)
  const categoryCountMap = new Map();
  for (const cat of allCategories.filter(c => c !== 'All')) {
    const matching = ranking.filterAndRankProducts(visibleProducts, '', cat, 'All', 'smart', false);
    const catPath = urlUtils.getCategoryPath(cat);
    if (matching.length === 0) {
      excludedReasons.push({
        type: 'category',
        label: `${cat} (${catPath})`,
        reason: '0 matching visible products (noindex)'
      });
      continue;
    }
    categoryCountMap.set(catPath, matching.length);
    if (!discoveredUrls.has(`${SITE_ORIGIN}${catPath}`)) {
      discoveredUrls.set(`${SITE_ORIGIN}${catPath}`, {
        group: 'category',
        path: catPath,
        category: cat,
        count: matching.length
      });
    }
  }

  // 5. Products
  visibleProducts.forEach((product, idx) => {
    if (!(product.NAME || '').trim()) return;
    const prodPath = urlUtils.getProductPath(product, idx);
    discoveredUrls.set(`${SITE_ORIGIN}${prodPath}`, {
      group: 'product',
      path: prodPath,
      product,
      index: idx
    });
  });

  // Read and validate sitemaps
  if (!fs.existsSync(PUBLIC_SITEMAP_PATH)) {
    throw new Error('public/sitemap.xml is missing');
  }
  const publicXml = fs.readFileSync(PUBLIC_SITEMAP_PATH, 'utf8');
  const xmlAudit = validateXmlStructure(publicXml);

  const distXmlMatches = fs.existsSync(DIST_SITEMAP_PATH)
    ? fs.readFileSync(DIST_SITEMAP_PATH, 'utf8') === publicXml
    : false;

  const sitemapUrls = xmlAudit.entries.map(e => e.loc);
  const sitemapSet = new Set(sitemapUrls);
  const duplicates = sitemapUrls.filter((u, idx) => sitemapUrls.indexOf(u) !== idx);

  const invalidEntries = [];
  for (const entry of xmlAudit.entries) {
    try {
      const parsed = new URL(entry.loc);
      if (parsed.origin !== SITE_ORIGIN || parsed.protocol !== 'https:') {
        invalidEntries.push(`${entry.loc} (wrong origin/protocol)`);
      }
      if (parsed.search) {
        invalidEntries.push(`${entry.loc} (contains query string)`);
      }
    } catch {
      invalidEntries.push(`${entry.loc} (malformed URL)`);
    }
    if (entry.loc.length > 2048) {
      invalidEntries.push(`${entry.loc} (exceeds 2048 chars)`);
    }
    if (entry.lastmod && !/^\d{4}-\d{2}-\d{2}$/.test(entry.lastmod)) {
      invalidEntries.push(`${entry.loc} (invalid lastmod: ${entry.lastmod})`);
    }
    if (
      entry.changefreq &&
      !['always', 'hourly', 'daily', 'weekly', 'monthly', 'yearly', 'never'].includes(entry.changefreq)
    ) {
      invalidEntries.push(`${entry.loc} (invalid changefreq: ${entry.changefreq})`);
    }
    if (entry.priority !== null && !(Number(entry.priority) >= 0 && Number(entry.priority) <= 1)) {
      invalidEntries.push(`${entry.loc} (invalid priority: ${entry.priority})`);
    }
  }

  const missingFromSitemap = Array.from(discoveredUrls.keys()).filter(u => !sitemapSet.has(u));
  const extraInSitemap = sitemapUrls.filter(u => !discoveredUrls.has(u));

  // Robots.txt checks
  const robotsTxt = fs.readFileSync(ROBOTS_PATH, 'utf8');
  const robotsParsed = parseRobotsTxt(robotsTxt);
  const hasExactSitemapRef = robotsParsed.sitemaps.includes(`${SITE_ORIGIN}/sitemap.xml`);
  const robotsBlockedUrls = Array.from(discoveredUrls.keys()).filter(u => {
    const parsed = new URL(u);
    return isBlockedByRobots(parsed.pathname + parsed.search, robotsParsed.disallows);
  });

  // Firebase.json checks
  const firebaseCfg = JSON.parse(fs.readFileSync(FIREBASE_PATH, 'utf8'));
  const sitemapHeadersCfg = (firebaseCfg?.hosting?.headers || []).find(h => h.source === '/sitemap.xml');
  const hasXmlContentTypeHeader = Boolean(
    sitemapHeadersCfg?.headers?.some(
      h =>
        String(h.key).toLowerCase() === 'content-type' &&
        String(h.value).toLowerCase().includes('application/xml')
    )
  );

  // Verify every single discovered URL for routing resolution, canonical & robots
  const wrongProductMatches = [];
  const wrongCategoryMatches = [];
  const brokenBlogSlugs = [];
  const canonicalMismatches = [];
  const accidentalNoindex = [];

  for (const [fullUrl, meta] of discoveredUrls.entries()) {
    globalThis.window.location.pathname = meta.path;
    globalThis.window.location.search = '';

    if (meta.group === 'static' && meta.path === '/') {
      const route = urlUtils.parseRouteFromPathname(meta.path);
      if (route.type !== 'home') canonicalMismatches.push({ fullUrl, reason: 'route type ' + route.type });
      seo.updateDocumentSeo({
        selectedProduct: null,
        selectedProductIndex: 0,
        activeInfoPage: null,
        selectedCategory: 'All',
        selectedMarket: 'All',
        searchQuery: '',
        onlyTopPicks: false,
        onlyWishlist: false,
        filteredCount: visibleProducts.length,
        isLoading: false,
        isKnownCategory: true
      });
    } else if (meta.group === 'static' && meta.infoSlug) {
      const route = urlUtils.parseRouteFromPathname(meta.path);
      if (route.type !== 'page' || route.slug !== meta.infoSlug) {
        canonicalMismatches.push({ fullUrl, reason: 'info route mismatch' });
      }
      seo.updateDocumentSeo({
        selectedProduct: null,
        selectedProductIndex: 0,
        activeInfoPage: meta.infoSlug,
        selectedCategory: 'All',
        selectedMarket: 'All',
        searchQuery: '',
        onlyTopPicks: false,
        onlyWishlist: false,
        filteredCount: visibleProducts.length,
        isLoading: false,
        isKnownCategory: true
      });
    } else if (meta.group === 'blog_index') {
      const route = urlUtils.parseRouteFromPathname(meta.path);
      if (route.type !== 'resources') {
        canonicalMismatches.push({ fullUrl, reason: 'resources route mismatch' });
      }
      seo.updateBlogIndexSeo();
    } else if (meta.group === 'blog_article') {
      const route = urlUtils.parseRouteFromPathname(meta.path);
      const resolvedArticle =
        route.type === 'blog' ? blogData.getBlogArticleBySlug(route.slug) : null;
      if (!resolvedArticle || resolvedArticle.slug !== meta.article.slug) {
        brokenBlogSlugs.push(fullUrl);
      }
      seo.updateBlogArticleSeo(resolvedArticle);
    } else if (meta.group === 'category') {
      const route = urlUtils.parseRouteFromPathname(meta.path);
      const resolvedCategory =
        route.type === 'category' ? urlUtils.findCategoryByUrlParam(allCategories, route.param) : null;
      if (!resolvedCategory || urlUtils.getCategoryPath(resolvedCategory) !== meta.path) {
        wrongCategoryMatches.push({ fullUrl, resolvedCategory });
      }
      seo.updateDocumentSeo({
        selectedProduct: null,
        selectedProductIndex: 0,
        activeInfoPage: null,
        selectedCategory: resolvedCategory || meta.category,
        selectedMarket: 'All',
        searchQuery: '',
        onlyTopPicks: false,
        onlyWishlist: false,
        filteredCount: meta.count,
        isLoading: false,
        isKnownCategory: Boolean(resolvedCategory)
      });
    } else if (meta.group === 'product') {
      const route = urlUtils.parseRouteFromPathname(meta.path);
      const resolvedProduct =
        route.type === 'product' ? urlUtils.findProductByUrlParam(visibleProducts, route.param) : null;
      if (resolvedProduct !== meta.product) {
        wrongProductMatches.push({
          fullUrl,
          expected: meta.product.NAME,
          actual: resolvedProduct?.NAME || null
        });
      }
      seo.updateDocumentSeo({
        selectedProduct: meta.product,
        selectedProductIndex: meta.index,
        activeInfoPage: null,
        selectedCategory: 'All',
        selectedMarket: 'All',
        searchQuery: '',
        onlyTopPicks: false,
        onlyWishlist: false,
        filteredCount: visibleProducts.length,
        isLoading: false,
        isKnownCategory: true
      });
    }

    const actualCanonical = dom.getCanonical();
    const actualRobots = dom.getMeta('name', 'robots');
    if (actualCanonical !== fullUrl) {
      canonicalMismatches.push({ fullUrl, actualCanonical });
    }
    if (actualRobots !== 'index, follow') {
      accidentalNoindex.push({ fullUrl, actualRobots });
    }
  }

  // Verify non-indexable states MUST return noindex, follow
  const noindexVerification = [];
  globalThis.window.location.pathname = '/';
  globalThis.window.location.search = '';
  seo.updateDocumentSeo({
    selectedProduct: null, selectedProductIndex: 0, activeInfoPage: null,
    selectedCategory: 'All', selectedMarket: 'All', searchQuery: 'kurti',
    onlyTopPicks: false, onlyWishlist: false, filteredCount: 10, isLoading: false, isKnownCategory: true
  });
  noindexVerification.push({ case: 'search', robots: dom.getMeta('name', 'robots') });

  seo.updateDocumentSeo({
    selectedProduct: null, selectedProductIndex: 0, activeInfoPage: null,
    selectedCategory: 'All', selectedMarket: 'All', searchQuery: '',
    onlyTopPicks: false, onlyWishlist: true, filteredCount: 2, isLoading: false, isKnownCategory: true
  });
  noindexVerification.push({ case: 'wishlist', robots: dom.getMeta('name', 'robots') });

  globalThis.window.location.search = '?category=Mobiles&store=Flipkart';
  seo.updateDocumentSeo({
    selectedProduct: null, selectedProductIndex: 0, activeInfoPage: null,
    selectedCategory: 'Mobiles', selectedMarket: 'Flipkart', searchQuery: '',
    onlyTopPicks: false, onlyWishlist: false, filteredCount: 6, isLoading: false, isKnownCategory: true
  });
  noindexVerification.push({ case: 'queryParams', robots: dom.getMeta('name', 'robots') });

  globalThis.window.location.pathname = '/unknown-nonexistent-route';
  globalThis.window.location.search = '';
  seo.updateDocumentSeo({
    selectedProduct: null, selectedProductIndex: 0, activeInfoPage: null,
    selectedCategory: 'All', selectedMarket: 'All', searchQuery: '',
    onlyTopPicks: false, onlyWishlist: false, filteredCount: visibleProducts.length, isLoading: false, isKnownCategory: true
  });
  noindexVerification.push({ case: 'unknownFallbackPath', robots: dom.getMeta('name', 'robots') });

  const counts = {
    staticPages: 1 + urlUtils.INFO_PAGE_SLUGS.length, // Homepage + 5 info pages
    categories: categoryCountMap.size,
    blogPages: 1 + blogData.BLOG_ARTICLES.length, // /resources + 8 articles
    products: Array.from(discoveredUrls.values()).filter(v => v.group === 'product').length
  };

  const report = {
    discoveredUrlCount: discoveredUrls.size,
    sitemapUrlCount: sitemapUrls.length,
    counts,
    missingFromSitemap,
    extraInSitemap,
    duplicates,
    invalidEntries,
    wrongProductMatches,
    wrongCategoryMatches,
    brokenBlogSlugs,
    canonicalMismatches,
    accidentalNoindex,
    robotsBlockedUrls,
    xmlErrors: xmlAudit.errors,
    distXmlMatchesPublic: distXmlMatches,
    hasExactSitemapRefInRobots: hasExactSitemapRef,
    hasXmlContentTypeHeader,
    noindexVerification,
    excludedCount: excludedReasons.length,
    excludedReasons
  };

  console.log(JSON.stringify(report, null, 2));

  const failed =
    missingFromSitemap.length > 0 ||
    extraInSitemap.length > 0 ||
    duplicates.length > 0 ||
    invalidEntries.length > 0 ||
    wrongProductMatches.length > 0 ||
    wrongCategoryMatches.length > 0 ||
    brokenBlogSlugs.length > 0 ||
    canonicalMismatches.length > 0 ||
    accidentalNoindex.length > 0 ||
    robotsBlockedUrls.length > 0 ||
    xmlAudit.errors.length > 0 ||
    !distXmlMatches ||
    !hasExactSitemapRef ||
    !hasXmlContentTypeHeader ||
    noindexVerification.some(item => item.robots !== 'noindex, follow');

  if (failed) {
    process.exitCode = 1;
  }
}

runAudit().catch(err => {
  console.error('Sitemap audit failed:', err);
  process.exit(1);
});
