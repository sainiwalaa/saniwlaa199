import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { discoverIndexableRoutes, readSnapshot } from './lib/catalogSnapshot.mjs';

const DIST_DIR = path.resolve(process.cwd(), 'dist');
const SSR_BUNDLE_PATH = path.resolve(process.cwd(), 'dist-ssr', 'renderPage.js');

function escapeHtmlAttr(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/"/g, '&quot;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

function escapeHtmlText(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

function escapeScriptJson(obj) {
  return JSON.stringify(obj)
    .replace(/</g, '\\u003c')
    .replace(/>/g, '\\u003e')
    .replace(/&/g, '\\u0026')
    .replace(/\u2028/g, '\\u2028')
    .replace(/\u2029/g, '\\u2029');
}

function escapeJsonLdText(jsonString) {
  return String(jsonString || '{}')
    .replace(/</g, '\\u003c')
    .replace(/>/g, '\\u003e')
    .replace(/\u2028/g, '\\u2028')
    .replace(/\u2029/g, '\\u2029');
}

function extractPreservedHeadTags(templateHtml) {
  const headMatch = /<head[^>]*>([\s\S]*?)<\/head>/i.exec(templateHtml);
  if (!headMatch) {
    throw new Error('Built dist/index.html is missing <head> section');
  }
  const headInner = headMatch[1];

  const preserved = [];
  const tagRegex = /<script\b[^>]*>[\s\S]*?<\/script>|<style\b[^>]*>[\s\S]*?<\/style>|<link\b[^>]*>/gi;
  let m;
  while ((m = tagRegex.exec(headInner)) !== null) {
    const tag = m[0];
    if (/id=["']sainiwalaa-ld-json["']/i.test(tag)) continue;
    if (/rel=["']canonical["']/i.test(tag)) continue;
    preserved.push(`    ${tag.trim()}`);
  }

  const joined = preserved.join('\n');
  if (!/href=["']\/assets\/index-[^"']+\.css["']/i.test(joined)) {
    throw new Error('Built dist/index.html stylesheet /assets/index-*.css was not preserved in <head>');
  }
  if (!/fonts\.googleapis\.com/i.test(joined)) {
    throw new Error('Google Fonts stylesheet link was not preserved in <head>');
  }

  return joined;
}

function extractBodyScripts(templateHtml) {
  const bodyMatch = /<body[^>]*>([\s\S]*?)<\/body>/i.exec(templateHtml);
  if (!bodyMatch) {
    throw new Error('Built dist/index.html is missing <body> section');
  }
  const withoutRoot = bodyMatch[1].replace(/<div\s+id=["']root["'][^>]*>[\s\S]*?<\/div>/i, '').trim();
  return withoutRoot;
}

function buildHtmlDocument({
  routePath,
  lang,
  title,
  canonicalUrl,
  metaTags,
  jsonLd,
  preservedHeadTags,
  appHtml,
  bodyScripts,
  initialDataScript
}) {
  const metaHtml = metaTags
    .map(tag => `    <meta ${tag.attrName}="${escapeHtmlAttr(tag.attrValue)}" content="${escapeHtmlAttr(tag.content)}" />`)
    .join('\n');

  const safeCanonical = canonicalUrl
    ? `\n    <link rel="canonical" href="${escapeHtmlAttr(canonicalUrl)}" />`
    : '';

  return `<!doctype html>
<html lang="${escapeHtmlAttr(lang || 'en')}">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=5.0" />
    <title>${escapeHtmlText(title)}</title>
${metaHtml}
    <meta name="theme-color" content="#0F111A" />${safeCanonical}
    <script id="sainiwalaa-ld-json" type="application/ld+json">${escapeJsonLdText(jsonLd)}</script>
${preservedHeadTags}
  </head>
  <body>
    <div id="root" data-ssr-path="${escapeHtmlAttr(routePath)}">${appHtml}</div>
${initialDataScript ? `    ${initialDataScript}\n` : ''}    ${bodyScripts}
  </body>
</html>
`;
}

function resolveDistOutputPath(routePath) {
  if (routePath === '/') {
    return path.join(DIST_DIR, 'index.html');
  }
  const trimmed = routePath.replace(/^\/+/, '').replace(/\/+$/, '');
  return path.join(DIST_DIR, `${trimmed}.html`);
}

async function runPrerender() {
  const templatePath = path.join(DIST_DIR, 'index.html');
  if (!fs.existsSync(templatePath)) {
    throw new Error(`Missing built client template at ${templatePath}`);
  }
  if (!fs.existsSync(SSR_BUNDLE_PATH)) {
    throw new Error(`Missing compiled SSR bundle at ${SSR_BUNDLE_PATH}`);
  }

  const templateHtml = fs.readFileSync(templatePath, 'utf8');
  const preservedHeadTags = extractPreservedHeadTags(templateHtml);
  const bodyScripts = extractBodyScripts(templateHtml);

  const assetsDir = path.join(DIST_DIR, 'assets');
  const blogCssFiles = fs.existsSync(assetsDir)
    ? fs
        .readdirSync(assetsDir)
        .filter(name => /^BlogLayoutShell-.*\.css$/i.test(name))
        .map(name => `    <link rel="stylesheet" crossorigin href="/assets/${escapeHtmlAttr(name)}">`)
    : [];
  const preservedBlogHeadTags =
    blogCssFiles.length > 0 ? `${preservedHeadTags}\n${blogCssFiles.join('\n')}` : preservedHeadTags;

  const snapshot = readSnapshot();
  const routes = discoverIndexableRoutes(snapshot);
  const ssrMod = await import(pathToFileURL(SSR_BUNDLE_PATH).href);
  if (typeof ssrMod.renderSsrRoute !== 'function') {
    throw new Error('SSR bundle does not export renderSsrRoute');
  }

  const serializedPublicData = escapeScriptJson(snapshot.apiData);
  const initialDataTag = `<script id="__SAINIWALAA_INITIAL_DATA__" type="application/json">${serializedPublicData}</script>`;

  let renderedCount = 0;
  for (const route of routes) {
    const rendered = await ssrMod.renderSsrRoute(route.path, snapshot.apiData);
    if (!rendered.appHtml || !rendered.appHtml.trim()) {
      throw new Error(`SSR produced empty HTML for route ${route.path}`);
    }
    if (!rendered.canonicalUrl || rendered.canonicalUrl !== route.url) {
      throw new Error(
        `Canonical mismatch during pre-render for ${route.path}: expected ${route.url}, got ${rendered.canonicalUrl}`
      );
    }

    const isBlogRoute =
      route.group === 'blog_index' ||
      route.group === 'sarkari_hub' ||
      route.group === 'blog_article';

    const html = buildHtmlDocument({
      routePath: route.path,
      lang: rendered.lang,
      title: rendered.title,
      canonicalUrl: rendered.canonicalUrl,
      metaTags: rendered.metaTags,
      jsonLd: rendered.jsonLd,
      preservedHeadTags: isBlogRoute ? preservedBlogHeadTags : preservedHeadTags,
      appHtml: rendered.appHtml,
      bodyScripts,
      initialDataScript: rendered.includeInitialData ? initialDataTag : ''
    });

    const outPath = resolveDistOutputPath(route.path);
    fs.mkdirSync(path.dirname(outPath), { recursive: true });
    fs.writeFileSync(outPath, html, 'utf8');
    renderedCount++;
  }

  // Generate custom static 404.html with noindex, nofollow and zero canonical tag
  const rendered404 = await ssrMod.renderSsrRoute('/404', snapshot.apiData);
  if (!rendered404.appHtml || !rendered404.appHtml.trim()) {
    throw new Error('SSR produced empty HTML for /404');
  }
  const html404 = buildHtmlDocument({
    routePath: '/404',
    lang: rendered404.lang,
    title: rendered404.title,
    canonicalUrl: '',
    metaTags: rendered404.metaTags,
    jsonLd: rendered404.jsonLd,
    preservedHeadTags,
    appHtml: rendered404.appHtml,
    bodyScripts,
    initialDataScript: rendered404.includeInitialData ? initialDataTag : ''
  });
  fs.writeFileSync(path.join(DIST_DIR, '404.html'), html404, 'utf8');

  console.log(`Pre-rendered ${renderedCount} static HTML pages + dist/404.html into dist/ with matching self-canonicals and semantic DOM.`);
}

runPrerender().catch(err => {
  console.error(`Pre-render failed: ${err?.stack || err?.message || err}`);
  process.exit(1);
});
