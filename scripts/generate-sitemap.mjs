import fs from 'node:fs';
import path from 'node:path';

const API_URL =
  'https://script.google.com/macros/s/AKfycbzA_hAO03gKPWIJ0UwhREB62hEbUusiyqZPO1_yrlmkGfOYsvnh46KZi3CC4rqANrzE/exec';
const SITE_ORIGIN = 'https://sainiwalaa-deals-27762.web.app';
const OUTPUT_PATH = path.resolve(process.cwd(), 'public', 'sitemap.xml');
const BLOG_INDEX_PATH = path.resolve(process.cwd(), 'src', 'data', 'blogIndex.json');

const INFO_PAGES = [
  '/about-us',
  '/contact-us',
  '/privacy-policy',
  '/affiliate-disclosure',
  '/terms-and-conditions'
];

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

function isVisibleProduct(product) {
  if (!isVisible(product)) return false;
  return String(product?.NAME ?? '').trim().length > 0;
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

function isValidIsoDate(val) {
  return typeof val === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(val.trim());
}

function escapeXml(str) {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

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

function formatUrlEntry(loc, meta) {
  const lines = [`  <url>`, `    <loc>${escapeXml(loc)}</loc>`];
  if (isValidIsoDate(meta.lastmod)) {
    lines.push(`    <lastmod>${escapeXml(meta.lastmod.trim())}</lastmod>`);
  }
  if (meta.changefreq) {
    lines.push(`    <changefreq>${escapeXml(meta.changefreq)}</changefreq>`);
  }
  if (meta.priority) {
    lines.push(`    <priority>${escapeXml(meta.priority)}</priority>`);
  }
  lines.push(`  </url>`);
  return lines.join('\n');
}

function buildXmlDocument(urlsMap) {
  const entries = Array.from(urlsMap.entries())
    .map(([loc, meta]) => formatUrlEntry(loc, meta))
    .join('\n');
  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${entries}\n</urlset>\n`;
}

function getLatestBlogDate(blogEntries) {
  const dates = blogEntries
    .map(e => (isValidIsoDate(e.updatedAt) ? e.updatedAt : isValidIsoDate(e.publishedAt) ? e.publishedAt : null))
    .filter(Boolean)
    .sort();
  return dates.length > 0 ? dates[dates.length - 1] : null;
}

async function fetchApiJson(retries = 2, timeoutMs = 30000) {
  let lastError;
  for (let attempt = 1; attempt <= retries; attempt++) {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), timeoutMs);
    try {
      const res = await fetch(API_URL, {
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
  throw lastError;
}

async function generate() {
  const blogEntries = readBlogEntries();
  const latestBlogDate = getLatestBlogDate(blogEntries);

  try {
    const data = await fetchApiJson();
    if (!data || !Array.isArray(data.products) || data.products.length === 0) {
      throw new Error('API returned empty or invalid products payload');
    }

    const visibleProducts = data.products.filter(isVisibleProduct);
    if (visibleProducts.length === 0) {
      throw new Error('API returned 0 visible named products');
    }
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

    // 1. Homepage (no fabricated lastmod when feed has no modified timestamp)
    urls.set(`${SITE_ORIGIN}/`, { changefreq: 'daily', priority: '1.0' });

    // 2. Public information & policy pages
    for (const pagePath of INFO_PAGES) {
      urls.set(`${SITE_ORIGIN}${pagePath}`, { changefreq: 'monthly', priority: '0.6' });
    }

    // 3. Hindi Knowledge Blog, Sarkari Kaam Hub & Resources section (use real curated article dates)
    urls.set(`${SITE_ORIGIN}/resources`, {
      changefreq: 'weekly',
      priority: '0.8',
      lastmod: latestBlogDate
    });
    urls.set(`${SITE_ORIGIN}/sarkari-kaam`, {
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
      urls.set(`${SITE_ORIGIN}/blog/${entry.slug.trim()}`, {
        changefreq: 'monthly',
        priority: '0.8',
        lastmod: articleDate
      });
    }

    // 4. Real populated category pages
    for (const catPath of Array.from(indexableCategoryPaths).sort()) {
      urls.set(`${SITE_ORIGIN}${catPath}`, { changefreq: 'daily', priority: '0.8' });
    }

    // 5. Visible products with non-empty names
    visibleProducts.forEach((product, idx) => {
      if (!String(product?.NAME || '').trim()) return;
      const prodPath = getProductPath(product, idx);
      urls.set(`${SITE_ORIGIN}${prodPath}`, { changefreq: 'weekly', priority: '0.7' });
    });

    const xml = buildXmlDocument(urls);
    if (
      urls.size === 0 ||
      !xml.startsWith('<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">') ||
      !xml.trimEnd().endsWith('</urlset>')
    ) {
      throw new Error('Generated sitemap XML failed structural pre-write check');
    }

    fs.mkdirSync(path.dirname(OUTPUT_PATH), { recursive: true });
    fs.writeFileSync(OUTPUT_PATH, xml, 'utf8');
    console.log(
      `Generated sitemap.xml with ${urls.size} indexable URLs (1 home, ${INFO_PAGES.length} info, 2 blog/hub pages, ${blogEntries.length} blog articles, ${indexableCategoryPaths.size} categories, ${urls.size - (1 + INFO_PAGES.length + 2 + blogEntries.length + indexableCategoryPaths.size)} products).`
    );
  } catch (err) {
    console.warn(`Skipped live sitemap refresh (${err?.message || err}); preserving existing sitemap.xml.`);
    if (!fs.existsSync(OUTPUT_PATH)) {
      const fallbackUrls = new Map();
      fallbackUrls.set(`${SITE_ORIGIN}/`, { changefreq: 'daily', priority: '1.0' });
      for (const pagePath of INFO_PAGES) {
        fallbackUrls.set(`${SITE_ORIGIN}${pagePath}`, { changefreq: 'monthly', priority: '0.6' });
      }
      fallbackUrls.set(`${SITE_ORIGIN}/resources`, {
        changefreq: 'weekly',
        priority: '0.8',
        lastmod: latestBlogDate
      });
      fallbackUrls.set(`${SITE_ORIGIN}/sarkari-kaam`, {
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
        fallbackUrls.set(`${SITE_ORIGIN}/blog/${entry.slug.trim()}`, {
          changefreq: 'monthly',
          priority: '0.8',
          lastmod: articleDate
        });
      }
      fs.mkdirSync(path.dirname(OUTPUT_PATH), { recursive: true });
      fs.writeFileSync(OUTPUT_PATH, buildXmlDocument(fallbackUrls), 'utf8');
    }
  }
}

generate();
