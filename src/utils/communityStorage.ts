import {
  CommunityCategoryId,
  CommunityFeedTab,
  CommunityTextColor
} from '../types/community';
import { isValidUsernameFormat } from './communitySafeUtils';

export interface StorageLike {
  getItem: (key: string) => string | null;
  setItem: (key: string, value: string) => void;
  removeItem: (key: string) => void;
}

export const COMMUNITY_UI_STATE_KEY = 'sainiwalaa:community:ui:v1';
export const COMMUNITY_CREATE_DRAFT_KEY = 'sainiwalaa:community:draft:create:v1';
export const COMMUNITY_UI_STATE_TTL_MS = 24 * 60 * 60 * 1000;
export const COMMUNITY_DRAFT_TTL_MS = 7 * 24 * 60 * 60 * 1000;

const VALID_TABS = new Set<CommunityFeedTab>([
  'all',
  'following',
  'sarkari-naukri',
  'shopping-deals',
  'gyan-tech',
  'questions-answers',
  'general',
  'members',
  'contributors',
  'my-posts',
  'admin'
]);

const VALID_CATEGORIES = new Set<CommunityCategoryId>([
  'sarkari-naukri',
  'shopping-deals',
  'gyan-tech',
  'questions-answers',
  'general'
]);

const VALID_COLORS = new Set<CommunityTextColor>([
  'default',
  'navy',
  'amber',
  'emerald',
  'rose',
  'indigo'
]);

export interface CommunityUiStateSnapshot {
  version: 1;
  activeTab: CommunityFeedTab;
  lastSubPath: string;
  scrollY: number;
  updatedAt: number;
}

export interface CommunityPostDraft {
  version: 1;
  mode: 'create' | 'edit';
  postId: string | null;
  uid: string;
  category: CommunityCategoryId;
  title: string;
  body: string;
  textColor: CommunityTextColor;
  rating: number | null;
  externalLink: string;
  externalLinkLabel: string;
  imageUrls: string[];
  tagsInput: string;
  updatedAt: number;
}

function getDefaultStorage(): StorageLike | null {
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      return window.localStorage;
    }
  } catch {
    return null;
  }
  return null;
}

export function getEditDraftKey(postId: string): string {
  const clean = String(postId || '').replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 120);
  return `sainiwalaa:community:draft:edit:${clean}:v1`;
}

export function getDraftStorageKey(postId?: string | null): string {
  return postId ? getEditDraftKey(postId) : COMMUNITY_CREATE_DRAFT_KEY;
}

export function isValidCommunitySubPath(path: string): boolean {
  const trimmed = String(path || '').trim();
  if (trimmed === '/community') return true;
  if (trimmed.startsWith('/community/@') && isValidUsernameFormat(trimmed.slice('/community/@'.length))) {
    return true;
  }
  if (/^\/community\/post\/[a-zA-Z0-9_-]{2,120}$/.test(trimmed)) return true;
  return false;
}

export function sanitizeRestoredTab(
  tab: unknown,
  eligibility: { isSignedIn: boolean; isAdmin: boolean }
): CommunityFeedTab {
  if (typeof tab !== 'string' || !VALID_TABS.has(tab as CommunityFeedTab)) {
    return 'all';
  }
  const typed = tab as CommunityFeedTab;
  if (typed === 'admin' && !eligibility.isAdmin) {
    return 'all';
  }
  if (typed === 'my-posts' && !eligibility.isSignedIn) {
    return 'all';
  }
  if (typed === 'following' && !eligibility.isSignedIn) {
    return 'all';
  }
  return typed;
}

export function saveCommunityUiState(
  input: {
    activeTab: CommunityFeedTab;
    lastSubPath: string;
    scrollY: number;
  },
  storage: StorageLike | null = getDefaultStorage(),
  now = Date.now()
): { ok: boolean; error?: string } {
  if (!storage) return { ok: false, error: 'Storage unavailable' };

  const safeTab = VALID_TABS.has(input.activeTab) ? input.activeTab : 'all';
  const safePath = isValidCommunitySubPath(input.lastSubPath) ? input.lastSubPath : '/community';
  const safeScrollY =
    typeof input.scrollY === 'number' && Number.isFinite(input.scrollY)
      ? Math.max(0, Math.min(25000, Math.round(input.scrollY)))
      : 0;

  const payload: CommunityUiStateSnapshot = {
    version: 1,
    activeTab: safeTab,
    lastSubPath: safePath,
    scrollY: safeScrollY,
    updatedAt: now
  };

  try {
    storage.setItem(COMMUNITY_UI_STATE_KEY, JSON.stringify(payload));
    return { ok: true };
  } catch (err) {
    const isQuota =
      err instanceof Error &&
      (err.name === 'QuotaExceededError' || err.message.toLowerCase().includes('quota'));
    return {
      ok: false,
      error: isQuota ? 'ब्राउज़र स्टोरेज भर गया है।' : 'स्टेट सेव नहीं हो सका।'
    };
  }
}

export function loadCommunityUiState(
  eligibility: { isSignedIn: boolean; isAdmin: boolean },
  storage: StorageLike | null = getDefaultStorage(),
  now = Date.now()
): CommunityUiStateSnapshot | null {
  if (!storage) return null;
  try {
    const raw = storage.getItem(COMMUNITY_UI_STATE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<CommunityUiStateSnapshot>;
    if (!parsed || parsed.version !== 1 || typeof parsed.updatedAt !== 'number') {
      storage.removeItem(COMMUNITY_UI_STATE_KEY);
      return null;
    }
    if (now - parsed.updatedAt > COMMUNITY_UI_STATE_TTL_MS || now < parsed.updatedAt - 60_000) {
      storage.removeItem(COMMUNITY_UI_STATE_KEY);
      return null;
    }

    const activeTab = sanitizeRestoredTab(parsed.activeTab, eligibility);
    const lastSubPath =
      typeof parsed.lastSubPath === 'string' && isValidCommunitySubPath(parsed.lastSubPath)
        ? parsed.lastSubPath
        : '/community';
    const scrollY =
      typeof parsed.scrollY === 'number' && Number.isFinite(parsed.scrollY)
        ? Math.max(0, Math.min(25000, Math.round(parsed.scrollY)))
        : 0;

    return {
      version: 1,
      activeTab,
      lastSubPath,
      scrollY,
      updatedAt: parsed.updatedAt
    };
  } catch {
    try {
      storage.removeItem(COMMUNITY_UI_STATE_KEY);
    } catch {
      // Ignore cleanup error
    }
    return null;
  }
}

export function clearCommunityLastSubPath(
  storage: StorageLike | null = getDefaultStorage(),
  now = Date.now()
): void {
  if (!storage) return;
  try {
    const raw = storage.getItem(COMMUNITY_UI_STATE_KEY);
    if (!raw) return;
    const parsed = JSON.parse(raw) as Partial<CommunityUiStateSnapshot>;
    if (!parsed || parsed.version !== 1) return;
    saveCommunityUiState(
      {
        activeTab: VALID_TABS.has(parsed.activeTab as CommunityFeedTab)
          ? (parsed.activeTab as CommunityFeedTab)
          : 'all',
        lastSubPath: '/community',
        scrollY: typeof parsed.scrollY === 'number' ? parsed.scrollY : 0
      },
      storage,
      now
    );
  } catch {
    // Ignore
  }
}

export function hasMeaningfulDraftContent(draft: {
  title: string;
  body: string;
  externalLink: string;
  externalLinkLabel: string;
  imageUrls: string[];
  tagsInput: string;
}): boolean {
  return Boolean(
    draft.title.trim() ||
    draft.body.trim() ||
    draft.externalLink.trim() ||
    draft.externalLinkLabel.trim() ||
    draft.tagsInput.trim() ||
    draft.imageUrls.some(u => u.trim().length > 0)
  );
}

export function savePostDraft(
  draft: Omit<CommunityPostDraft, 'version' | 'updatedAt'>,
  storage: StorageLike | null = getDefaultStorage(),
  now = Date.now()
): { ok: boolean; error?: string } {
  if (!storage || !draft.uid) return { ok: false, error: 'Storage unavailable' };

  const key = getDraftStorageKey(draft.mode === 'edit' ? draft.postId : null);
  if (!hasMeaningfulDraftContent(draft)) {
    try {
      storage.removeItem(key);
    } catch {
      // Ignore
    }
    return { ok: true };
  }

  // Never store binary/data URIs or oversized strings in localStorage drafts
  const sanitizedImageUrls = (Array.isArray(draft.imageUrls) ? draft.imageUrls : [])
    .map(u => String(u || '').trim().slice(0, 500))
    .filter(u => !/^data:/i.test(u))
    .slice(0, 2);

  const payload: CommunityPostDraft = {
    version: 1,
    mode: draft.mode === 'edit' && draft.postId ? 'edit' : 'create',
    postId: draft.mode === 'edit' ? draft.postId : null,
    uid: draft.uid,
    category: VALID_CATEGORIES.has(draft.category) ? draft.category : 'shopping-deals',
    title: String(draft.title || '').slice(0, 140),
    body: String(draft.body || '').slice(0, 3000),
    textColor: VALID_COLORS.has(draft.textColor) ? draft.textColor : 'default',
    rating:
      typeof draft.rating === 'number' && draft.rating >= 1 && draft.rating <= 5
        ? Math.round(draft.rating)
        : null,
    externalLink: String(draft.externalLink || '').slice(0, 400),
    externalLinkLabel: String(draft.externalLinkLabel || '').slice(0, 60),
    imageUrls: sanitizedImageUrls,
    tagsInput: String(draft.tagsInput || '').slice(0, 200),
    updatedAt: now
  };

  try {
    storage.setItem(key, JSON.stringify(payload));
    return { ok: true };
  } catch (err) {
    const isQuota =
      err instanceof Error &&
      (err.name === 'QuotaExceededError' || err.message.toLowerCase().includes('quota'));
    return {
      ok: false,
      error: isQuota
        ? 'ब्राउज़र स्टोरेज भर गया है — ड्राफ्ट स्थानीय रूप से सेव नहीं हो सका।'
        : 'ड्राफ्ट सेव करने में त्रुटि हुई।'
    };
  }
}

export function loadPostDraft(
  uid: string,
  postId: string | null = null,
  storage: StorageLike | null = getDefaultStorage(),
  now = Date.now()
): CommunityPostDraft | null {
  if (!storage || !uid) return null;
  const key = getDraftStorageKey(postId);
  try {
    const raw = storage.getItem(key);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<CommunityPostDraft>;
    if (
      !parsed ||
      parsed.version !== 1 ||
      parsed.uid !== uid ||
      typeof parsed.updatedAt !== 'number'
    ) {
      return null;
    }
    if (now - parsed.updatedAt > COMMUNITY_DRAFT_TTL_MS || now < parsed.updatedAt - 60_000) {
      storage.removeItem(key);
      return null;
    }
    if (postId && parsed.postId !== postId) {
      return null;
    }

    const restored: CommunityPostDraft = {
      version: 1,
      mode: postId ? 'edit' : 'create',
      postId: postId || null,
      uid,
      category: VALID_CATEGORIES.has(parsed.category as CommunityCategoryId)
        ? (parsed.category as CommunityCategoryId)
        : 'shopping-deals',
      title: String(parsed.title || '').slice(0, 140),
      body: String(parsed.body || '').slice(0, 3000),
      textColor: VALID_COLORS.has(parsed.textColor as CommunityTextColor)
        ? (parsed.textColor as CommunityTextColor)
        : 'default',
      rating:
        typeof parsed.rating === 'number' && parsed.rating >= 1 && parsed.rating <= 5
          ? Math.round(parsed.rating)
          : null,
      externalLink: String(parsed.externalLink || '').slice(0, 400),
      externalLinkLabel: String(parsed.externalLinkLabel || '').slice(0, 60),
      imageUrls: Array.isArray(parsed.imageUrls)
        ? parsed.imageUrls.map(u => String(u || '').slice(0, 500)).slice(0, 2)
        : ['', ''],
      tagsInput: String(parsed.tagsInput || '').slice(0, 200),
      updatedAt: parsed.updatedAt
    };

    return hasMeaningfulDraftContent(restored) ? restored : null;
  } catch {
    return null;
  }
}

export function discardPostDraft(
  postId: string | null = null,
  storage: StorageLike | null = getDefaultStorage()
): void {
  if (!storage) return;
  try {
    storage.removeItem(getDraftStorageKey(postId));
  } catch {
    // Ignore storage removal errors
  }
}
