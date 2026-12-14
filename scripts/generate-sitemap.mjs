import fs from 'node:fs';
import path from 'node:path';
import {
  createAtomicSnapshot,
  discoverIndexableRoutes,
  isValidIsoDate,
  readSnapshot,
  SNAPSHOT_PATH
} from './lib/catalogSnapshot.mjs';

const OUTPUT_PATH = path.resolve(process.cwd(), 'public', 'sitemap.xml');

function escapeXml(str) {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

function formatUrlEntry(route) {
  const lines = [`  <url>`, `    <loc>${escapeXml(route.url)}</loc>`];
  if (isValidIsoDate(route.lastmod)) {
    lines.push(`    <lastmod>${escapeXml(route.lastmod.trim())}</lastmod>`);
  }
  if (route.changefreq) {
    lines.push(`    <changefreq>${escapeXml(route.changefreq)}</changefreq>`);
  }
  if (route.priority) {
    lines.push(`    <priority>${escapeXml(route.priority)}</priority>`);
  }
  lines.push(`  </url>`);
  return lines.join('\n');
}

function buildXmlDocument(routes) {
  const entries = routes.map(formatUrlEntry).join('\n');
  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${entries}\n</urlset>\n`;
}

async function generate() {
  const snapshot = fs.existsSync(SNAPSHOT_PATH)
    ? readSnapshot()
    : await createAtomicSnapshot();

  const routes = discoverIndexableRoutes(snapshot);
  if (!routes || routes.length === 0) {
    throw new Error('Route discovery returned 0 indexable routes');
  }

  const seenUrls = new Set();
  const dedupedRoutes = [];
  for (const r of routes) {
    if (!seenUrls.has(r.url)) {
      seenUrls.add(r.url);
      dedupedRoutes.push(r);
    }
  }

  const xml = buildXmlDocument(dedupedRoutes);
  if (
    !xml.startsWith('<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">') ||
    !xml.trimEnd().endsWith('</urlset>')
  ) {
    throw new Error('Generated sitemap XML failed structural pre-write check');
  }

  fs.mkdirSync(path.dirname(OUTPUT_PATH), { recursive: true });
  fs.writeFileSync(OUTPUT_PATH, xml, 'utf8');

  const countByGroup = dedupedRoutes.reduce((acc, r) => {
    acc[r.group] = (acc[r.group] || 0) + 1;
    return acc;
  }, {});

  console.log(
    `Generated sitemap.xml with ${dedupedRoutes.length} indexable URLs (home=${countByGroup.home || 0}, info=${countByGroup.info || 0}, blogHubs=${(countByGroup.blog_index || 0) + (countByGroup.sarkari_hub || 0)}, blogArticles=${countByGroup.blog_article || 0}, categories=${countByGroup.category || 0}, products=${countByGroup.product || 0}).`
  );
}

generate().catch(err => {
  console.error(`FAIL-CLOSED sitemap generation aborted: ${err?.message || err}`);
  process.exit(1);
});
