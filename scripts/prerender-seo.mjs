import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { discoverIndexableRoutes, readSnapshot } from './lib/catalogSnapshot.mjs';

const DIST_DIR = path.resolve(process.cwd(), 'dist');
const SSR_BUNDLE_PATH = path.resolve(process.cwd(), 'dist-ssr', 'renderPage.js');

function readBuildEnv(key) {
  const fromProc = String(process.env[key] || '').trim();
  if (fromProc) return fromProc;
  for (const envFile of ['.env.local', '.env']) {
    const p = path.resolve(process.cwd(), envFile);
    if (!fs.existsSync(p)) continue;
    const lines = fs.readFileSync(p, 'utf8').split(/\r?\n/);
    for (const line of lines) {
      const m = /^\s*([A-Za-z0-9_]+)\s*=\s*(.*)\s*$/.exec(line);
      if (m && m[1] === key) {
        return m[2].replace(/^['"]|['"]$/g, '').trim();
      }
    }
  }
  return '';
}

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

function decodeFirestoreValue(v) {
  if (!v || typeof v !== 'object') return undefined;
  if ('stringValue' in v) return String(v.stringValue);
  if ('integerValue' in v) return Number(v.integerValue);
  if ('doubleValue' in v) return Number(v.doubleValue);
  if ('booleanValue' in v) return Boolean(v.booleanValue);
  if ('timestampValue' in v) return Date.parse(String(v.timestampValue)) || 0;
  if ('nullValue' in v) return null;
  if ('arrayValue' in v) {
    return (v.arrayValue.values || []).map(decodeFirestoreValue);
  }
  if ('mapValue' in v) {
    const out = {};
    const fields = v.mapValue.fields || {};
    for (const [k, fv] of Object.entries(fields)) {
      out[k] = decodeFirestoreValue(fv);
    }
    return out;
  }
  return undefined;
}

async function tryFetchPublicCommunityDocs(projectId) {
  const endpoint = `https://firestore.googleapis.com/v1/projects/${encodeURIComponent(projectId)}/databases/(default)/documents:runQuery`;

  const [postsRes, usersRes] = await Promise.all([
    fetch(endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        structuredQuery: {
          from: [{ collectionId: 'communityPosts' }],
          where: {
            fieldFilter: {
              field: { fieldPath: 'status' },
              op: 'EQUAL',
              value: { stringValue: 'approved' }
            }
          },
          limit: 100
        }
      })
    }),
    fetch(endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        structuredQuery: {
          from: [{ collectionId: 'users' }],
          limit: 100
        }
      })
    })
  ]);

  const approvedPosts = [];
  if (postsRes.ok) {
    const rows = await postsRes.json();
    for (const row of Array.isArray(rows) ? rows : []) {
      if (!row?.document?.name || !row?.document?.fields) continue;
      const id = row.document.name.split('/').pop();
      const docObj = decodeFirestoreValue({ mapValue: { fields: row.document.fields } }) || {};
      if (id && docObj.status === 'approved') {
        approvedPosts.push({ id, ...docObj });
      }
    }
  }

  const publicProfiles = [];
  if (usersRes.ok) {
    const rows = await usersRes.json();
    for (const row of Array.isArray(rows) ? rows : []) {
      if (!row?.document?.name || !row?.document?.fields) continue;
      const uid = row.document.name.split('/').pop();
      const docObj = decodeFirestoreValue({ mapValue: { fields: row.document.fields } }) || {};
      if (uid && docObj.username) {
        publicProfiles.push({ uid, ...docObj });
      }
    }
  }

  return { approvedPosts, publicProfiles };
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

  const communityCssFiles = fs.existsSync(assetsDir)
    ? fs
        .readdirSync(assetsDir)
        .filter(name => /^CommunityWorkspace-.*\.css$/i.test(name))
        .map(name => `    <link rel="stylesheet" crossorigin href="/assets/${escapeHtmlAttr(name)}">`)
    : [];
  const communityPreconnectTags = [
    '    <link rel="preconnect" href="https://firestore.googleapis.com" crossorigin>',
    '    <link rel="preconnect" href="https://identitytoolkit.googleapis.com" crossorigin>'
  ];
  const preservedCommunityHeadTags = [
    preservedHeadTags,
    ...communityPreconnectTags,
    ...communityCssFiles
  ].join('\n');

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
    const isCommunityRoute = route.group === 'community';

    const html = buildHtmlDocument({
      routePath: route.path,
      lang: rendered.lang,
      title: rendered.title,
      canonicalUrl: rendered.canonicalUrl,
      metaTags: rendered.metaTags,
      jsonLd: rendered.jsonLd,
      preservedHeadTags: isBlogRoute
        ? preservedBlogHeadTags
        : isCommunityRoute
          ? preservedCommunityHeadTags
          : preservedHeadTags,
      appHtml: rendered.appHtml,
      bodyScripts,
      initialDataScript: rendered.includeInitialData ? initialDataTag : ''
    });

    const outPath = resolveDistOutputPath(route.path);
    fs.mkdirSync(path.dirname(outPath), { recursive: true });
    fs.writeFileSync(outPath, html, 'utf8');
    renderedCount++;
  }

  // Generate scoped dynamic shells for /community/post/* and /community/@*
  // (No conflicting /community canonical or /loading og:url; valid generic Organization/WebSite JSON-LD.)
  if (typeof ssrMod.renderCommunityShell === 'function') {
    const postShell = await ssrMod.renderCommunityShell('post', snapshot.apiData);
    const postShellMeta = (postShell.metaTags || []).filter(
      t => t.attrValue !== 'og:url' && !String(t.content || '').includes('/loading')
    );
    fs.writeFileSync(
      path.join(DIST_DIR, 'community-post-shell.html'),
      buildHtmlDocument({
        routePath: '/community/post',
        lang: postShell.lang,
        title: postShell.title,
        canonicalUrl: '',
        metaTags: postShellMeta,
        jsonLd: postShell.jsonLd,
        preservedHeadTags: preservedCommunityHeadTags,
        appHtml: postShell.appHtml,
        bodyScripts,
        initialDataScript: ''
      }),
      'utf8'
    );

    const profileShell = await ssrMod.renderCommunityShell('profile', snapshot.apiData);
    const profileShellMeta = (profileShell.metaTags || []).filter(
      t => t.attrValue !== 'og:url' && !String(t.content || '').includes('/loading')
    );
    fs.writeFileSync(
      path.join(DIST_DIR, 'community-profile-shell.html'),
      buildHtmlDocument({
        routePath: '/community/@profile',
        lang: profileShell.lang,
        title: profileShell.title,
        canonicalUrl: '',
        metaTags: profileShellMeta,
        jsonLd: profileShell.jsonLd,
        preservedHeadTags: preservedCommunityHeadTags,
        appHtml: profileShell.appHtml,
        bodyScripts,
        initialDataScript: ''
      }),
      'utf8'
    );
  }

  // Optional build-time pre-rendering for public Firestore Community posts & profiles
  // when VITE_FIREBASE_PROJECT_ID is configured in build environment.
  const fbProjectId = readBuildEnv('VITE_FIREBASE_PROJECT_ID');
  const fbEmulator = readBuildEnv('VITE_FIREBASE_USE_EMULATOR').toLowerCase() === 'true';
  let publicCommunityPreRendered = 0;

  if (fbProjectId && !fbEmulator) {
    try {
      const { approvedPosts, publicProfiles } = await tryFetchPublicCommunityDocs(fbProjectId);
      const SITE_ORIGIN = 'https://sainiwalaa-deals-27762.web.app';
      const postShell = typeof ssrMod.renderCommunityShell === 'function'
        ? await ssrMod.renderCommunityShell('post', snapshot.apiData)
        : null;
      const profileShell = typeof ssrMod.renderCommunityShell === 'function'
        ? await ssrMod.renderCommunityShell('profile', snapshot.apiData)
        : null;

      if (postShell) {
        for (const p of approvedPosts) {
          if (!p.id || !p.title || !/^[a-zA-Z0-9_-]{2,120}$/.test(p.id)) continue;
          const postUrl = `${SITE_ORIGIN}/community/post/${encodeURIComponent(p.id)}`;
          const plainBody = String(p.body || '').replace(/\*\*/g, '').replace(/\s+/g, ' ').trim();
          const desc = plainBody.length > 158 ? `${plainBody.slice(0, 155).trim()}...` : plainBody;
          const title = `${p.title} – SAINIWALAA`.slice(0, 70);
          const metaTags = [
            { attrName: 'name', attrValue: 'description', content: desc },
            { attrName: 'name', attrValue: 'robots', content: 'index, follow' },
            { attrName: 'property', attrValue: 'og:site_name', content: 'SAINIWALAA Deals' },
            { attrName: 'property', attrValue: 'og:type', content: 'article' },
            { attrName: 'property', attrValue: 'og:title', content: title },
            { attrName: 'property', attrValue: 'og:description', content: desc },
            { attrName: 'property', attrValue: 'og:url', content: postUrl },
            { attrName: 'property', attrValue: 'og:image', content: `${SITE_ORIGIN}/og-deals-banner.png` },
            { attrName: 'name', attrValue: 'twitter:card', content: 'summary_large_image' },
            { attrName: 'name', attrValue: 'twitter:title', content: title },
            { attrName: 'name', attrValue: 'twitter:description', content: desc },
            { attrName: 'name', attrValue: 'twitter:image', content: `${SITE_ORIGIN}/og-deals-banner.png` }
          ];
          const outFile = path.join(DIST_DIR, 'community', 'post', `${p.id}.html`);
          fs.mkdirSync(path.dirname(outFile), { recursive: true });
          fs.writeFileSync(
            outFile,
            buildHtmlDocument({
              routePath: `/community/post/${p.id}`,
              lang: 'hi',
              title,
              canonicalUrl: postUrl,
              metaTags,
              jsonLd: postShell.jsonLd,
              preservedHeadTags: preservedCommunityHeadTags,
              appHtml: postShell.appHtml,
              bodyScripts,
              initialDataScript: ''
            }),
            'utf8'
          );
          publicCommunityPreRendered++;
        }
      }

      if (profileShell) {
        const postCountByUid = new Map();
        approvedPosts.forEach(p => {
          postCountByUid.set(p.authorUid, (postCountByUid.get(p.authorUid) || 0) + 1);
        });
        for (const prof of publicProfiles) {
          const uname = String(prof.username || '').trim().toLowerCase();
          if (
            !uname ||
            !/^[a-z0-9._]{3,30}$/.test(uname) ||
            uname.startsWith('.') ||
            uname.endsWith('.') ||
            uname.includes('..')
          ) {
            continue;
          }
          const count = postCountByUid.get(prof.uid) || 0;
          const bio = String(prof.bio || '').trim();
          const isThin = count === 0 && !bio;
          const profUrl = `${SITE_ORIGIN}/community/@${prof.username}`;
          const title = `${prof.displayName || prof.username} (@${prof.username}) – SAINIWALAA`.slice(0, 70);
          const desc = (bio || `${prof.displayName || prof.username} (@${prof.username}) member profile on SAINIWALAA Community.`).slice(0, 158);
          const metaTags = [
            { attrName: 'name', attrValue: 'description', content: desc },
            { attrName: 'name', attrValue: 'robots', content: isThin ? 'noindex, follow' : 'index, follow' },
            { attrName: 'property', attrValue: 'og:site_name', content: 'SAINIWALAA Deals' },
            { attrName: 'property', attrValue: 'og:type', content: 'profile' },
            { attrName: 'property', attrValue: 'og:title', content: title },
            { attrName: 'property', attrValue: 'og:description', content: desc },
            { attrName: 'property', attrValue: 'og:url', content: profUrl },
            { attrName: 'property', attrValue: 'og:image', content: prof.avatarUrl || `${SITE_ORIGIN}/og-deals-banner.png` },
            { attrName: 'name', attrValue: 'twitter:card', content: 'summary' },
            { attrName: 'name', attrValue: 'twitter:title', content: title },
            { attrName: 'name', attrValue: 'twitter:description', content: desc },
            { attrName: 'name', attrValue: 'twitter:image', content: prof.avatarUrl || `${SITE_ORIGIN}/og-deals-banner.png` }
          ];
          const outFile = path.join(DIST_DIR, 'community', `@${prof.username}.html`);
          fs.mkdirSync(path.dirname(outFile), { recursive: true });
          fs.writeFileSync(
            outFile,
            buildHtmlDocument({
              routePath: `/community/@${prof.username}`,
              lang: 'hi',
              title,
              canonicalUrl: profUrl,
              metaTags,
              jsonLd: profileShell.jsonLd,
              preservedHeadTags: preservedCommunityHeadTags,
              appHtml: profileShell.appHtml,
              bodyScripts,
              initialDataScript: ''
            }),
            'utf8'
          );
          publicCommunityPreRendered++;
        }
      }
    } catch (err) {
      console.warn(`Optional public Community pre-render skipped: ${err?.message || err}`);
    }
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

  console.log(
    `Pre-rendered ${renderedCount} static HTML pages + community shells + dist/404.html (public community snapshot pages: ${publicCommunityPreRendered}).`
  );
}

runPrerender().catch(err => {
  console.error(`Pre-render failed: ${err?.stack || err?.message || err}`);
  process.exit(1);
});
