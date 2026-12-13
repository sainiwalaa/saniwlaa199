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
      headChildren.find(e => e.tagName === 'LINK' && e.attrs.rel === 'canonical')?.attrs.href ?? null,
    getJsonLd: () => {
      const text = headChildren.find(e => e.id === 'sainiwalaa-ld-json')?.textContent;
      if (!text) return null;
      try {
        return JSON.parse(text);
      } catch {
        return null;
      }
    }
  };
}

const EXPECTED_NAMESPACE = 'http://www.sitemaps.org/schemas/sitemap/0.9';
const MAX_SITEMAP_BYTES = 50 * 1024 * 1024;
const MAX_SITEMAP_URLS = 50000;

function decodeXmlEntities(raw, errors, contextLabel) {
  if (/&(?!amp;|lt;|gt;|quot;|apos;)/.test(raw)) {
    errors.push(`Unescaped ampersand or invalid entity in ${contextLabel}: ${raw}`);
  }
  return raw
    .replace(/&apos;/g, "'")
    .replace(/&quot;/g, '"')
    .replace(/&gt;/g, '>')
    .replace(/&lt;/g, '<')
    .replace(/&amp;/g, '&');
}

function isValidW3cCalendarDate(val) {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(val);
  if (!m) return false;
  const year = Number(m[1]);
  const month = Number(m[2]);
  const day = Number(m[3]);
  const d = new Date(Date.UTC(year, month - 1, day));
  return (
    d.getUTCFullYear() === year &&
    d.getUTCMonth() + 1 === month &&
    d.getUTCDate() === day
  );
}

function validateXmlStructure(xmlText) {
  const errors = [];
  let namespace = null;
  let missingLocCount = 0;

  if (!xmlText || !xmlText.trim()) {
    errors.push('Sitemap XML is empty');
    return { errors, entries: [], namespace, missingLocCount };
  }
  if (xmlText.charCodeAt(0) === 0xfeff) {
    errors.push('UTF-8 BOM detected');
  }
  if (Buffer.byteLength(xmlText, 'utf8') > MAX_SITEMAP_BYTES) {
    errors.push('Sitemap exceeds 50 MB uncompressed limit');
  }
  if (!xmlText.startsWith('<?xml version="1.0" encoding="UTF-8"?>')) {
    errors.push('Missing or invalid XML UTF-8 declaration');
  }

  // Strip XML declaration & comments after verifying declaration
  const afterDecl = xmlText.slice('<?xml version="1.0" encoding="UTF-8"?>'.length);
  const rootMatch = /^\s*<urlset\s+xmlns="([^"]+)"\s*>([\s\S]*)<\/urlset>\s*$/.exec(afterDecl);
  if (!rootMatch) {
    errors.push('Invalid root element: expected single <urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">...</urlset> with no trailing content');
    return { errors, entries: [], namespace, missingLocCount };
  }

  namespace = rootMatch[1];
  if (namespace !== EXPECTED_NAMESPACE) {
    errors.push(`Invalid sitemap namespace "${namespace}", expected "${EXPECTED_NAMESPACE}"`);
  }

  const innerXml = rootMatch[2];
  // Ensure there is no stray non-whitespace text or non-<url> tags directly inside <urlset>
  const strippedUrlBlocks = innerXml.replace(/<url>[\s\S]*?<\/url>/g, '');
  if (strippedUrlBlocks.trim().length > 0) {
    errors.push(`Unexpected content or malformed <url> tag inside <urlset>: ${strippedUrlBlocks.trim().slice(0, 120)}`);
  }

  const urlBlocks = innerXml.match(/<url>[\s\S]*?<\/url>/g) || [];
  if (urlBlocks.length === 0) {
    errors.push('Sitemap contains 0 <url> entries');
  }
  if (urlBlocks.length > MAX_SITEMAP_URLS) {
    errors.push(`Sitemap exceeds ${MAX_SITEMAP_URLS} URL limit (${urlBlocks.length})`);
  }

  const entries = [];
  const allowedTags = new Set(['loc', 'lastmod', 'changefreq', 'priority']);

  for (let i = 0; i < urlBlocks.length; i++) {
    const block = urlBlocks[i];
    const body = block.slice('<url>'.length, -'</url>'.length);
    const childTagRegex = /<([a-zA-Z0-9:_-]+)(?:\s[^>]*)?>([\s\S]*?)<\/\1>/g;
    const seenTags = new Set();
    const fields = {};
    let remainder = body;
    let m;

    while ((m = childTagRegex.exec(body)) !== null) {
      const tagName = m[1];
      const rawVal = m[2];
      remainder = remainder.replace(m[0], '');

      if (!allowedTags.has(tagName)) {
        errors.push(`Unsupported tag <${tagName}> in <url> #${i + 1}`);
        continue;
      }
      if (seenTags.has(tagName)) {
        errors.push(`Duplicate <${tagName}> in <url> #${i + 1}`);
        continue;
      }
      if (/<[^>]+>/.test(rawVal)) {
        errors.push(`Unexpected nested markup inside <${tagName}> in <url> #${i + 1}`);
        continue;
      }
      seenTags.add(tagName);
      fields[tagName] = decodeXmlEntities(rawVal, errors, `<${tagName}> #${i + 1}`).trim();
    }

    if (remainder.trim().length > 0) {
      errors.push(`Malformed or unclosed XML inside <url> #${i + 1}: ${remainder.trim().slice(0, 80)}`);
    }

    if (!('loc' in fields) || !fields.loc) {
      missingLocCount++;
      errors.push(`<url> #${i + 1} has missing or empty <loc>`);
      continue;
    }

    entries.push({
      loc: fields.loc,
      lastmod: fields.lastmod ?? null,
      changefreq: fields.changefreq ?? null,
      priority: fields.priority ?? null
    });
  }

  return { errors, entries, namespace, missingLocCount };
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
  const keywordMap = bundleCjs('src/data/seoKeywordMap.ts', '/tmp/audit_seoKeywordMap.cjs');
  const seo = bundleCjs('src/services/seoService.ts', '/tmp/audit_seoService.cjs');

  let apiData;
  let lastFetchError;
  for (let attempt = 1; attempt <= 2; attempt++) {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 30000);
    try {
      const res = await fetch(API_URL, {
        signal: controller.signal,
        headers: { Accept: 'application/json' }
      });
      if (!res.ok) {
        throw new Error(`Google Sheets API HTTP ${res.status}`);
      }
      apiData = await res.json();
      lastFetchError = null;
      break;
    } catch (err) {
      lastFetchError = err;
      if (attempt < 2) {
        await new Promise(r => setTimeout(r, 1500));
      }
    } finally {
      clearTimeout(timeout);
    }
  }
  if (lastFetchError) {
    throw lastFetchError;
  }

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

  // 3. Blog index, Sarkari Kaam hub & articles
  const resourcesPath = urlUtils.getResourcesPath();
  discoveredUrls.set(`${SITE_ORIGIN}${resourcesPath}`, { group: 'blog_index', path: resourcesPath });

  const sarkariKaamPath = urlUtils.getSarkariKaamPath();
  discoveredUrls.set(`${SITE_ORIGIN}${sarkariKaamPath}`, { group: 'sarkari_hub', path: sarkariKaamPath });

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

  const distExists = fs.existsSync(DIST_SITEMAP_PATH);
  const distXml = distExists ? fs.readFileSync(DIST_SITEMAP_PATH, 'utf8') : '';
  const distXmlMatches = distExists && distXml === publicXml;
  const distXmlAudit = distExists ? validateXmlStructure(distXml) : { errors: ['dist/sitemap.xml missing'] };

  const sitemapUrls = xmlAudit.entries.map(e => e.loc);
  const sitemapSet = new Set(sitemapUrls);
  const duplicates = sitemapUrls.filter((u, idx) => sitemapUrls.indexOf(u) !== idx);

  const invalidEntries = [];
  for (const entry of xmlAudit.entries) {
    if (/\s/.test(entry.loc) || /[^\x20-\x7E]/.test(entry.loc)) {
      invalidEntries.push(`${entry.loc} (contains whitespace or non-ASCII characters)`);
    }
    try {
      const parsed = new URL(entry.loc);
      if (parsed.origin !== SITE_ORIGIN || parsed.protocol !== 'https:') {
        invalidEntries.push(`${entry.loc} (wrong origin/protocol)`);
      }
      if (parsed.search || parsed.hash) {
        invalidEntries.push(`${entry.loc} (contains query string or hash)`);
      }
    } catch {
      invalidEntries.push(`${entry.loc} (malformed URL)`);
    }
    if (entry.loc.length > 2048) {
      invalidEntries.push(`${entry.loc} (exceeds 2048 chars)`);
    }
    if (entry.lastmod !== null && !isValidW3cCalendarDate(entry.lastmod)) {
      invalidEntries.push(`${entry.loc} (invalid lastmod: ${entry.lastmod})`);
    }
    if (
      entry.changefreq &&
      !['always', 'hourly', 'daily', 'weekly', 'monthly', 'yearly', 'never'].includes(entry.changefreq)
    ) {
      invalidEntries.push(`${entry.loc} (invalid changefreq: ${entry.changefreq})`);
    }
    if (entry.priority !== null && (Number.isNaN(Number(entry.priority)) || !(Number(entry.priority) >= 0 && Number(entry.priority) <= 1))) {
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

  // Firebase.json checks (Hosting security, caching, headers & SPA rewrites)
  const firebaseCfg = JSON.parse(fs.readFileSync(FIREBASE_PATH, 'utf8'));
  const headerRules = firebaseCfg?.hosting?.headers || [];
  const getHeaderMap = (sourcePattern) => {
    const rule = headerRules.find(h => h.source === sourcePattern);
    const map = new Map();
    for (const h of rule?.headers || []) {
      map.set(String(h.key).toLowerCase(), String(h.value));
    }
    return map;
  };
  const globalHeaders = getHeaderMap('**');
  const assetsHeaders = getHeaderMap('/assets/**');
  const sitemapHeaders = getHeaderMap('/sitemap.xml');
  const robotsHeaders = getHeaderMap('/robots.txt');

  const hasXmlContentTypeHeader = (sitemapHeaders.get('content-type') || '').toLowerCase().includes('application/xml');
  const hasRobotsTextHeader = (robotsHeaders.get('content-type') || '').toLowerCase().includes('text/plain');
  const hasImmutableAssetsCache = (assetsHeaders.get('cache-control') || '').includes('immutable');
  const hasHtmlRevalidateCache = (globalHeaders.get('cache-control') || '').includes('max-age=0');
  const hasHostingSecurityHeaders =
    globalHeaders.get('x-content-type-options') === 'nosniff' &&
    Boolean(globalHeaders.get('x-frame-options')) &&
    Boolean(globalHeaders.get('referrer-policy')) &&
    Boolean(globalHeaders.get('permissions-policy')) &&
    Boolean(globalHeaders.get('content-security-policy-report-only'));
  const hasSpaRewrite = Boolean(
    (firebaseCfg?.hosting?.rewrites || []).find(r => r.source === '**' && r.destination === '/index.html')
  );
  const hasTrailingSlashNormalized = firebaseCfg?.hosting?.trailingSlash === false;
  const globalRuleIndex = headerRules.findIndex(h => h.source === '**');
  const assetsRuleIndex = headerRules.findIndex(h => h.source === '/assets/**');
  const sitemapRuleIndex = headerRules.findIndex(h => h.source === '/sitemap.xml');
  const robotsRuleIndex = headerRules.findIndex(h => h.source === '/robots.txt');
  const hasValidHeaderPrecedence =
    globalRuleIndex === 0 &&
    assetsRuleIndex > globalRuleIndex &&
    sitemapRuleIndex > globalRuleIndex &&
    robotsRuleIndex > globalRuleIndex;

  // Verify every single discovered URL for routing resolution, canonical, robots, duplicate meta & JSON-LD
  const wrongProductMatches = [];
  const wrongCategoryMatches = [];
  const brokenBlogSlugs = [];
  const canonicalMismatches = [];
  const accidentalNoindex = [];
  const structuredDataErrors = [];
  const titleUrlMap = new Map();
  const descUrlMap = new Map();

  for (const [fullUrl, meta] of discoveredUrls.entries()) {
    globalThis.window.location.pathname = meta.path;
    globalThis.window.location.search = '';

    if (meta.group === 'static' && meta.path === '/') {
      const route = urlUtils.parseRouteFromPathname(meta.path);
      if (route.type !== 'home') canonicalMismatches.push({ fullUrl, reason: 'route type ' + route.type });
      seo.updateDocumentSeo({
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
        allProducts: visibleProducts,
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
    } else if (meta.group === 'sarkari_hub') {
      const route = urlUtils.parseRouteFromPathname(meta.path);
      if (route.type !== 'sarkari-kaam') {
        canonicalMismatches.push({ fullUrl, reason: 'sarkari-kaam route mismatch' });
      }
      seo.updateSarkariKaamHubSeo();
    } else if (meta.group === 'blog_article') {
      const route = urlUtils.parseRouteFromPathname(meta.path);
      const resolvedArticle =
        route.type === 'blog' ? blogData.getBlogArticleBySlug(route.slug) : null;
      if (!resolvedArticle || resolvedArticle.slug !== meta.article.slug) {
        brokenBlogSlugs.push(fullUrl);
      } else {
        const assetPath = path.resolve(process.cwd(), 'public', resolvedArticle.image.replace(/^\//, ''));
        if (!fs.existsSync(assetPath)) {
          brokenBlogSlugs.push(`${fullUrl} (missing asset ${resolvedArticle.image})`);
        }
        for (const rel of resolvedArticle.relatedSlugs || []) {
          if (!blogData.getBlogArticleBySlug(rel)) {
            brokenBlogSlugs.push(`${fullUrl} (broken relatedSlug: ${rel})`);
          }
        }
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
        allProducts: visibleProducts,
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
        allProducts: visibleProducts,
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
    const actualTitle = (globalThis.document.title || '').trim();
    const actualDesc = (dom.getMeta('name', 'description') || '').trim();
    const actualKeywords = (dom.getMeta('name', 'keywords') || '').trim();
    const jsonLd = dom.getJsonLd();

    if (meta.group === 'blog_index' || meta.group === 'sarkari_hub' || meta.group === 'blog_article') {
      if (!actualKeywords) {
        structuredDataErrors.push({ fullUrl, error: 'Missing meta keywords on blog route' });
      } else {
        const kwTokens = actualKeywords.split(',').map(k => k.trim().toLowerCase()).filter(Boolean);
        if (new Set(kwTokens).size !== kwTokens.length) {
          structuredDataErrors.push({ fullUrl, error: 'Duplicate meta keywords detected' });
        }
      }
    }

    if (actualCanonical !== fullUrl) {
      canonicalMismatches.push({ fullUrl, actualCanonical });
    }
    if (actualRobots !== 'index, follow') {
      accidentalNoindex.push({ fullUrl, actualRobots });
    }
    if (!actualTitle) {
      structuredDataErrors.push({ fullUrl, error: 'Missing document title' });
    } else {
      const list = titleUrlMap.get(actualTitle) || [];
      list.push(fullUrl);
      titleUrlMap.set(actualTitle, list);
    }
    if (!actualDesc) {
      structuredDataErrors.push({ fullUrl, error: 'Missing meta description' });
    } else {
      const list = descUrlMap.get(actualDesc) || [];
      list.push(fullUrl);
      descUrlMap.set(actualDesc, list);
    }

    const graph = Array.isArray(jsonLd?.['@graph']) ? jsonLd['@graph'] : null;
    if (!graph || graph.length === 0) {
      structuredDataErrors.push({ fullUrl, error: 'Missing or invalid JSON-LD @graph' });
    } else {
      for (const node of graph) {
        if (node['@type'] === 'Product') {
          if (!node.offers && !node.review && !node.aggregateRating) {
            structuredDataErrors.push({
              fullUrl,
              error: 'Product schema missing offers/review/aggregateRating'
            });
          }
          if (node.offers && (typeof node.offers.price !== 'number' || !node.offers.priceCurrency)) {
            structuredDataErrors.push({ fullUrl, error: 'Product Offer missing numeric price or currency' });
          }
        } else if (node['@type'] === 'Article') {
          if (!node.headline || !node.datePublished || !node.author || !node.publisher) {
            structuredDataErrors.push({ fullUrl, error: 'Article schema missing required fields' });
          }
        } else if (node['@type'] === 'BreadcrumbList') {
          const items = node.itemListElement || [];
          if (!Array.isArray(items) || items.length === 0 || items.some(it => !it.name || !it.item)) {
            structuredDataErrors.push({ fullUrl, error: 'BreadcrumbList has invalid ListItem' });
          }
        }
      }
    }
  }

  const duplicateTitles = Array.from(titleUrlMap.entries())
    .filter(([, urls]) => urls.length > 1)
    .map(([title, urls]) => ({ title, urls }));
  const duplicateDescriptions = Array.from(descUrlMap.entries())
    .filter(([, urls]) => urls.length > 1)
    .map(([description, urls]) => ({ description, urls }));

  // Verify deep-linked routes remain indexable with self-referencing canonical during initial loading
  const deepLinkLoadingCheck = [];
  const sampleProductMeta = Array.from(discoveredUrls.entries()).find(([, m]) => m.group === 'product');
  const sampleCategoryMeta = Array.from(discoveredUrls.entries()).find(([, m]) => m.group === 'category');
  for (const sample of [sampleProductMeta, sampleCategoryMeta].filter(Boolean)) {
    const [fullUrl, meta] = sample;
    globalThis.window.location.pathname = meta.path;
    globalThis.window.location.search = '';
    seo.updateDocumentSeo({
      selectedProduct: null,
      selectedProductIndex: 0,
      allProducts: visibleProducts,
      activeInfoPage: null,
      selectedCategory: 'All',
      selectedMarket: 'All',
      searchQuery: '',
      onlyTopPicks: false,
      onlyWishlist: false,
      filteredCount: 0,
      isLoading: true,
      isKnownCategory: true
    });
    deepLinkLoadingCheck.push({
      fullUrl,
      robots: dom.getMeta('name', 'robots'),
      canonical: dom.getCanonical()
    });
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
    blogPages: 2 + blogData.BLOG_ARTICLES.length, // /resources + /sarkari-kaam + articles
    products: Array.from(discoveredUrls.values()).filter(v => v.group === 'product').length
  };

  const keywordGroupCoverage = keywordMap.getKeywordGroupCoverageSummary(blogData.BLOG_ARTICLES);
  const uncoveredKeywordGroups = keywordGroupCoverage.filter(g => g.matchedArticleCount === 0);

  const xmlValid = xmlAudit.errors.length === 0 && distXmlAudit.errors.length === 0;
  const failed =
    missingFromSitemap.length > 0 ||
    extraInSitemap.length > 0 ||
    duplicates.length > 0 ||
    invalidEntries.length > 0 ||
    xmlAudit.missingLocCount > 0 ||
    wrongProductMatches.length > 0 ||
    wrongCategoryMatches.length > 0 ||
    brokenBlogSlugs.length > 0 ||
    canonicalMismatches.length > 0 ||
    accidentalNoindex.length > 0 ||
    structuredDataErrors.length > 0 ||
    duplicateTitles.length > 0 ||
    duplicateDescriptions.length > 0 ||
    uncoveredKeywordGroups.length > 0 ||
    deepLinkLoadingCheck.some(item => item.robots !== 'index, follow' || item.canonical !== item.fullUrl) ||
    robotsBlockedUrls.length > 0 ||
    !xmlValid ||
    !distXmlMatches ||
    !hasExactSitemapRef ||
    !hasXmlContentTypeHeader ||
    !hasRobotsTextHeader ||
    !hasImmutableAssetsCache ||
    !hasHtmlRevalidateCache ||
    !hasHostingSecurityHeaders ||
    !hasSpaRewrite ||
    !hasTrailingSlashNormalized ||
    !hasValidHeaderPrecedence ||
    sitemapUrls.length === 0 ||
    noindexVerification.some(item => item.robots !== 'noindex, follow');

  const statusLabel = failed ? 'FAIL' : 'PASS';
  const publicBytes = Buffer.byteLength(publicXml, 'utf8');
  const distBytes = distExists ? Buffer.byteLength(distXml, 'utf8') : 0;

  console.log('=== SAINIWALAA SITEMAP AUDIT REPORT ===');
  console.log(`XML validation result          : ${xmlValid ? 'VALID' : 'INVALID'}`);
  console.log(`Sitemap namespace              : ${xmlAudit.namespace || 'MISSING'}`);
  console.log(`Total URL count                : ${sitemapUrls.length}`);
  console.log(`Duplicate URL count            : ${duplicates.length}`);
  console.log(`Invalid URL count              : ${invalidEntries.length + extraInSitemap.length}`);
  console.log(`Missing route count            : ${missingFromSitemap.length}`);
  console.log(`Missing loc count              : ${xmlAudit.missingLocCount}`);
  console.log(
    `Public vs dist comparison      : ${distXmlMatches ? `MATCH (${publicBytes} bytes)` : `MISMATCH (public=${publicBytes} bytes, dist=${distExists ? distBytes + ' bytes' : 'MISSING'})`}`
  );
  console.log(`Final status                   : ${statusLabel}`);
  console.log('=======================================');

  const report = {
    status: statusLabel,
    xmlValidationResult: xmlValid ? 'VALID' : 'INVALID',
    sitemapNamespace: xmlAudit.namespace,
    discoveredUrlCount: discoveredUrls.size,
    sitemapUrlCount: sitemapUrls.length,
    duplicateUrlCount: duplicates.length,
    invalidUrlCount: invalidEntries.length + extraInSitemap.length,
    missingRouteCount: missingFromSitemap.length,
    missingLocCount: xmlAudit.missingLocCount,
    publicBytes,
    distBytes,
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
    structuredDataErrors,
    duplicateTitleCount: duplicateTitles.length,
    duplicateDescriptionCount: duplicateDescriptions.length,
    duplicateTitles,
    duplicateDescriptions,
    deepLinkLoadingCheck,
    robotsBlockedUrls,
    xmlErrors: xmlAudit.errors,
    distXmlErrors: distXmlAudit.errors,
    distXmlMatchesPublic: distXmlMatches,
    hasExactSitemapRefInRobots: hasExactSitemapRef,
    hasXmlContentTypeHeader,
    hasRobotsTextHeader,
    hasImmutableAssetsCache,
    hasHtmlRevalidateCache,
    hasHostingSecurityHeaders,
    hasSpaRewrite,
    hasTrailingSlashNormalized,
    hasValidHeaderPrecedence,
    noindexVerification,
    keywordGroupCoverage,
    excludedCount: excludedReasons.length,
    excludedReasons
  };

  console.log(JSON.stringify(report, null, 2));

  if (failed) {
    process.exitCode = 1;
  }
}

runAudit().catch(err => {
  console.error('Sitemap audit failed:', err);
  process.exit(1);
});
