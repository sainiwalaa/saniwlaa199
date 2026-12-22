import type { SortOption } from '../types/deals';

const SCROLL_MAP_KEY = 'sainiwalaa_scroll_map_v1';
const FILTER_MAP_KEY = 'sainiwalaa_filter_state_v1';
const MAX_SCROLL_ENTRIES = 50;
const MAX_FILTER_ENTRIES = 20;

export interface SavedDealsFilterState {
  searchQuery: string;
  selectedMarket: string;
  sortOption: SortOption;
  onlyTopPicks: boolean;
  onlyWishlist: boolean;
  updatedAt: number;
}

const VALID_SORT_OPTIONS: ReadonlySet<SortOption> = new Set<SortOption>([
  'smart',
  'discount-high',
  'price-low',
  'price-high',
  'rating-high'
]);

let scrollRestorationConfigured = false;
let programmaticScrollActive = false;
let cleanupProgrammaticScroll: (() => void) | null = null;

export type ScrollRestoreResult = 'done' | 'cancelled' | 'timeout';

export function isProgrammaticScrollActive(): boolean {
  return programmaticScrollActive;
}

export function clearProgrammaticScrollGuard(): void {
  if (cleanupProgrammaticScroll) {
    cleanupProgrammaticScroll();
    cleanupProgrammaticScroll = null;
  }
  programmaticScrollActive = false;
}

/**
 * Scrolls the window to top while suppressing debounced scroll-position saves
 * so intermediate scroll coordinates are never recorded under a destination route.
 */
export function scrollToTopForNavigation(behavior: ScrollBehavior = 'auto'): () => void {
  if (typeof window === 'undefined') {
    return () => {};
  }

  clearProgrammaticScrollGuard();
  programmaticScrollActive = true;

  let stopped = false;
  let rafId = 0;
  let timeoutId: ReturnType<typeof setTimeout> | null = null;

  const stop = () => {
    if (stopped) return;
    stopped = true;
    if (rafId) window.cancelAnimationFrame(rafId);
    if (timeoutId) clearTimeout(timeoutId);
    window.removeEventListener('wheel', stop);
    window.removeEventListener('touchstart', stop);
    window.removeEventListener('pointerdown', stop);
    window.removeEventListener('keydown', handleKeyCancel);
    window.removeEventListener('scroll', handleScrollSettle);
    window.removeEventListener('scrollend', stop);
    if (cleanupProgrammaticScroll === stop) {
      cleanupProgrammaticScroll = null;
    }
    programmaticScrollActive = false;
  };

  const handleKeyCancel = (e: KeyboardEvent) => {
    if (
      e.key === 'ArrowDown' ||
      e.key === 'ArrowUp' ||
      e.key === 'PageDown' ||
      e.key === 'PageUp' ||
      e.key === 'Home' ||
      e.key === 'End' ||
      e.key === ' '
    ) {
      stop();
    }
  };

  const handleScrollSettle = () => {
    if (window.scrollY <= 4) {
      stop();
    }
  };

  cleanupProgrammaticScroll = stop;
  window.scrollTo({ top: 0, left: 0, behavior });

  if (behavior === 'auto') {
    rafId = window.requestAnimationFrame(() => {
      stop();
    });
    timeoutId = setTimeout(stop, 120);
  } else {
    if (window.scrollY <= 4) {
      stop();
    } else {
      window.addEventListener('wheel', stop, { passive: true });
      window.addEventListener('touchstart', stop, { passive: true });
      window.addEventListener('pointerdown', stop, { passive: true });
      window.addEventListener('keydown', handleKeyCancel);
      window.addEventListener('scroll', handleScrollSettle, { passive: true });
      window.addEventListener('scrollend', stop, { passive: true });
      timeoutId = setTimeout(stop, 1000);
    }
  }

  return stop;
}

export function configureManualScrollRestoration(): void {
  if (typeof window === 'undefined' || scrollRestorationConfigured) return;
  scrollRestorationConfigured = true;
  try {
    if ('scrollRestoration' in window.history) {
      window.history.scrollRestoration = 'manual';
    }
  } catch {
    // Ignore browsers that block scrollRestoration assignment
  }
}

export function getLocationKey(): string {
  if (typeof window === 'undefined') return '/';
  return `${window.location.pathname}${window.location.search}${window.location.hash}`;
}

export function getFilterRouteKey(pathname?: string): string {
  const raw = pathname || (typeof window !== 'undefined' ? window.location.pathname : '/');
  return (raw.replace(/\/+$/, '') || '/').toLowerCase();
}

export function isReloadNavigation(): boolean {
  if (typeof window === 'undefined' || typeof performance === 'undefined') return false;
  try {
    const entries = performance.getEntriesByType?.('navigation') as PerformanceNavigationTiming[] | undefined;
    if (entries && entries.length > 0 && entries[0]?.type) {
      return entries[0].type === 'reload';
    }
    const legacy = (performance as Performance & { navigation?: { type?: number } }).navigation;
    return legacy?.type === 1;
  } catch {
    return false;
  }
}

function readSessionMap<T>(storageKey: string): Record<string, T> {
  if (typeof window === 'undefined') return {};
  try {
    const raw = window.sessionStorage.getItem(storageKey);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
      return parsed as Record<string, T>;
    }
  } catch {
    // Ignore private mode or quota errors
  }
  return {};
}

function writeSessionMap<T>(storageKey: string, map: Record<string, T>): void {
  if (typeof window === 'undefined') return;
  try {
    window.sessionStorage.setItem(storageKey, JSON.stringify(map));
  } catch {
    // Ignore private mode or quota errors
  }
}

export function saveScrollForLocation(key?: string, scrollY?: number): void {
  if (typeof window === 'undefined') return;
  const targetKey = key || getLocationKey();
  const y = typeof scrollY === 'number' ? scrollY : window.scrollY;
  if (!Number.isFinite(y) || y < 0) return;

  const map = readSessionMap<{ y: number; t: number }>(SCROLL_MAP_KEY);
  map[targetKey] = { y: Math.round(y), t: Date.now() };

  const entries = Object.entries(map);
  if (entries.length > MAX_SCROLL_ENTRIES) {
    entries.sort((a, b) => (b[1]?.t || 0) - (a[1]?.t || 0));
    const trimmed: Record<string, { y: number; t: number }> = {};
    for (const [k, v] of entries.slice(0, MAX_SCROLL_ENTRIES)) {
      trimmed[k] = v;
    }
    writeSessionMap(SCROLL_MAP_KEY, trimmed);
    return;
  }

  writeSessionMap(SCROLL_MAP_KEY, map);
}

export function getSavedScrollForLocation(key?: string): number | null {
  if (typeof window === 'undefined') return null;
  const targetKey = key || getLocationKey();
  const map = readSessionMap<{ y: number; t: number }>(SCROLL_MAP_KEY);
  const entry = map[targetKey];
  if (!entry || typeof entry.y !== 'number' || !Number.isFinite(entry.y) || entry.y < 0) {
    return null;
  }
  return entry.y;
}

export function clearSavedScrollForLocation(key?: string): void {
  if (typeof window === 'undefined') return;
  const targetKey = key || getLocationKey();
  const map = readSessionMap<{ y: number; t: number }>(SCROLL_MAP_KEY);
  if (targetKey in map) {
    delete map[targetKey];
    writeSessionMap(SCROLL_MAP_KEY, map);
  }
}

/**
 * Restores window scroll position once layout/data stabilizes.
 * Cancels immediately if the user scrolls/interacts or route changes.
 */
export function restoreScrollWhenStable(
  targetY: number,
  isCancelled?: () => boolean,
  onDone?: (result: ScrollRestoreResult) => void
): () => void {
  if (typeof window === 'undefined' || !Number.isFinite(targetY) || targetY <= 0) {
    onDone?.('done');
    return () => {};
  }

  let stopped = false;
  let rafId = 0;
  let timeoutId: ReturnType<typeof setTimeout> | null = null;
  let attempts = 0;
  const maxAttempts = 28; // ~2.8s max retry window
  const deadline = Date.now() + 3000;

  const stop = (result: ScrollRestoreResult = 'cancelled') => {
    if (stopped) return;
    stopped = true;
    if (rafId) window.cancelAnimationFrame(rafId);
    if (timeoutId) clearTimeout(timeoutId);
    window.removeEventListener('wheel', handleUserCancel);
    window.removeEventListener('touchstart', handleUserCancel);
    window.removeEventListener('pointerdown', handleUserCancel);
    window.removeEventListener('keydown', handleKeyCancel);
    onDone?.(result);
  };

  const handleUserCancel = () => {
    stop('cancelled');
  };

  const handleKeyCancel = (e: KeyboardEvent) => {
    if (
      e.key === 'ArrowDown' ||
      e.key === 'ArrowUp' ||
      e.key === 'PageDown' ||
      e.key === 'PageUp' ||
      e.key === 'Home' ||
      e.key === 'End' ||
      e.key === ' '
    ) {
      stop('cancelled');
    }
  };

  window.addEventListener('wheel', handleUserCancel, { passive: true });
  window.addEventListener('touchstart', handleUserCancel, { passive: true });
  window.addEventListener('pointerdown', handleUserCancel, { passive: true });
  window.addEventListener('keydown', handleKeyCancel);

  const attemptRestore = () => {
    if (stopped || (isCancelled && isCancelled())) {
      stop('cancelled');
      return;
    }

    attempts += 1;
    const maxScrollable = Math.max(
      0,
      document.documentElement.scrollHeight - window.innerHeight
    );

    if (maxScrollable >= targetY - 4) {
      window.scrollTo({ top: targetY, left: 0, behavior: 'auto' });
      // Verify after one frame that late layout didn't bounce it away
      rafId = window.requestAnimationFrame(() => {
        if (!stopped && !(isCancelled && isCancelled()) && Math.abs(window.scrollY - targetY) > 12) {
          window.scrollTo({ top: targetY, left: 0, behavior: 'auto' });
        }
        stop('done');
      });
      return;
    }

    // Scroll as far as currently available so user isn't stuck at 0 while retrying
    if (attempts === 1 && maxScrollable > 0) {
      window.scrollTo({ top: Math.min(targetY, maxScrollable), left: 0, behavior: 'auto' });
    }

    if (attempts >= maxAttempts || Date.now() >= deadline) {
      if (maxScrollable > 0) {
        window.scrollTo({ top: Math.min(targetY, maxScrollable), left: 0, behavior: 'auto' });
      }
      stop('timeout');
      return;
    }

    timeoutId = setTimeout(() => {
      rafId = window.requestAnimationFrame(attemptRestore);
    }, attempts < 8 ? 60 : 140);
  };

  rafId = window.requestAnimationFrame(attemptRestore);
  return () => stop('cancelled');
}

export function saveDealsFilterState(
  state: Omit<SavedDealsFilterState, 'updatedAt'>,
  pathname?: string
): void {
  if (typeof window === 'undefined') return;
  const routeKey = getFilterRouteKey(pathname);
  const map = readSessionMap<SavedDealsFilterState>(FILTER_MAP_KEY);

  const isDefault =
    !state.searchQuery.trim() &&
    state.selectedMarket === 'All' &&
    state.sortOption === 'smart' &&
    !state.onlyTopPicks &&
    !state.onlyWishlist;

  if (isDefault) {
    if (routeKey in map) {
      delete map[routeKey];
      writeSessionMap(FILTER_MAP_KEY, map);
    }
    return;
  }

  map[routeKey] = {
    searchQuery: state.searchQuery.slice(0, 120),
    selectedMarket: state.selectedMarket || 'All',
    sortOption: VALID_SORT_OPTIONS.has(state.sortOption) ? state.sortOption : 'smart',
    onlyTopPicks: Boolean(state.onlyTopPicks),
    onlyWishlist: Boolean(state.onlyWishlist),
    updatedAt: Date.now()
  };

  const entries = Object.entries(map);
  if (entries.length > MAX_FILTER_ENTRIES) {
    entries.sort((a, b) => (b[1]?.updatedAt || 0) - (a[1]?.updatedAt || 0));
    const trimmed: Record<string, SavedDealsFilterState> = {};
    for (const [k, v] of entries.slice(0, MAX_FILTER_ENTRIES)) {
      trimmed[k] = v;
    }
    writeSessionMap(FILTER_MAP_KEY, trimmed);
    return;
  }

  writeSessionMap(FILTER_MAP_KEY, map);
}

export function readDealsFilterState(pathname?: string): SavedDealsFilterState | null {
  if (typeof window === 'undefined') return null;
  const routeKey = getFilterRouteKey(pathname);
  const map = readSessionMap<SavedDealsFilterState>(FILTER_MAP_KEY);
  const saved = map[routeKey];
  if (!saved || typeof saved !== 'object') return null;

  return {
    searchQuery: typeof saved.searchQuery === 'string' ? saved.searchQuery.slice(0, 120) : '',
    selectedMarket: typeof saved.selectedMarket === 'string' && saved.selectedMarket.trim()
      ? saved.selectedMarket
      : 'All',
    sortOption: VALID_SORT_OPTIONS.has(saved.sortOption) ? saved.sortOption : 'smart',
    onlyTopPicks: Boolean(saved.onlyTopPicks),
    onlyWishlist: Boolean(saved.onlyWishlist),
    updatedAt: typeof saved.updatedAt === 'number' ? saved.updatedAt : 0
  };
}

export function clearDealsFilterState(pathname?: string): void {
  if (typeof window === 'undefined') return;
  const routeKey = getFilterRouteKey(pathname);
  const map = readSessionMap<SavedDealsFilterState>(FILTER_MAP_KEY);
  if (routeKey in map) {
    delete map[routeKey];
    writeSessionMap(FILTER_MAP_KEY, map);
  }
}
