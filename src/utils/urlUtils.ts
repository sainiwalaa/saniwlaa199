import { Product } from '../types/deals';
import { CommunitySubRoute } from '../types/community';
import { isValidUsernameFormat } from './communitySafeUtils';
import { getStableId } from './productUtils';
import { isProgrammaticScrollActive, saveScrollForLocation } from './navigationState';

export const SITE_ORIGIN = 'https://sainiwalaa-deals-27762.web.app';

export type InfoPageSlug =
  | 'about-us'
  | 'contact-us'
  | 'privacy-policy'
  | 'affiliate-disclosure'
  | 'terms-and-conditions';

export const INFO_PAGE_SLUGS: InfoPageSlug[] = [
  'about-us',
  'contact-us',
  'privacy-policy',
  'affiliate-disclosure',
  'terms-and-conditions'
];

export type AppRoute =
  | { type: 'home' }
  | { type: 'page'; slug: InfoPageSlug }
  | { type: 'category'; param: string }
  | { type: 'product'; param: string }
  | { type: 'resources' }
  | { type: 'sarkari-kaam' }
  | { type: 'blog'; slug: string }
  | { type: 'community'; subRoute: CommunitySubRoute }
  | { type: 'not-found' };

export function slugify(text: string): string {
  return text
    .toLowerCase()
    .trim()
    .replace(/['’`]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

export function getCategorySlug(category: string): string {
  return slugify(category);
}

export function getCategoryPath(category: string): string {
  const s = getCategorySlug(category);
  return s ? `/category/${s}` : '/';
}

export function getInfoPagePath(slug: InfoPageSlug): string {
  return `/${slug}`;
}

export function getResourcesPath(): string {
  return '/resources';
}

export function getSarkariKaamPath(): string {
  return '/sarkari-kaam';
}

export function getBlogArticlePath(slug: string): string {
  return `/blog/${slug}`;
}

export function getCommunityPath(): string {
  return '/community';
}

export function getCommunityProfilePath(username: string): string {
  const clean = username.trim().replace(/^@+/, '').toLowerCase();
  return `/community/@${clean}`;
}

export function getCommunityPostPath(postId: string): string {
  return `/community/post/${encodeURIComponent(postId.trim())}`;
}

export function getProductUrlSlug(product: Product, index: number): string {
  const stableId = getStableId(product, index);
  const nameSlug = slugify(product.NAME || '').slice(0, 60).replace(/-+$/g, '');
  return nameSlug ? `${nameSlug}--${stableId}` : stableId;
}

export function getProductPath(product: Product, index: number): string {
  return `/product/${getProductUrlSlug(product, index)}`;
}

export function findProductByUrlParam(products: Product[], rawParam: string): Product | null {
  let param = rawParam.trim();
  try {
    param = decodeURIComponent(param);
  } catch {
    // Keep raw param if malformed URI encoding
  }
  if (!param) return null;

  const idPart = param.includes('--') ? param.split('--').pop() || param : param;

  // 1. Exact stable ID match
  for (let i = 0; i < products.length; i++) {
    const stableId = getStableId(products[i], i);
    if (stableId === idPart || stableId === param) {
      return products[i];
    }
  }

  // 2. Case-insensitive stable ID match
  const lowerId = idPart.toLowerCase();
  for (let i = 0; i < products.length; i++) {
    if (getStableId(products[i], i).toLowerCase() === lowerId) {
      return products[i];
    }
  }

  // 3. Fallback slug match by product name
  const targetSlug = slugify(param);
  if (targetSlug) {
    for (let i = 0; i < products.length; i++) {
      if (slugify(products[i].NAME || '') === targetSlug) {
        return products[i];
      }
    }
  }

  return null;
}

export function findCategoryByUrlParam(categories: string[], rawParam: string): string | null {
  let param = rawParam.trim();
  try {
    param = decodeURIComponent(param);
  } catch {
    // Keep raw param
  }
  if (!param) return null;

  const targetSlug = slugify(param);
  const targetCompact = targetSlug.replace(/-/g, '');
  const lowerParam = param.toLowerCase();

  const realCategories = categories.filter(c => c !== 'All');

  // 1. Exact case-insensitive or exact slug match
  for (const cat of realCategories) {
    if (cat.toLowerCase() === lowerParam || getCategorySlug(cat) === targetSlug) {
      return cat;
    }
  }

  // 2. Hyphen-insensitive / simple plural-singular match
  for (const cat of realCategories) {
    const catCompact = getCategorySlug(cat).replace(/-/g, '');
    if (
      catCompact === targetCompact ||
      catCompact === `${targetCompact}s` ||
      `${catCompact}s` === targetCompact
    ) {
      return cat;
    }
  }

  return null;
}

export function parseRouteFromPathname(pathname: string): AppRoute {
  const clean = pathname.replace(/\/+$/, '') || '/';
  const lowerClean = clean.toLowerCase();

  const matchedSlug = INFO_PAGE_SLUGS.find(slug => lowerClean === `/${slug}`);
  if (matchedSlug) {
    return { type: 'page', slug: matchedSlug };
  }

  if (lowerClean === '/resources') {
    return { type: 'resources' };
  }

  if (lowerClean === '/sarkari-kaam') {
    return { type: 'sarkari-kaam' };
  }

  if (lowerClean === '/community') {
    return { type: 'community', subRoute: { kind: 'hub' } };
  }

  if (lowerClean.startsWith('/community/')) {
    const rest = clean.slice('/community/'.length).replace(/\/+$/, '');
    if (rest.startsWith('@')) {
      const uname = rest.slice(1).trim().toLowerCase();
      if (isValidUsernameFormat(uname)) {
        return { type: 'community', subRoute: { kind: 'profile', username: uname } };
      }
      return { type: 'not-found' };
    }
    if (rest.toLowerCase().startsWith('post/')) {
      const postId = rest.slice('post/'.length).trim();
      if (postId && !postId.includes('/')) {
        return { type: 'community', subRoute: { kind: 'post', postId } };
      }
      return { type: 'not-found' };
    }
    return { type: 'not-found' };
  }

  if (lowerClean.startsWith('/blog/')) {
    const slug = clean.slice('/blog/'.length).replace(/\/+$/, '');
    if (slug) return { type: 'blog', slug };
  }

  if (lowerClean.startsWith('/product/')) {
    const param = clean.slice('/product/'.length).replace(/\/+$/, '');
    if (param) return { type: 'product', param };
  }

  if (lowerClean.startsWith('/category/')) {
    const param = clean.slice('/category/'.length).replace(/\/+$/, '');
    if (param) return { type: 'category', param };
  }

  if (isValidHomePathname(clean)) {
    return { type: 'home' };
  }

  return { type: 'not-found' };
}

export function isValidHomePathname(pathname: string): boolean {
  const clean = (pathname.replace(/\/+$/, '') || '/').toLowerCase();
  return clean === '/' || clean === '/index.html';
}

export function navigateToPath(
  path: string,
  replace = false,
  extraState?: Record<string, unknown>,
  skipScrollSave = false
): void {
  const target = path || '/';
  const current = window.location.pathname + window.location.search + window.location.hash;
  if (current === target) return;

  const state = extraState ? { path: target, ...extraState } : { path: target };
  if (replace) {
    window.history.replaceState(state, '', target);
  } else {
    if (!skipScrollSave && !isProgrammaticScrollActive()) {
      saveScrollForLocation(current);
    }
    window.history.pushState(state, '', target);
  }
}

export function parseQueryFilterParams(search: string): {
  category: string | null;
  store: string | null;
  query: string | null;
} {
  if (!search) return { category: null, store: null, query: null };
  try {
    const params = new URLSearchParams(search);
    const category = params.get('category')?.trim() || null;
    const store = (params.get('store') || params.get('market'))?.trim() || null;
    const query = (params.get('q') || params.get('search'))?.trim() || null;
    return { category, store, query };
  } catch {
    return { category: null, store: null, query: null };
  }
}
