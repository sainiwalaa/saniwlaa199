import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { pathToFileURL } from 'node:url';
import {
  createAtomicSnapshot,
  readSnapshot,
  SNAPSHOT_PATH
} from './lib/catalogSnapshot.mjs';

const require = createRequire(import.meta.url);
const esbuild = require('esbuild');

const SITE_ORIGIN = 'https://sainiwalaa-deals-27762.web.app';
const PUBLIC_SITEMAP_PATH = path.resolve(process.cwd(), 'public', 'sitemap.xml');
const DIST_SITEMAP_PATH = path.resolve(process.cwd(), 'dist', 'sitemap.xml');
const DIST_DIR = path.resolve(process.cwd(), 'dist');
const ROBOTS_PATH = path.resolve(process.cwd(), 'public', 'robots.txt');
const FIREBASE_PATH = path.resolve(process.cwd(), 'firebase.json');
const PUBLIC_BING_AUTH_PATH = path.resolve(process.cwd(), 'public', 'BingSiteAuth.xml');
const DIST_BING_AUTH_PATH = path.resolve(process.cwd(), 'dist', 'BingSiteAuth.xml');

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

function decodeEntitiesSimple(val) {
  return String(val || '')
    .replace(/&quot;/g, '"')
    .replace(/&#x27;|&#39;/g, "'")
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&amp;/g, '&');
}

const COMMUNITY_POST_ID_REGEX = /^[a-zA-Z0-9_-]{2,120}$/;

export function classifyCommunitySnapshotPath({ filePath, distDir, urlUtils }) {
  const resolvedDist = path.resolve(distDir);
  const resolvedFile = path.resolve(filePath);
  const rel = path.relative(resolvedDist, resolvedFile).replace(/\\/g, '/');

  if (!rel.endsWith('.html') || rel.startsWith('..') || path.isAbsolute(rel)) {
    return { isCommunitySnapshot: false };
  }
  if (!rel.startsWith('community/@') && !rel.startsWith('community/post/')) {
    return { isCommunitySnapshot: false };
  }

  const candidatePath = `/${rel.slice(0, -'.html'.length)}`;
  const parsed = urlUtils.parseRouteFromPathname(candidatePath);
  if (!parsed || parsed.type !== 'community') {
    return { isCommunitySnapshot: false };
  }

  if (parsed.subRoute.kind === 'profile') {
    const username = parsed.subRoute.username;
    const expectedRel = `community/@${username}.html`;
    if (rel !== expectedRel) {
      return { isCommunitySnapshot: false };
    }
    const routePath = urlUtils.getCommunityProfilePath(username);
    return {
      isCommunitySnapshot: true,
      kind: 'profile',
      relativePath: rel,
      routePath,
      canonicalPath: routePath,
      allowedRobots: ['index, follow', 'noindex, follow']
    };
  }

  if (parsed.subRoute.kind === 'post') {
    const postId = parsed.subRoute.postId;
    const expectedRel = `community/post/${postId}.html`;
    if (!COMMUNITY_POST_ID_REGEX.test(postId) || rel !== expectedRel) {
      return { isCommunitySnapshot: false };
    }
    return {
      isCommunitySnapshot: true,
      kind: 'post',
      relativePath: rel,
      routePath: `/community/post/${postId}`,
      canonicalPath: urlUtils.getCommunityPostPath(postId),
      allowedRobots: ['index, follow']
    };
  }

  return { isCommunitySnapshot: false };
}

export function validateCommunitySnapshotHtml({ html, snapshotRoute, siteOrigin = SITE_ORIGIN }) {
  const fullUrl = `${siteOrigin}${snapshotRoute.canonicalPath}`;
  const errors = [];

  if (!html || !String(html).trim()) {
    errors.push({ fullUrl, error: `Empty pre-rendered Community snapshot HTML: ${snapshotRoute.relativePath}` });
    return errors;
  }

  if (/\b_ROW\b/.test(html)) {
    errors.push({ fullUrl, error: 'Raw _ROW identifier leaked into pre-rendered Community snapshot HTML' });
  }
  if (!/<link\b[^>]*rel=["']stylesheet["'][^>]*href=["']\/assets\/index-[^"']+\.css["'][^>]*>/i.test(html)) {
    errors.push({ fullUrl, error: 'Missing main /assets/index-*.css stylesheet <link> in Community snapshot HTML' });
  }
  if (!/<link\b[^>]*rel=["']stylesheet["'][^>]*href=["']\/assets\/CommunityWorkspace-[^"']+\.css["'][^>]*>/i.test(html)) {
    errors.push({ fullUrl, error: 'Missing /assets/CommunityWorkspace-*.css stylesheet <link> in Community snapshot HTML' });
  }
  if (!/<script\b[^>]*type=["']module["'][^>]*src=["']\/assets\/index-[^"']+\.js["'][^>]*>/i.test(html)) {
    errors.push({ fullUrl, error: 'Missing main /assets/index-*.js module <script> in Community snapshot HTML' });
  }

  const rootMatch = /<div\s+id="root"\s+data-ssr-path="([^"]*)"[^>]*>([\s\S]*?)<\/div>\s*(?:<script|<\/body>)/i.exec(
    html
  );
  if (!rootMatch || rootMatch[1] !== snapshotRoute.routePath || !rootMatch[2].trim()) {
    errors.push({ fullUrl, error: 'Empty #root or mismatched data-ssr-path in Community snapshot HTML' });
  }

  const titleMatch = /<title>([\s\S]*?)<\/title>/i.exec(html);
  const htmlTitle = titleMatch ? decodeEntitiesSimple(titleMatch[1]).trim() : '';
  if (!htmlTitle) {
    errors.push({ fullUrl, error: 'Missing <title> in Community snapshot HTML' });
  } else if (htmlTitle.length > 70) {
    errors.push({ fullUrl, error: `Community snapshot <title> exceeds 70 chars (${htmlTitle.length})` });
  }

  const descMatch = /<meta\s+name="description"\s+content="([^"]*)"/i.exec(html);
  if (!descMatch) {
    errors.push({ fullUrl, error: 'Missing meta description in Community snapshot HTML' });
  } else {
    const htmlDesc = decodeEntitiesSimple(descMatch[1]).trim();
    if (htmlDesc.length > 160) {
      errors.push({ fullUrl, error: `Community snapshot meta description exceeds 160 chars (${htmlDesc.length})` });
    }
  }

  const robotsMatch = /<meta\s+name="robots"\s+content="([^"]*)"/i.exec(html);
  const htmlRobots = robotsMatch ? robotsMatch[1].trim() : '';
  if (!snapshotRoute.allowedRobots.includes(htmlRobots)) {
    errors.push({ fullUrl, error: `Unexpected robots meta in Community snapshot HTML: ${htmlRobots}` });
  }

  const canonicalMatch = /<link\s+rel="canonical"\s+href="([^"]*)"/i.exec(html);
  const htmlCanonical = canonicalMatch ? canonicalMatch[1].trim() : '';
  if (htmlCanonical !== fullUrl) {
    errors.push({ fullUrl, error: `Canonical mismatch in Community snapshot HTML: ${htmlCanonical}` });
  }

  const jsonLdMatch = /<script\s+id="sainiwalaa-ld-json"\s+type="application\/ld\+json">([\s\S]*?)<\/script>/i.exec(
    html
  );
  if (!jsonLdMatch) {
    errors.push({ fullUrl, error: 'Missing JSON-LD script in Community snapshot HTML' });
  } else {
    try {
      const parsedLd = JSON.parse(jsonLdMatch[1]);
      const graph = Array.isArray(parsedLd?.['@graph']) ? parsedLd['@graph'] : [];
      if (graph.length === 0) {
        errors.push({ fullUrl, error: 'Empty JSON-LD @graph in Community snapshot HTML' });
      }
    } catch {
      errors.push({ fullUrl, error: 'Malformed JSON-LD in Community snapshot HTML' });
    }
  }

  return errors;
}

async function runAudit() {
  const dom = createMockDom();
  const urlUtils = bundleCjs('src/utils/urlUtils.ts', '/tmp/audit_urlUtils.cjs');
  const prodUtils = bundleCjs('src/utils/productUtils.ts', '/tmp/audit_prodUtils.cjs');
  const ranking = bundleCjs('src/services/rankingService.ts', '/tmp/audit_ranking.cjs');
  const blogData = bundleCjs('src/data/blogData.ts', '/tmp/audit_blogData.cjs');
  const keywordMap = bundleCjs('src/data/seoKeywordMap.ts', '/tmp/audit_seoKeywordMap.cjs');
  const seo = bundleCjs('src/services/seoService.ts', '/tmp/audit_seoService.cjs');
  const communitySeo = bundleCjs('src/services/communitySeoService.ts', '/tmp/audit_communitySeo.cjs');

  const snapshot = fs.existsSync(SNAPSHOT_PATH)
    ? readSnapshot()
    : await createAtomicSnapshot();
  const apiData = snapshot.apiData;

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

  // 3b. Community hub
  const communityPath = urlUtils.getCommunityPath();
  discoveredUrls.set(`${SITE_ORIGIN}${communityPath}`, { group: 'community', path: communityPath });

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
  const sitemapRefCount = robotsParsed.sitemaps.filter(s => s === `${SITE_ORIGIN}/sitemap.xml`).length;
  const hasExactSitemapRef = sitemapRefCount === 1 && robotsParsed.sitemaps.length === 1;
  const robotsBlockedUrls = Array.from(discoveredUrls.keys()).filter(u => {
    const parsed = new URL(u);
    return isBlockedByRobots(parsed.pathname + parsed.search, robotsParsed.disallows);
  });

  // BingSiteAuth.xml verification checks
  const expectedBingXmlRegex =
    /^<\?xml\s+version="1\.0"\?>\s*<users>\s*<user>0B77DD350BBFD7A00846D04A244AFFA6<\/user>\s*<\/users>\s*$/;
  const publicBingExists = fs.existsSync(PUBLIC_BING_AUTH_PATH);
  const distBingExists = fs.existsSync(DIST_BING_AUTH_PATH);
  const publicBingXml = publicBingExists ? fs.readFileSync(PUBLIC_BING_AUTH_PATH, 'utf8') : '';
  const distBingXml = distBingExists ? fs.readFileSync(DIST_BING_AUTH_PATH, 'utf8') : '';
  const bingAuthXmlValid =
    publicBingExists &&
    distBingExists &&
    publicBingXml === distBingXml &&
    expectedBingXmlRegex.test(publicBingXml);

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
  const bingAuthHeaders = getHeaderMap('/BingSiteAuth.xml');

  const hasXmlContentTypeHeader = (sitemapHeaders.get('content-type') || '').toLowerCase().includes('application/xml');
  const hasBingXmlContentTypeHeader = (bingAuthHeaders.get('content-type') || '').toLowerCase().includes('application/xml');
  const hasRobotsTextHeader = (robotsHeaders.get('content-type') || '').toLowerCase().includes('text/plain');
  const hasImmutableAssetsCache = (assetsHeaders.get('cache-control') || '').includes('immutable');
  const hasHtmlRevalidateCache = (globalHeaders.get('cache-control') || '').includes('max-age=0');
  const hasHostingSecurityHeaders =
    globalHeaders.get('x-content-type-options') === 'nosniff' &&
    Boolean(globalHeaders.get('x-frame-options')) &&
    Boolean(globalHeaders.get('referrer-policy')) &&
    Boolean(globalHeaders.get('permissions-policy')) &&
    Boolean(globalHeaders.get('content-security-policy-report-only'));
  const rewrites = firebaseCfg?.hosting?.rewrites || [];
  const noCatchAllSpaRewrite = !rewrites.some(
    r => (r.source === '**' && r.destination === '/index.html') || r.source === '/community/**'
  );
  const hasScopedCommunityRewrites =
    rewrites.some(r => r.source === '/community/@*' && r.destination === '/community-profile-shell.html') &&
    rewrites.some(r => r.source === '/community/post/*' && r.destination === '/community-post-shell.html');
  const hasSitemapCaseRedirect = Boolean(
    (firebaseCfg?.hosting?.redirects || []).find(
      r => r.source === '/Sitemap.xml' && r.destination === '/sitemap.xml' && Number(r.type) === 301
    )
  );
  const hasTrailingSlashNormalized = firebaseCfg?.hosting?.trailingSlash === false;
  const hasCleanUrlsEnabled = firebaseCfg?.hosting?.cleanUrls === true;
  const globalRuleIndex = headerRules.findIndex(h => h.source === '**');
  const assetsRuleIndex = headerRules.findIndex(h => h.source === '/assets/**');
  const sitemapRuleIndex = headerRules.findIndex(h => h.source === '/sitemap.xml');
  const robotsRuleIndex = headerRules.findIndex(h => h.source === '/robots.txt');
  const bingAuthRuleIndex = headerRules.findIndex(h => h.source === '/BingSiteAuth.xml');
  const hasValidHeaderPrecedence =
    globalRuleIndex === 0 &&
    assetsRuleIndex > globalRuleIndex &&
    sitemapRuleIndex > globalRuleIndex &&
    robotsRuleIndex > globalRuleIndex &&
    bingAuthRuleIndex > globalRuleIndex;

  // Verify self-hosted brand PNG assets exist and match in public/ and dist/
  const brandAssetNames = ['logo-512.png', 'og-deals-banner.png'];
  const missingBrandAssets = [];
  for (const name of brandAssetNames) {
    const pubPath = path.resolve(process.cwd(), 'public', name);
    const distPath = path.resolve(DIST_DIR, name);
    if (!fs.existsSync(pubPath) || !fs.existsSync(distPath)) {
      missingBrandAssets.push(name);
    } else if (!fs.readFileSync(pubPath).equals(fs.readFileSync(distPath))) {
      missingBrandAssets.push(`${name} (dist mismatch)`);
    }
  }

  // Verify sitemap does not emit bulk identical fabricated <lastmod> dates across non-blog routes
  const nonBlogEntriesWithLastmod = xmlAudit.entries.filter(e => {
    const u = discoveredUrls.get(e.loc);
    return u && u.group !== 'blog_index' && u.group !== 'sarkari_hub' && u.group !== 'blog_article' && e.lastmod !== null;
  });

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
    } else if (meta.group === 'community') {
      const route = urlUtils.parseRouteFromPathname(meta.path);
      if (route.type !== 'community' || route.subRoute.kind !== 'hub') {
        canonicalMismatches.push({ fullUrl, reason: 'community route mismatch' });
      }
      communitySeo.updateCommunityHubSeo();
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
        if (node['@type'] === 'Organization') {
          if (!Array.isArray(node.sameAs) || node.sameAs.length === 0) {
            structuredDataErrors.push({ fullUrl, error: 'Organization schema missing sameAs' });
          }
          if (!String(node?.logo?.url || '').endsWith('/logo-512.png')) {
            structuredDataErrors.push({ fullUrl, error: 'Organization logo must reference /logo-512.png' });
          }
        } else if (node['@type'] === 'WebSite') {
          if (!node.potentialAction || node.potentialAction['@type'] !== 'SearchAction') {
            structuredDataErrors.push({ fullUrl, error: 'WebSite schema missing SearchAction' });
          }
        } else if (node['@type'] === 'CollectionPage' && meta.group === 'category') {
          if (!node.mainEntity || node.mainEntity['@type'] !== 'ItemList' || !(node.mainEntity.itemListElement?.length > 0)) {
            structuredDataErrors.push({ fullUrl, error: 'Category CollectionPage missing ItemList mainEntity' });
          }
        } else if (node['@type'] === 'Product') {
          if (!node.offers && !node.review && !node.aggregateRating) {
            structuredDataErrors.push({
              fullUrl,
              error: 'Product schema missing offers/review/aggregateRating'
            });
          }
          if (node.offers && (typeof node.offers.price !== 'number' || !node.offers.priceCurrency)) {
            structuredDataErrors.push({ fullUrl, error: 'Product Offer missing numeric price or currency' });
          }
          if (node.offers && !['https://schema.org/InStock', 'https://schema.org/OutOfStock'].includes(node.offers.availability)) {
            structuredDataErrors.push({ fullUrl, error: 'Product Offer missing valid availability' });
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
    onlyTopPicks: false, onlyWishlist: false, filteredCount: visibleProducts.length,
    isLoading: false, isKnownCategory: true, isNotFound: true
  });
  noindexVerification.push({ case: 'unknownFallbackPath', robots: dom.getMeta('name', 'robots'), canonical: dom.getCanonical() });

  const counts = {
    staticPages: 1 + urlUtils.INFO_PAGE_SLUGS.length, // Homepage + 5 info pages
    categories: categoryCountMap.size,
    blogPages: 2 + blogData.BLOG_ARTICLES.length, // /resources + /sarkari-kaam + articles
    communityPages: 1, // /community
    products: Array.from(discoveredUrls.values()).filter(v => v.group === 'product').length
  };

  const keywordGroupCoverage = keywordMap.getKeywordGroupCoverageSummary(blogData.BLOG_ARTICLES);
  const uncoveredKeywordGroups = keywordGroupCoverage.filter(g => g.matchedArticleCount === 0);

  // Verify pre-rendered dist/*.html files (1:1 parity, SEO tags, title lengths, img alt, H1 parity, JSON-LD, no _ROW leak, no fake rating)
  const prerenderErrors = [];
  const prerenderTitles = new Map();
  const prerenderDescriptions = new Map();
  const expectedHtmlPaths = new Set();
  const titleLengthRecords = [];
  const titlesOver70 = [];
  const descOver160 = [];
  const shortProductDescs = [];
  const blogFaqIssues = [];
  const internalLinkIssues = [];
  const imgAltIssues = [];
  const productH1Mismatches = [];
  let maxProductHtmlBytes = 0;
  let totalImgTagsChecked = 0;
  let missingAltAttrCount = 0;
  let emptyAltAttrCount = 0;

  const BING_REPORTED_TITLE_PATHS = new Set([
    '/category/kitchen-appliances',
    '/product/designer-womens-rayon-solid-v-neck-straight-embroidered-kurt--31_DesignerWomen_B03Y7mvR5',
    '/product/anushansa-printed-pure-cotton-straight-kurta-for-women-black--45_anushansaPrint_inrIp3C1G',
    '/product/amazon-brand-myx-women-cotton-printed-a-line-short-kurti-ava--37_AmazonBrand_B01h6DgfL',
    '/product/women-cotton-regular-fit-geometric-print-hip-length-3-4th-sl--38_WomenCottonRe_B0hXYkk9E'
  ]);
  const bingTargetUrlsCheck = [];

  for (const [fullUrl, meta] of discoveredUrls.entries()) {
    const htmlFile =
      meta.path === '/'
        ? path.join(DIST_DIR, 'index.html')
        : path.join(DIST_DIR, `${meta.path.replace(/^\/+/, '')}.html`);
    expectedHtmlPaths.add(path.resolve(htmlFile));

    if (!fs.existsSync(htmlFile)) {
      prerenderErrors.push({ fullUrl, error: `Missing pre-rendered HTML file: ${htmlFile}` });
      continue;
    }

    const html = fs.readFileSync(htmlFile, 'utf8');
    if (/\b_ROW\b/.test(html)) {
      prerenderErrors.push({ fullUrl, error: 'Raw _ROW identifier leaked into pre-rendered HTML' });
    }
    if (html.includes('लोड हो रहा है...')) {
      prerenderErrors.push({ fullUrl, error: 'Blog suspense loading fallback rendered in static HTML' });
    }
    if (!/<link\b[^>]*rel=["']stylesheet["'][^>]*href=["']\/assets\/index-[^"']+\.css["'][^>]*>/i.test(html)) {
      prerenderErrors.push({ fullUrl, error: 'Missing main /assets/index-*.css stylesheet <link> in HTML' });
    }
    if (!/<link\b[^>]*href=["']https:\/\/fonts\.googleapis\.com\/css2[^"']+["'][^>]*>/i.test(html)) {
      prerenderErrors.push({ fullUrl, error: 'Missing Google Fonts stylesheet <link> in HTML' });
    }
    if (!/<script\b[^>]*type=["']module["'][^>]*src=["']\/assets\/index-[^"']+\.js["'][^>]*>/i.test(html)) {
      prerenderErrors.push({ fullUrl, error: 'Missing main /assets/index-*.js module <script> in HTML' });
    }
    if (
      (meta.group === 'blog_index' || meta.group === 'sarkari_hub' || meta.group === 'blog_article') &&
      !/<link\b[^>]*rel=["']stylesheet["'][^>]*href=["']\/assets\/BlogLayoutShell-[^"']+\.css["'][^>]*>/i.test(html)
    ) {
      prerenderErrors.push({ fullUrl, error: 'Missing /assets/BlogLayoutShell-*.css stylesheet <link> on blog route' });
    }
    if (
      meta.group === 'community' &&
      !/<link\b[^>]*rel=["']stylesheet["'][^>]*href=["']\/assets\/CommunityWorkspace-[^"']+\.css["'][^>]*>/i.test(html)
    ) {
      prerenderErrors.push({ fullUrl, error: 'Missing /assets/CommunityWorkspace-*.css stylesheet <link> on community route' });
    }

    const rootMatch = /<div\s+id="root"\s+data-ssr-path="([^"]*)"[^>]*>([\s\S]*?)<\/div>\s*(?:<script|<\/body>)/i.exec(
      html
    );
    if (!rootMatch || rootMatch[1] !== meta.path || !rootMatch[2].trim()) {
      prerenderErrors.push({ fullUrl, error: 'Empty #root or mismatched data-ssr-path' });
    }

    const h1Match = /<h1\b[^>]*>([\s\S]*?)<\/h1>/i.exec(html);
    if (!h1Match) {
      prerenderErrors.push({ fullUrl, error: 'Missing <h1> heading in pre-rendered HTML' });
    } else if (meta.group === 'product') {
      const renderedH1 = decodeEntitiesSimple(
        h1Match[1].replace(/<!--[\s\S]*?-->/g, '').replace(/<[^>]+>/g, '')
      )
        .replace(/\s+/g, ' ')
        .trim();
      const expectedName = String(meta.product?.NAME || '').replace(/\s+/g, ' ').trim();
      if (renderedH1 !== expectedName) {
        productH1Mismatches.push({ fullUrl, expectedName, renderedH1 });
      }
    }

    if (!/<a\b[^>]*href="\//i.test(html)) {
      prerenderErrors.push({ fullUrl, error: 'Missing internal <a href="/..."> links in HTML' });
    }

    // Audit every <img> tag, distinguishing missing alt attribute from empty alt=""
    const imgTags = html.match(/<img\b[^>]*>/gi) || [];
    for (const imgTag of imgTags) {
      totalImgTagsChecked++;
      const altMatch = /\balt\s*=\s*(?:"([^"]*)"|'([^']*)')/i.exec(imgTag);
      if (!altMatch) {
        missingAltAttrCount++;
        imgAltIssues.push({ fullUrl, type: 'missing_alt_attr', tag: imgTag.slice(0, 140) });
      } else {
        const altVal = decodeEntitiesSimple(altMatch[1] ?? altMatch[2] ?? '').trim();
        if (!altVal) {
          emptyAltAttrCount++;
          imgAltIssues.push({ fullUrl, type: 'empty_alt_attr', tag: imgTag.slice(0, 140) });
        }
      }
    }

    const titleMatch = /<title>([\s\S]*?)<\/title>/i.exec(html);
    const descMatch = /<meta\s+name="description"\s+content="([^"]*)"/i.exec(html);
    const robotsMatch = /<meta\s+name="robots"\s+content="([^"]*)"/i.exec(html);
    const canonicalMatch = /<link\s+rel="canonical"\s+href="([^"]*)"/i.exec(html);
    const jsonLdMatch = /<script\s+id="sainiwalaa-ld-json"\s+type="application\/ld\+json">([\s\S]*?)<\/script>/i.exec(
      html
    );

    const htmlTitle = titleMatch ? decodeEntitiesSimple(titleMatch[1]).trim() : '';
    const htmlDesc = descMatch ? decodeEntitiesSimple(descMatch[1]).trim() : '';
    const htmlRobots = robotsMatch ? robotsMatch[1].trim() : '';
    const htmlCanonical = canonicalMatch ? canonicalMatch[1].trim() : '';

    if (!htmlTitle) {
      prerenderErrors.push({ fullUrl, error: 'Missing <title> in HTML' });
    } else {
      const list = prerenderTitles.get(htmlTitle) || [];
      list.push(fullUrl);
      prerenderTitles.set(htmlTitle, list);

      const titleLen = htmlTitle.length;
      titleLengthRecords.push({ path: meta.path, length: titleLen, title: htmlTitle });
      if (titleLen > 70) {
        titlesOver70.push({ path: meta.path, length: titleLen, title: htmlTitle });
      }
      if (BING_REPORTED_TITLE_PATHS.has(meta.path)) {
        bingTargetUrlsCheck.push({
          path: meta.path,
          length: titleLen,
          title: htmlTitle,
          passed: titleLen > 0 && titleLen <= 70
        });
      }
    }
    if (!htmlDesc) prerenderErrors.push({ fullUrl, error: 'Missing meta description in HTML' });
    else {
      const list = prerenderDescriptions.get(htmlDesc) || [];
      list.push(fullUrl);
      prerenderDescriptions.set(htmlDesc, list);
      if (htmlDesc.length > 160) {
        descOver160.push({ path: meta.path, length: htmlDesc.length, description: htmlDesc });
      }
      if (meta.group === 'product' && (htmlDesc.length < 105 || /See more/i.test(htmlDesc))) {
        shortProductDescs.push({ path: meta.path, length: htmlDesc.length, description: htmlDesc });
      }
    }
    if (htmlRobots !== 'index, follow') {
      prerenderErrors.push({ fullUrl, error: `Unexpected robots meta in HTML: ${htmlRobots}` });
    }
    if (htmlCanonical !== fullUrl) {
      prerenderErrors.push({ fullUrl, error: `Canonical mismatch in HTML: ${htmlCanonical}` });
    }

    if (meta.path === '/') {
      if (html.includes('/category/furniture-home-decor')) {
        internalLinkIssues.push({ path: meta.path, error: 'Homepage links to empty /category/furniture-home-decor' });
      }
      if (!html.includes('href="/sarkari-kaam"')) {
        internalLinkIssues.push({ path: meta.path, error: 'Homepage missing crawlable <a href="/sarkari-kaam"> link' });
      }
    }
    if (meta.group === 'blog_index' || meta.group === 'sarkari_hub' || meta.group === 'blog_article') {
      if (!html.includes('href="/"')) {
        internalLinkIssues.push({ path: meta.path, error: 'Blog route missing crawlable <a href="/"> link to Deals Home' });
      }
    }
    if (meta.group === 'product') {
      const htmlBytes = Buffer.byteLength(html, 'utf8');
      if (htmlBytes > maxProductHtmlBytes) maxProductHtmlBytes = htmlBytes;
      if (htmlBytes > 220 * 1024) {
        prerenderErrors.push({ fullUrl, error: `Product HTML bloated (${htmlBytes} bytes > 220 KB)` });
      }
      if (!html.includes('Related Deals')) {
        internalLinkIssues.push({ path: meta.path, error: 'Product HTML missing Related Deals internal links section' });
      }
    }

    if (!jsonLdMatch) {
      prerenderErrors.push({ fullUrl, error: 'Missing JSON-LD script in HTML' });
    } else {
      try {
        const parsedLd = JSON.parse(jsonLdMatch[1]);
        const graph = Array.isArray(parsedLd?.['@graph']) ? parsedLd['@graph'] : [];
        if (graph.length === 0) {
          prerenderErrors.push({ fullUrl, error: 'Empty JSON-LD @graph in HTML' });
        }
        if (graph.some(n => n.aggregateRating || n.review)) {
          prerenderErrors.push({ fullUrl, error: 'Forbidden aggregateRating or review found in JSON-LD' });
        }
        if (meta.group === 'blog_article') {
          const faqs = meta.article?.faqs;
          const faqNode = graph.find(n => n['@type'] === 'FAQPage');
          if (!Array.isArray(faqs) || faqs.length === 0) {
            blogFaqIssues.push({ path: meta.path, error: 'Blog article missing FAQs' });
          } else if (!faqNode || !Array.isArray(faqNode.mainEntity) || faqNode.mainEntity.length !== faqs.length) {
            blogFaqIssues.push({ path: meta.path, error: 'Blog article FAQPage JSON-LD mismatch' });
          }
        }
        if (graph.some(n => n['@type'] === 'FAQPage')) {
          const hasRealFaqs = meta.group === 'blog_article' && Array.isArray(meta.article?.faqs) && meta.article.faqs.length > 0;
          if (!hasRealFaqs) {
            prerenderErrors.push({ fullUrl, error: 'FAQPage emitted on route without real FAQs' });
          }
        }
      } catch {
        prerenderErrors.push({ fullUrl, error: 'Malformed JSON-LD in HTML' });
      }
    }

    if (meta.group === 'product') {
      const rawRating = prodUtils.parseNumber(meta.product?.RATING);
      const hasRealRating = rawRating !== null && rawRating >= 1;
      if (!hasRealRating && html.includes('4.3 / 5.0')) {
        prerenderErrors.push({ fullUrl, error: 'Fake 4.3 / 5.0 rating rendered on unrated product page' });
      }
    }
  }

  // Verify static dist/404.html exists and satisfies strict noindex / no-canonical rules
  const dist404Path = path.resolve(DIST_DIR, '404.html');
  expectedHtmlPaths.add(dist404Path);
  const notFoundHtmlIssues = [];
  if (!fs.existsSync(dist404Path)) {
    notFoundHtmlIssues.push('Missing dist/404.html');
  } else {
    const html404 = fs.readFileSync(dist404Path, 'utf8');
    if (!/<meta\s+name="robots"\s+content="noindex,\s*nofollow"/i.test(html404)) {
      notFoundHtmlIssues.push('dist/404.html missing noindex, nofollow robots tag');
    }
    if (/<link\s+rel="canonical"/i.test(html404)) {
      notFoundHtmlIssues.push('dist/404.html must NOT include <link rel="canonical">');
    }
    if (!/<h1\b[^>]*>/i.test(html404) || !html404.includes('href="/"')) {
      notFoundHtmlIssues.push('dist/404.html missing <h1> or <a href="/"> recovery link');
    }
  }

  // Register and validate dynamic community rewrite shells (must NOT contain /community canonical, /loading og:url, or {} JSON-LD)
  const communityShellIssues = [];
  for (const shellName of ['community-post-shell.html', 'community-profile-shell.html']) {
    const shellPath = path.resolve(DIST_DIR, shellName);
    expectedHtmlPaths.add(shellPath);
    if (!fs.existsSync(shellPath)) {
      communityShellIssues.push(`Missing ${shellName}`);
    } else {
      const shellHtml = fs.readFileSync(shellPath, 'utf8');
      if (/<link\s+rel="canonical"/i.test(shellHtml)) {
        communityShellIssues.push(`${shellName} must NOT contain static <link rel="canonical">`);
      }
      if (/property=["']og:url["'][^>]*loading/i.test(shellHtml) || /content=["'][^"']*\/loading["']/i.test(shellHtml)) {
        communityShellIssues.push(`${shellName} must NOT contain /loading URL in meta tags`);
      }
      if (!/<meta\s+name="robots"\s+content="index,\s*follow"/i.test(shellHtml)) {
        communityShellIssues.push(`${shellName} must preserve index, follow while loading`);
      }
      if (!/<meta\s+name="twitter:card"/i.test(shellHtml)) {
        communityShellIssues.push(`${shellName} missing twitter:card meta tag`);
      }
      const shellLdMatch = /<script\s+id="sainiwalaa-ld-json"\s+type="application\/ld\+json">([\s\S]*?)<\/script>/i.exec(shellHtml);
      if (!shellLdMatch || shellLdMatch[1].trim() === '{}') {
        communityShellIssues.push(`${shellName} must NOT emit empty {} JSON-LD`);
      } else {
        try {
          const parsedShellLd = JSON.parse(shellLdMatch[1]);
          const graph = Array.isArray(parsedShellLd?.['@graph']) ? parsedShellLd['@graph'] : [];
          if (!graph.some(n => n['@type'] === 'Organization') || !graph.some(n => n['@type'] === 'WebSite')) {
            communityShellIssues.push(`${shellName} JSON-LD missing Organization or WebSite`);
          }
        } catch {
          communityShellIssues.push(`${shellName} has malformed JSON-LD`);
        }
      }
      if (!/<link\b[^>]*rel=["']stylesheet["'][^>]*href=["']\/assets\/CommunityWorkspace-[^"']+\.css["'][^>]*>/i.test(shellHtml)) {
        communityShellIssues.push(`${shellName} missing CommunityWorkspace-*.css`);
      }
    }
  }

  // Verify QAPage JSON-LD structure and loading-state indexability in communitySeoService
  globalThis.window.location.pathname = '/community/post/qa123';
  globalThis.window.location.search = '';
  communitySeo.updateCommunityPostSeo(null, true, 0);
  if (dom.getMeta('name', 'robots') !== 'index, follow') {
    communityShellIssues.push('updateCommunityPostSeo loading state must keep index, follow');
  }
  communitySeo.updateCommunityPostSeo(
    {
      id: 'qa123',
      authorUid: 'u1',
      authorUsername: 'member_one',
      authorDisplayName: 'Member One',
      authorAvatarUrl: '',
      title: 'How to claim warranty on headphones?',
      body: 'Sharing steps to check warranty portal and invoice details safely.',
      category: 'questions-answers',
      rating: null,
      textColor: 'default',
      externalLink: '',
      externalLinkLabel: '',
      tags: ['tech'],
      likesCount: 2,
      status: 'approved',
      createdAt: 1700000000000,
      updatedAt: 1700000000000
    },
    false,
    3
  );
  const qaJsonLd = dom.getJsonLd();
  const qaGraph = Array.isArray(qaJsonLd?.['@graph']) ? qaJsonLd['@graph'] : [];
  const qaNode = qaGraph.find(n => n['@type'] === 'QAPage');
  if (!qaNode || qaNode.mainEntity?.['@type'] !== 'Question' || qaNode.mainEntity?.answerCount !== 3) {
    communityShellIssues.push('QAPage JSON-LD missing valid mainEntity Question schema');
  }

  const maxTitleLength = titleLengthRecords.reduce((max, r) => Math.max(max, r.length), 0);
  const titlesUnderOrEq70Count = titleLengthRecords.filter(r => r.length <= 70).length;

  const duplicateHtmlTitles = Array.from(prerenderTitles.entries())
    .filter(([, urls]) => urls.length > 1)
    .map(([t, urls]) => ({ title: t, urls }));
  const duplicateHtmlDescriptions = Array.from(prerenderDescriptions.entries())
    .filter(([, urls]) => urls.length > 1)
    .map(([d, urls]) => ({ description: d, urls }));

  const communitySnapshotHtmlFiles = [];
  const orphanHtmlFiles = [];
  const walkHtml = (dir) => {
    if (!fs.existsSync(dir)) return;
    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
      const full = path.join(dir, entry.name);
      if (entry.isDirectory()) walkHtml(full);
      else if (entry.isFile() && entry.name.endsWith('.html')) {
        if (expectedHtmlPaths.has(path.resolve(full))) {
          continue;
        }
        const classified = classifyCommunitySnapshotPath({
          filePath: full,
          distDir: DIST_DIR,
          urlUtils
        });
        if (classified.isCommunitySnapshot) {
          communitySnapshotHtmlFiles.push(classified.relativePath);
          const snapshotHtml = fs.readFileSync(full, 'utf8');
          const snapshotErrors = validateCommunitySnapshotHtml({
            html: snapshotHtml,
            snapshotRoute: classified,
            siteOrigin: SITE_ORIGIN
          });
          prerenderErrors.push(...snapshotErrors);
        } else {
          orphanHtmlFiles.push(full);
        }
      }
    }
  };
  walkHtml(DIST_DIR);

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
    !bingAuthXmlValid ||
    !hasXmlContentTypeHeader ||
    !hasBingXmlContentTypeHeader ||
    !hasRobotsTextHeader ||
    !hasImmutableAssetsCache ||
    !hasHtmlRevalidateCache ||
    !hasHostingSecurityHeaders ||
    !noCatchAllSpaRewrite ||
    !hasScopedCommunityRewrites ||
    communityShellIssues.length > 0 ||
    !hasSitemapCaseRedirect ||
    !hasTrailingSlashNormalized ||
    !hasCleanUrlsEnabled ||
    !hasValidHeaderPrecedence ||
    missingBrandAssets.length > 0 ||
    nonBlogEntriesWithLastmod.length > 0 ||
    sitemapUrls.length === 0 ||
    prerenderErrors.length > 0 ||
    duplicateHtmlTitles.length > 0 ||
    duplicateHtmlDescriptions.length > 0 ||
    titlesOver70.length > 0 ||
    descOver160.length > 0 ||
    shortProductDescs.length > 0 ||
    blogFaqIssues.length > 0 ||
    internalLinkIssues.length > 0 ||
    notFoundHtmlIssues.length > 0 ||
    bingTargetUrlsCheck.length !== BING_REPORTED_TITLE_PATHS.size ||
    bingTargetUrlsCheck.some(item => !item.passed) ||
    missingAltAttrCount > 0 ||
    emptyAltAttrCount > 0 ||
    productH1Mismatches.length > 0 ||
    orphanHtmlFiles.length > 0 ||
    noindexVerification.some(item =>
      item.case === 'unknownFallbackPath'
        ? item.robots !== 'noindex, nofollow' || item.canonical !== null
        : item.robots !== 'noindex, follow'
    );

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
  console.log(`Titles <= 70 chars             : ${titlesUnderOrEq70Count}/${titleLengthRecords.length} (max ${maxTitleLength})`);
  console.log(`IMG tags checked / alt issues  : ${totalImgTagsChecked} (missing=${missingAltAttrCount}, empty=${emptyAltAttrCount})`);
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
    bingAuthXmlValid,
    hasXmlContentTypeHeader,
    hasBingXmlContentTypeHeader,
    hasRobotsTextHeader,
    hasImmutableAssetsCache,
    hasHtmlRevalidateCache,
    hasHostingSecurityHeaders,
    noCatchAllSpaRewrite,
    hasScopedCommunityRewrites,
    communityShellIssues,
    hasSitemapCaseRedirect,
    hasTrailingSlashNormalized,
    hasCleanUrlsEnabled,
    hasValidHeaderPrecedence,
    missingBrandAssets,
    nonBlogEntriesWithLastmodCount: nonBlogEntriesWithLastmod.length,
    prerenderHtmlChecked: expectedHtmlPaths.size,
    communityPrerenderHtmlChecked: communitySnapshotHtmlFiles.length,
    maxProductHtmlBytes,
    prerenderErrorCount: prerenderErrors.length,
    prerenderErrors,
    duplicateHtmlTitleCount: duplicateHtmlTitles.length,
    duplicateHtmlDescriptionCount: duplicateHtmlDescriptions.length,
    titlesUnderOrEq70Count,
    titlesOver70Count: titlesOver70.length,
    maxTitleLength,
    titlesOver70,
    descOver160Count: descOver160.length,
    descOver160,
    shortProductDescsCount: shortProductDescs.length,
    shortProductDescs,
    blogFaqIssues,
    internalLinkIssues,
    notFoundHtmlIssues,
    bingTargetUrlsCheck,
    totalImgTagsChecked,
    missingAltAttrCount,
    emptyAltAttrCount,
    imgAltIssues,
    productH1MismatchCount: productH1Mismatches.length,
    productH1Mismatches,
    orphanHtmlFiles,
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

const isDirectExecution = Boolean(
  process.argv[1] &&
    import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href
);

if (isDirectExecution) {
  runAudit().catch(err => {
    console.error('Sitemap audit failed:', err);
    process.exit(1);
  });
}
