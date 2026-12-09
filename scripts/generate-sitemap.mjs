import fs from 'node:fs';
import path from 'node:path';

const API_URL =
  'https://script.google.com/macros/s/AKfycbzA_hAO03gKPWIJ0UwhREB62hEbUusiyqZPO1_yrlmkGfOYsvnh46KZi3CC4rqANrzE/exec';
const SITE_ORIGIN = 'https://sainiwalaa-deals-27762.web.app';
const OUTPUT_PATH = path.resolve(process.cwd(), 'public', 'sitemap.xml');

function slugify(text) {
  return String(text || '')
    .toLowerCase()
    .trim()
    .replace(/['’`]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

function isVisible(item) {
  return String(item?.SHOW || '').toUpperCase().trim() !== 'NO';
}

function getCategories(product) {
  if (!product?.CATEGORY) return [];
  return String(product.CATEGORY)
    .split(/[|,>/\\]/)
    .map(c => c.trim())
    .filter(Boolean);
}

function getStableId(product, index = 0) {
  const namePart = String(product?.NAME || '').slice(0, 15).replace(/[^a-zA-Z0-9]/g, '');
  const linkPart = String(product?.LINK || '').slice(-10).replace(/[^a-zA-Z0-9]/g, '');
  return `${product?._ROW ?? index}_${namePart}_${linkPart}`;
}

function getProductPath(product, index) {
  const stableId = getStableId(product, index);
  const nameSlug = slugify(product?.NAME || '').slice(0, 60).replace(/-+$/g, '');
  const slug = nameSlug ? `${nameSlug}--${stableId}` : stableId;
  return `/product/${slug}`;
}

function escapeXml(str) {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

const BLOG_INDEX_PATH = path.resolve(process.cwd(), 'src', 'data', 'blogIndex.json');

function readBlogEntries() {
  try {
    if (!fs.existsSync(BLOG_INDEX_PATH)) return [];
    const parsed = JSON.parse(fs.readFileSync(BLOG_INDEX_PATH, 'utf8'));
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(item => item && typeof item.slug === 'string' && item.slug.trim());
  } catch (err) {
    console.warn(`Unable to read blogIndex.json (${err?.message || err}); skipping blog entries.`);
    return [];
  }
}

async function generate() {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 12000);
  const blogEntries = readBlogEntries();

  try {
    const res = await fetch(API_URL, {
      signal: controller.signal,
      headers: { Accept: 'application/json' }
    });
    clearTimeout(timeout);

    if (!res.ok) {
      throw new Error(`HTTP ${res.status}`);
    }

    const data = await res.json();
    const visibleProducts = (data.products || []).filter(isVisible);
    const visibleHeaders = (data.header || []).filter(isVisible);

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

    // Include only categories that actually match at least 1 visible product
    const indexableCategoryPaths = new Set();
    for (const cat of categorySet) {
      const target = cat.toLowerCase();
      const hasProducts = visibleProducts.some(p => {
        const cats = getCategories(p).map(c => c.toLowerCase());
        const catField = String(p?.CATEGORY || '').toLowerCase();
        return cats.some(c => c.includes(target) || target.includes(c)) || catField.includes(target);
      });
      if (hasProducts) {
        const slug = slugify(cat);
        if (slug) indexableCategoryPaths.add(`/category/${slug}`);
      }
    }

    const urls = new Map();
    const today = new Date().toISOString().split('T')[0];

    // 1. Homepage
    urls.set(`${SITE_ORIGIN}/`, { changefreq: 'daily', priority: '1.0', lastmod: today });

    // 2. Public information & policy pages
    const infoPages = [
      '/about-us',
      '/contact-us',
      '/privacy-policy',
      '/affiliate-disclosure',
      '/terms-and-conditions'
    ];
    for (const pagePath of infoPages) {
      urls.set(`${SITE_ORIGIN}${pagePath}`, { changefreq: 'monthly', priority: '0.6', lastmod: today });
    }

    // 3. Hindi Knowledge Blog & Resources section
    urls.set(`${SITE_ORIGIN}/resources`, { changefreq: 'weekly', priority: '0.8', lastmod: today });
    for (const entry of blogEntries) {
      urls.set(`${SITE_ORIGIN}/blog/${entry.slug.trim()}`, {
        changefreq: 'monthly',
        priority: '0.8',
        lastmod: entry.updatedAt || entry.publishedAt || today
      });
    }

    // 4. Real populated category pages
    for (const catPath of Array.from(indexableCategoryPaths).sort()) {
      urls.set(`${SITE_ORIGIN}${catPath}`, { changefreq: 'daily', priority: '0.8', lastmod: today });
    }

    // 5. Visible products with non-empty names
    visibleProducts.forEach((product, idx) => {
      if (!String(product?.NAME || '').trim()) return;
      const prodPath = getProductPath(product, idx);
      urls.set(`${SITE_ORIGIN}${prodPath}`, { changefreq: 'weekly', priority: '0.7', lastmod: today });
    });

    const entries = Array.from(urls.entries())
      .map(
        ([loc, meta]) =>
          `  <url>\n    <loc>${escapeXml(loc)}</loc>\n    <lastmod>${meta.lastmod || today}</lastmod>\n    <changefreq>${meta.changefreq}</changefreq>\n    <priority>${meta.priority}</priority>\n  </url>`
      )
      .join('\n');

    const xml = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${entries}\n</urlset>\n`;

    fs.mkdirSync(path.dirname(OUTPUT_PATH), { recursive: true });
    fs.writeFileSync(OUTPUT_PATH, xml, 'utf8');
    console.log(`Generated sitemap.xml with ${urls.size} indexable URLs (including ${blogEntries.length} blog articles).`);
  } catch (err) {
    clearTimeout(timeout);
    console.warn(`Skipped live sitemap refresh (${err?.message || err}); preserving existing sitemap.xml.`);
    if (!fs.existsSync(OUTPUT_PATH)) {
      const today = new Date().toISOString().split('T')[0];
      const fallbackEntries = [
        `  <url>\n    <loc>${SITE_ORIGIN}/</loc>\n    <lastmod>${today}</lastmod>\n    <changefreq>daily</changefreq>\n    <priority>1.0</priority>\n  </url>`,
        `  <url>\n    <loc>${SITE_ORIGIN}/resources</loc>\n    <lastmod>${today}</lastmod>\n    <changefreq>weekly</changefreq>\n    <priority>0.8</priority>\n  </url>`,
        ...blogEntries.map(
          entry =>
            `  <url>\n    <loc>${escapeXml(`${SITE_ORIGIN}/blog/${entry.slug.trim()}`)}</loc>\n    <lastmod>${entry.updatedAt || today}</lastmod>\n    <changefreq>monthly</changefreq>\n    <priority>0.8</priority>\n  </url>`
        )
      ].join('\n');
      const fallbackXml = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${fallbackEntries}\n</urlset>\n`;
      fs.writeFileSync(OUTPUT_PATH, fallbackXml, 'utf8');
    }
  }
}

generate();
