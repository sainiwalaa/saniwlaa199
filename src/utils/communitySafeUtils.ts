import {
  CommunityCategoryId,
  CommunityTextColor,
  CommunityUserProfile,
  SocialLinks
} from '../types/community';

export const COMMUNITY_CATEGORIES: Array<{
  id: CommunityCategoryId;
  label: string;
  shortLabel: string;
  badgeColor: string;
  badgeBg: string;
}> = [
  {
    id: 'sarkari-naukri',
    label: 'Sarkari Naukri Discussions',
    shortLabel: 'Sarkari Naukri',
    badgeColor: '#0f766e',
    badgeBg: '#ccfbf1'
  },
  {
    id: 'shopping-deals',
    label: 'Shopping & Deals',
    shortLabel: 'Shopping & Deals',
    badgeColor: '#b45309',
    badgeBg: '#fef3c7'
  },
  {
    id: 'gyan-tech',
    label: 'Gyan & Technology',
    shortLabel: 'Gyan & Tech',
    badgeColor: '#1d4ed8',
    badgeBg: '#dbeafe'
  },
  {
    id: 'questions-answers',
    label: 'Questions & Answers',
    shortLabel: 'Q & A',
    badgeColor: '#7e22ce',
    badgeBg: '#f3e8ff'
  },
  {
    id: 'general',
    label: 'General Community',
    shortLabel: 'General',
    badgeColor: '#334155',
    badgeBg: '#e2e8f0'
  }
];

export const COMMUNITY_TEXT_COLORS: Array<{
  id: CommunityTextColor;
  label: string;
  swatch: string;
}> = [
  { id: 'default', label: 'Default', swatch: '#0f172a' },
  { id: 'navy', label: 'Royal Blue', swatch: '#1d4ed8' },
  { id: 'amber', label: 'Amber Gold', swatch: '#b45309' },
  { id: 'emerald', label: 'Emerald', swatch: '#047857' },
  { id: 'rose', label: 'Rose Red', swatch: '#be123c' },
  { id: 'indigo', label: 'Indigo', swatch: '#4338ca' }
];

export const COMMUNITY_EMOJIS = [
  '👍',
  '🔥',
  '⭐',
  '🎉',
  '💡',
  '✅',
  '🙏',
  '🛒',
  '📢',
  '❓',
  '💯',
  '🇮🇳'
];

export function getCategoryMeta(id: CommunityCategoryId) {
  return COMMUNITY_CATEGORIES.find(c => c.id === id) || COMMUNITY_CATEGORIES[4];
}

export const USERNAME_REGEX = /^[a-z0-9._]{3,30}$/;

export const RESERVED_USERNAMES = new Set([
  'admin',
  'administrator',
  'sainiwalaa',
  'support',
  'moderator',
  'mod',
  'staff',
  'official',
  'post',
  'posts',
  'null',
  'undefined',
  'system',
  'root',
  'api',
  'community',
  'deals',
  'blog',
  'resources',
  'sarkari_kaam'
]);

export function normalizeUsername(raw: string): string {
  return String(raw || '')
    .trim()
    .replace(/^@+/, '')
    .toLowerCase();
}

export function isValidUsernameFormat(raw: string): boolean {
  const normalized = normalizeUsername(raw);
  if (!USERNAME_REGEX.test(normalized)) return false;
  if (normalized.startsWith('.') || normalized.endsWith('.')) return false;
  if (normalized.includes('..')) return false;
  return true;
}

export function validateUsername(raw: string): { valid: boolean; normalized: string; error?: string } {
  const trimmed = String(raw || '').trim();
  const normalized = normalizeUsername(raw);
  if (/^(https?:\/\/|www\.)/i.test(trimmed) || /[/:]/.test(normalized)) {
    return {
      valid: false,
      normalized,
      error: 'यहाँ प्रोफ़ाइल लिंक या वेबसाइट URL नहीं, केवल अपना Username (जैसे: sunil.saini) दर्ज करें।'
    };
  }
  if (/\s/.test(normalized)) {
    return {
      valid: false,
      normalized,
      error: 'Username में स्पेस (space) की अनुमति नहीं है।'
    };
  }
  if (normalized.length < 3 || normalized.length > 30) {
    return {
      valid: false,
      normalized,
      error: 'Username 3 से 30 अक्षरों का होना चाहिए।'
    };
  }
  if (normalized.startsWith('.') || normalized.endsWith('.')) {
    return {
      valid: false,
      normalized,
      error: 'Username की शुरुआत या अंत में dot (.) नहीं हो सकता।'
    };
  }
  if (normalized.includes('..')) {
    return {
      valid: false,
      normalized,
      error: 'Username में लगातार दो dots (..) की अनुमति नहीं है।'
    };
  }
  if (!USERNAME_REGEX.test(normalized)) {
    return {
      valid: false,
      normalized,
      error: 'Username में केवल lowercase letters (a-z), numbers (0-9), underscore (_) और dot (.) उपयोग करें।'
    };
  }
  const dotless = normalized.replace(/\./g, '');
  if (RESERVED_USERNAMES.has(normalized) || RESERVED_USERNAMES.has(dotless)) {
    return {
      valid: false,
      normalized,
      error: 'यह Username आरक्षित है। कृपया कोई अन्य Username चुनें।'
    };
  }
  return { valid: true, normalized };
}

export function validateOptionalHttpsImageUrls(
  rawUrls: string[],
  maxItems = 2,
  maxLength = 500
): { valid: boolean; urls: string[]; error?: string } {
  const cleaned = (Array.isArray(rawUrls) ? rawUrls : [])
    .map(u => String(u || '').trim())
    .filter(Boolean);

  if (cleaned.length > maxItems) {
    return {
      valid: false,
      urls: [],
      error: `अधिकतम ${maxItems} सुरक्षित https:// इमेज URL की ही अनुमति है।`
    };
  }

  const verified: string[] = [];
  for (const item of cleaned) {
    const res = validateOptionalHttpsUrl(item, maxLength);
    if (!res.valid || !res.url) {
      return {
        valid: false,
        urls: [],
        error: `Image URL: ${res.error || 'अमान्य https:// URL'}`
      };
    }
    verified.push(res.url);
  }

  return { valid: true, urls: verified };
}

export function validateOptionalHttpsUrl(
  raw: string,
  maxLength = 300
): { valid: boolean; url: string; error?: string } {
  const trimmed = String(raw || '').trim();
  if (!trimmed) {
    return { valid: true, url: '' };
  }
  if (trimmed.length > maxLength) {
    return {
      valid: false,
      url: '',
      error: `URL ${maxLength} अक्षरों से अधिक नहीं हो सकता।`
    };
  }
  if (/^(javascript|data|vbscript|file):/i.test(trimmed)) {
    return {
      valid: false,
      url: '',
      error: 'असुरक्षित URL स्कीम की अनुमति नहीं है।'
    };
  }
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol !== 'https:') {
      return {
        valid: false,
        url: '',
        error: 'केवल सुरक्षित https:// लिंक ही मान्य हैं।'
      };
    }
    if (!parsed.hostname || !parsed.hostname.includes('.')) {
      return {
        valid: false,
        url: '',
        error: 'कृपया एक मान्य domain वाला https:// URL दर्ज करें।'
      };
    }
    return { valid: true, url: parsed.toString() };
  } catch {
    return {
      valid: false,
      url: '',
      error: 'कृपया मान्य https:// URL दर्ज करें।'
    };
  }
}

const SOCIAL_PLATFORM_LABELS: Record<keyof SocialLinks, string> = {
  instagram: 'Instagram लिंक',
  facebook: 'Facebook लिंक',
  youtube: 'YouTube लिंक',
  website: 'Website लिंक'
};

export function validateSocialLinks(links: Partial<SocialLinks>): {
  valid: boolean;
  sanitized: SocialLinks;
  error?: string;
  fieldErrors: Partial<Record<keyof SocialLinks, string>>;
} {
  const keys: Array<keyof SocialLinks> = ['instagram', 'facebook', 'youtube', 'website'];
  const sanitized: SocialLinks = {
    instagram: '',
    facebook: '',
    youtube: '',
    website: ''
  };
  const fieldErrors: Partial<Record<keyof SocialLinks, string>> = {};
  let firstError: string | undefined;

  for (const key of keys) {
    const res = validateOptionalHttpsUrl(links[key] || '', 300);
    if (!res.valid) {
      const msg = `${SOCIAL_PLATFORM_LABELS[key]}: ${res.error || 'कृपया मान्य https:// URL दर्ज करें।'}`;
      fieldErrors[key] = res.error || 'कृपया मान्य https:// URL दर्ज करें।';
      if (!firstError) {
        firstError = msg;
      }
    } else {
      sanitized[key] = res.url;
    }
  }

  return { valid: !firstError, sanitized, error: firstError, fieldErrors };
}

export function isProfileComplete(profile?: CommunityUserProfile | null): boolean {
  if (!profile) return false;
  const unameOk = validateUsername(profile.username || '').valid;
  const nameLen = String(profile.displayName || '').trim().length;
  return unameOk && nameLen >= 2 && nameLen <= 50;
}

export function hasSocialLinks(profile?: CommunityUserProfile | null): boolean {
  if (!profile || !profile.socialLinks) return false;
  return Boolean(
    profile.socialLinks.instagram ||
    profile.socialLinks.facebook ||
    profile.socialLinks.youtube ||
    profile.socialLinks.website
  );
}

export interface SafeTextToken {
  type: 'text' | 'bold' | 'link' | 'newline';
  value: string;
}

/**
 * Safely tokenizes plain text with **bold** markers, line breaks, and https:// links
 * without using dangerouslySetInnerHTML or arbitrary HTML/CSS.
 */
export function tokenizeSafeRichText(input: string): SafeTextToken[] {
  const lines = String(input || '').replace(/\r\n/g, '\n').split('\n');
  const tokens: SafeTextToken[] = [];

  const inlinePattern = /(\*\*[^*\n]{1,160}\*\*|https:\/\/[^\s<>()]+[^\s<>().,;!?])/g;

  lines.forEach((line, lineIdx) => {
    let lastIndex = 0;
    let match: RegExpExecArray | null;
    inlinePattern.lastIndex = 0;

    while ((match = inlinePattern.exec(line)) !== null) {
      if (match.index > lastIndex) {
        tokens.push({ type: 'text', value: line.slice(lastIndex, match.index) });
      }
      const rawToken = match[0];
      if (rawToken.startsWith('**') && rawToken.endsWith('**')) {
        tokens.push({ type: 'bold', value: rawToken.slice(2, -2) });
      } else {
        const urlRes = validateOptionalHttpsUrl(rawToken, 400);
        if (urlRes.valid && urlRes.url) {
          tokens.push({ type: 'link', value: urlRes.url });
        } else {
          tokens.push({ type: 'text', value: rawToken });
        }
      }
      lastIndex = match.index + rawToken.length;
    }

    if (lastIndex < line.length) {
      tokens.push({ type: 'text', value: line.slice(lastIndex) });
    }
    if (lineIdx < lines.length - 1) {
      tokens.push({ type: 'newline', value: '\n' });
    }
  });

  return tokens;
}

export function getPlainExcerpt(body: string, maxLength = 155): string {
  const clean = String(body || '')
    .replace(/\*\*/g, '')
    .replace(/\s+/g, ' ')
    .trim();
  if (clean.length <= maxLength) return clean;
  return `${clean.slice(0, Math.max(0, maxLength - 3)).trim()}...`;
}

export function formatRelativeDate(timestampMs: number): string {
  if (!timestampMs || !Number.isFinite(timestampMs)) return 'अभी';
  const diffSec = Math.max(0, Math.floor((Date.now() - timestampMs) / 1000));
  if (diffSec < 60) return 'अभी-अभी';
  const mins = Math.floor(diffSec / 60);
  if (mins < 60) return `${mins} मिनट पहले`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs} घंटे पहले`;
  const days = Math.floor(hrs / 24);
  if (days < 7) return `${days} दिन पहले`;
  try {
    return new Date(timestampMs).toLocaleDateString('en-IN', {
      day: '2-digit',
      month: 'short',
      year: 'numeric'
    });
  } catch {
    return '';
  }
}

const cooldownMap = new Map<string, number>();

/**
 * Client-side UX rate smoothing ONLY (prevents accidental double-clicks).
 * NOT a server-side security boundary — authorization and integrity are enforced in firestore.rules.
 */
export function checkClientActionCooldown(actionKey: string, cooldownMs: number): {
  allowed: boolean;
  waitSeconds: number;
} {
  const now = Date.now();
  const prev = cooldownMap.get(actionKey) || 0;
  const elapsed = now - prev;
  if (elapsed < cooldownMs) {
    return {
      allowed: false,
      waitSeconds: Math.ceil((cooldownMs - elapsed) / 1000)
    };
  }
  cooldownMap.set(actionKey, now);
  return { allowed: true, waitSeconds: 0 };
}
