export interface SiteActivityStats {
  visitors: number;
  productViews: number;
  marketplaceClicks: number;
}

const ACTIVITY_STORAGE_KEY = 'sainiwalaa_site_activity_v1';
const SESSION_VISITED_KEY = 'sainiwalaa_session_counted_v1';

const DEFAULT_STATS: SiteActivityStats = {
  visitors: 1,
  productViews: 0,
  marketplaceClicks: 0
};

export function getSiteActivity(): SiteActivityStats {
  try {
    const raw = localStorage.getItem(ACTIVITY_STORAGE_KEY);
    if (!raw) return { ...DEFAULT_STATS };
    const parsed = JSON.parse(raw);
    return {
      visitors: typeof parsed?.visitors === 'number' && parsed.visitors >= 1 ? parsed.visitors : 1,
      productViews: typeof parsed?.productViews === 'number' && parsed.productViews >= 0 ? parsed.productViews : 0,
      marketplaceClicks:
        typeof parsed?.marketplaceClicks === 'number' && parsed.marketplaceClicks >= 0
          ? parsed.marketplaceClicks
          : 0
    };
  } catch {
    return { ...DEFAULT_STATS };
  }
}

function saveSiteActivity(stats: SiteActivityStats): void {
  try {
    localStorage.setItem(ACTIVITY_STORAGE_KEY, JSON.stringify(stats));
  } catch {
    // Ignore storage quota errors
  }
}

export function recordSessionVisit(): SiteActivityStats {
  const current = getSiteActivity();
  try {
    if (!sessionStorage.getItem(SESSION_VISITED_KEY)) {
      sessionStorage.setItem(SESSION_VISITED_KEY, '1');
      const raw = localStorage.getItem(ACTIVITY_STORAGE_KEY);
      const next: SiteActivityStats = raw
        ? { ...current, visitors: current.visitors + 1 }
        : { ...current, visitors: 1 };
      saveSiteActivity(next);
      return next;
    }
  } catch {
    // Fallback if sessionStorage is unavailable
  }
  return current;
}

export function recordProductView(): SiteActivityStats {
  const current = getSiteActivity();
  const next: SiteActivityStats = {
    ...current,
    productViews: current.productViews + 1
  };
  saveSiteActivity(next);
  return next;
}

export function recordMarketplaceClick(): SiteActivityStats {
  const current = getSiteActivity();
  const next: SiteActivityStats = {
    ...current,
    marketplaceClicks: current.marketplaceClicks + 1
  };
  saveSiteActivity(next);
  return next;
}
