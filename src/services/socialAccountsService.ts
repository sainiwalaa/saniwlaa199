import {
  SocialAccountEntry,
  SocialDiscoveryStatus,
  SocialLinks,
  SocialPlatformId
} from '../types/community';
import { validateOptionalHttpsUrl } from '../utils/communitySafeUtils';

export const SOCIAL_UNAVAILABLE_MESSAGE =
  'Profile link तैयार है। अकाउंट की वास्तविक उपलब्धता की पुष्टि इस प्लेटफॉर्म से उपलब्ध नहीं है।';

export const SOCIAL_ACCOUNTS_STORAGE_PREFIX = 'sainiwalaa_social_accounts_v1_';
export const MAX_SOCIAL_ACCOUNTS = 20;
const DISCOVERY_TIMEOUT_MS = 7000;
const DISCOVERY_CACHE_TTL_MS = 5 * 60_000;

export type SocialInputKind = 'url' | 'handle' | 'username' | 'phone' | 'unknown';

export interface SocialPlatformDetection {
  platform: SocialPlatformId | null;
  inputKind: SocialInputKind;
  normalizedInput: string;
  extractedUsername: string;
  parsedUrl: string;
  requiresPlatformSelection: boolean;
  isAmbiguous: boolean;
  containsPhoneNumber?: boolean;
  error?: string;
}

export interface ParsedSocialUrlResult {
  valid: boolean;
  platform: SocialPlatformId | null;
  profileUrl: string;
  username: string;
  containsPhoneNumber?: boolean;
  error?: string;
}

export interface SocialProfileDiscoveryResult {
  platform: SocialPlatformId;
  username: string;
  profileUrl: string;
  discoveryStatus: SocialDiscoveryStatus;
  displayName?: string;
  avatarUrl?: string;
  discoverySource?: string;
  discoveryNote: string;
  followersCount?: number;
  publicReposCount?: number;
  requiresSetupNote?: string;
}

interface PlatformAdapter {
  id: SocialPlatformId;
  hasAuthorizedPublicApi: boolean;
  apiRequirementNote: string;
  fetchProfile: (
    username: string,
    profileUrl: string,
    options?: { signal?: AbortSignal; fetchImpl?: typeof fetch; timeoutMs?: number }
  ) => Promise<SocialProfileDiscoveryResult>;
}

const discoveryCache = new Map<string, { value: SocialProfileDiscoveryResult; ts: number }>();

function getSafeStorage(storage?: Pick<Storage, 'getItem' | 'setItem' | 'removeItem'> | null) {
  if (storage !== undefined) return storage;
  if (typeof window === 'undefined') return null;
  try {
    return window.localStorage;
  } catch {
    return null;
  }
}

function cleanHost(hostname: string): string {
  return String(hostname || '').trim().toLowerCase().replace(/^www\./, '');
}

function getPathSegments(pathname: string): string[] {
  return String(pathname || '')
    .split('/')
    .map(seg => {
      try {
        return decodeURIComponent(seg).trim();
      } catch {
        return seg.trim();
      }
    })
    .filter(Boolean);
}

export function isUnsafeUrlScheme(raw: string): boolean {
  return /^(javascript|data|vbscript|file|ftp|blob):/i.test(String(raw || '').trim());
}

export function isWhatsAppPhoneUrl(rawUrl: string): boolean {
  const trimmed = String(rawUrl || '').trim();
  if (!trimmed) return false;
  try {
    const parsed = new URL(trimmed);
    const host = cleanHost(parsed.hostname);
    if (host === 'wa.me') {
      const segs = getPathSegments(parsed.pathname);
      return Boolean(segs[0] && /^\+?\d{6,15}$/.test(segs[0].replace(/[\s()-]/g, '')));
    }
    if (host === 'api.whatsapp.com' || host === 'web.whatsapp.com') {
      const phone = (parsed.searchParams.get('phone') || '').replace(/[\s()-]/g, '');
      return /^\+?\d{6,15}$/.test(phone);
    }
    return false;
  } catch {
    return false;
  }
}

export function maskWhatsAppDisplayLabel(url: string, consented = false): string {
  if (!isWhatsAppPhoneUrl(url)) {
    const parsed = parseSocialProfileUrl(url);
    if (parsed.valid && parsed.username) return parsed.username;
    return 'WhatsApp Link';
  }
  if (!consented) return 'WhatsApp (Consent आवश्यक)';
  try {
    const u = new URL(url);
    const host = cleanHost(u.hostname);
    const rawDigits =
      host === 'wa.me'
        ? (getPathSegments(u.pathname)[0] || '').replace(/\D/g, '')
        : (u.searchParams.get('phone') || '').replace(/\D/g, '');
    if (rawDigits.length >= 4) {
      return `WhatsApp •••${rawDigits.slice(-4)}`;
    }
  } catch {
    // Fall through
  }
  return 'WhatsApp Contact';
}

export function normalizeSocialUsername(platform: SocialPlatformId | null, raw: string): string {
  const trimmed = String(raw || '')
    .trim()
    .replace(/\u200B|\u200C|\u200D|\uFEFF/g, '')
    .replace(/\s+/g, '');

  if (!trimmed) return '';

  if (platform === 'website') {
    return trimmed;
  }

  if (platform === 'whatsapp') {
    return trimmed.replace(/^@+/, '');
  }

  // Strip leading @ symbols for handle normalization
  const withoutAt = trimmed.replace(/^@+/, '').replace(/\/+$/, '');

  if (platform === 'instagram' || platform === 'threads' || platform === 'x' || platform === 'pinterest' || platform === 'snapchat' || platform === 'telegram' || platform === 'github' || platform === 'facebook') {
    return withoutAt.toLowerCase();
  }

  if (platform === 'youtube') {
    return withoutAt;
  }

  if (platform === 'linkedin') {
    return withoutAt.toLowerCase();
  }

  return withoutAt;
}

const INSTAGRAM_NON_PROFILE_SLUGS = new Set([
  'p',
  'reel',
  'reels',
  'stories',
  'explore',
  'accounts',
  'direct',
  'tv',
  'about',
  'developer'
]);

const FACEBOOK_NON_PROFILE_SLUGS = new Set([
  'watch',
  'reel',
  'reels',
  'stories',
  'events',
  'groups',
  'marketplace',
  'share',
  'sharer.php',
  'permalink.php',
  'photo.php',
  'login',
  'help'
]);

const X_NON_PROFILE_SLUGS = new Set([
  'home',
  'explore',
  'notifications',
  'messages',
  'search',
  'settings',
  'i',
  'intent',
  'compose',
  'hashtag'
]);

const GITHUB_NON_PROFILE_SLUGS = new Set([
  'features',
  'enterprise',
  'explore',
  'topics',
  'trending',
  'collections',
  'events',
  'sponsors',
  'settings',
  'login',
  'signup',
  'marketplace',
  'pricing',
  'notifications',
  'issues',
  'pulls',
  'orgs'
]);

const TELEGRAM_NON_PROFILE_SLUGS = new Set([
  's',
  'share',
  'addstickers',
  'addemoji',
  'proxy',
  'joinchat',
  'login'
]);

const PINTEREST_NON_PROFILE_SLUGS = new Set([
  'pin',
  'search',
  'ideas',
  'today',
  'settings',
  'business',
  'create',
  'login'
]);

const KNOWN_SOCIAL_HOST_RE =
  /^(?:www\.|m\.|mobile\.|story\.)?(?:instagram\.com|instagr\.am|facebook\.com|fb\.com|youtube\.com|x\.com|twitter\.com|t\.me|telegram\.me|telegram\.dog|wa\.me|whatsapp\.com|chat\.whatsapp\.com|api\.whatsapp\.com|linkedin\.com|[a-z]{2}\.linkedin\.com|pinterest\.com|[a-z]{2}\.pinterest\.com|github\.com|snapchat\.com|threads\.net|threads\.com)(?:[/?#].*)?$/i;

const KNOWN_WEBSITE_TLD_RE =
  /\.(?:com|in|org|net|io|co|ai|app|dev|edu|gov|info|biz|xyz|site|online|blog|store|shop|tech|me|tv|cc|us|uk|de|fr|ca|au|jp|sg|ae|co\.in|org\.in|gov\.in|ac\.in)$/i;

function normalizeCandidateUrlString(raw: string, allowGenericDomain = false): string | null {
  const trimmed = String(raw || '').trim();
  if (!trimmed || isUnsafeUrlScheme(trimmed) || /\s/.test(trimmed)) return null;
  if (/^https?:\/\//i.test(trimmed)) return trimmed;
  // Known social media host with or without path (e.g., instagram.com/user, x.com/user)
  if (KNOWN_SOCIAL_HOST_RE.test(trimmed)) {
    return `https://${trimmed}`;
  }
  // Bare URL with explicit www./m./mobile. prefix or a path/query/hash
  if (/^(www\.|m\.|mobile\.)[a-z0-9-]+(\.[a-z0-9-]+)+([/?#].*)?$/i.test(trimmed)) {
    return `https://${trimmed}`;
  }
  if (/^[a-z0-9-]+(\.[a-z0-9-]+)+[/?#]/i.test(trimmed)) {
    return `https://${trimmed}`;
  }
  if (allowGenericDomain && /^[a-z0-9-]+(\.[a-z0-9-]+)+$/i.test(trimmed) && KNOWN_WEBSITE_TLD_RE.test(trimmed)) {
    return `https://${trimmed}`;
  }
  return null;
}

export function parseSocialProfileUrl(raw: string): ParsedSocialUrlResult {
  const trimmed = String(raw || '').trim();
  if (!trimmed) {
    return { valid: false, platform: null, profileUrl: '', username: '', error: 'कृपया URL या username दर्ज करें।' };
  }
  if (isUnsafeUrlScheme(trimmed)) {
    return {
      valid: false,
      platform: null,
      profileUrl: '',
      username: '',
      error: 'असुरक्षित URL स्कीम की अनुमति नहीं है। केवल https:// लिंक मान्य हैं।'
    };
  }

  const candidate = normalizeCandidateUrlString(trimmed);
  if (!candidate) {
    return { valid: false, platform: null, profileUrl: '', username: '', error: 'अमान्य URL प्रारूप।' };
  }

  let parsed: URL;
  try {
    parsed = new URL(candidate);
  } catch {
    return { valid: false, platform: null, profileUrl: '', username: '', error: 'अमान्य URL प्रारूप।' };
  }

  if (parsed.protocol === 'http:') {
    return {
      valid: false,
      platform: null,
      profileUrl: '',
      username: '',
      error: 'केवल सुरक्षित https:// लिंक ही मान्य हैं।'
    };
  }

  if (parsed.protocol !== 'https:' || !parsed.hostname || !parsed.hostname.includes('.')) {
    return {
      valid: false,
      platform: null,
      profileUrl: '',
      username: '',
      error: 'कृपया मान्य domain वाला https:// URL दर्ज करें।'
    };
  }

  if (parsed.toString().length > 300) {
    return {
      valid: false,
      platform: null,
      profileUrl: '',
      username: '',
      error: 'URL 300 अक्षरों से अधिक नहीं हो सकता।'
    };
  }

  const host = cleanHost(parsed.hostname);
  const segs = getPathSegments(parsed.pathname);

  // Instagram
  if (host === 'instagram.com' || host === 'instagr.am' || host === 'm.instagram.com') {
    const first = (segs[0] || '').replace(/^@+/, '').toLowerCase();
    if (!first || INSTAGRAM_NON_PROFILE_SLUGS.has(first) || !/^[a-z0-9._]{1,30}$/.test(first)) {
      return {
        valid: false,
        platform: 'instagram',
        profileUrl: '',
        username: '',
        error: 'कृपया मान्य Instagram प्रोफ़ाइल लिंक दर्ज करें (उदा: https://www.instagram.com/username/)।'
      };
    }
    return {
      valid: true,
      platform: 'instagram',
      username: first,
      profileUrl: `https://www.instagram.com/${first}/`
    };
  }

  // Facebook
  if (host === 'facebook.com' || host === 'fb.com' || host === 'm.facebook.com' || host === 'mobile.facebook.com') {
    const first = (segs[0] || '').trim();
    if (first.toLowerCase() === 'profile.php') {
      const fbId = (parsed.searchParams.get('id') || '').trim();
      if (!/^\d{4,25}$/.test(fbId)) {
        return {
          valid: false,
          platform: 'facebook',
          profileUrl: '',
          username: '',
          error: 'कृपया मान्य Facebook profile.php?id=... लिंक दर्ज करें।'
        };
      }
      return {
        valid: true,
        platform: 'facebook',
        username: `id:${fbId}`,
        profileUrl: `https://www.facebook.com/profile.php?id=${fbId}`
      };
    }
    const cleanFb = first.replace(/^@+/, '');
    if (!cleanFb || FACEBOOK_NON_PROFILE_SLUGS.has(cleanFb.toLowerCase()) || !/^[a-zA-Z0-9.]{3,50}$/.test(cleanFb)) {
      return {
        valid: false,
        platform: 'facebook',
        profileUrl: '',
        username: '',
        error: 'कृपया मान्य Facebook प्रोफ़ाइल लिंक दर्ज करें (उदा: https://www.facebook.com/username)।'
      };
    }
    return {
      valid: true,
      platform: 'facebook',
      username: cleanFb.toLowerCase(),
      profileUrl: `https://www.facebook.com/${cleanFb}`
    };
  }

  // YouTube
  if (host === 'youtube.com' || host === 'm.youtube.com') {
    const first = segs[0] || '';
    if (first.startsWith('@') && /^@[a-zA-Z0-9._-]{3,40}$/.test(first)) {
      const handle = first.slice(1);
      return {
        valid: true,
        platform: 'youtube',
        username: `@${handle}`,
        profileUrl: `https://www.youtube.com/@${handle}`
      };
    }
    if ((first === 'channel' || first === 'c' || first === 'user') && segs[1]) {
      const slug = segs[1];
      if (!/^[a-zA-Z0-9._-]{2,64}$/.test(slug)) {
        return {
          valid: false,
          platform: 'youtube',
          profileUrl: '',
          username: '',
          error: 'कृपया मान्य YouTube चैनल लिंक दर्ज करें।'
        };
      }
      return {
        valid: true,
        platform: 'youtube',
        username: first === 'channel' ? slug : `${first}/${slug}`,
        profileUrl: `https://www.youtube.com/${first}/${slug}`
      };
    }
    return {
      valid: false,
      platform: 'youtube',
      profileUrl: '',
      username: '',
      error: 'कृपया मान्य YouTube चैनल लिंक दर्ज करें (उदा: https://www.youtube.com/@channelname)।'
    };
  }

  // X (Twitter)
  if (host === 'x.com' || host === 'twitter.com' || host === 'mobile.twitter.com' || host === 'mobile.x.com') {
    const first = (segs[0] || '').replace(/^@+/, '').toLowerCase();
    if (!first || X_NON_PROFILE_SLUGS.has(first) || !/^[a-z0-9_]{1,15}$/.test(first)) {
      return {
        valid: false,
        platform: 'x',
        profileUrl: '',
        username: '',
        error: 'कृपया मान्य X (Twitter) प्रोफ़ाइल लिंक दर्ज करें (उदा: https://x.com/username)।'
      };
    }
    return {
      valid: true,
      platform: 'x',
      username: first,
      profileUrl: `https://x.com/${first}`
    };
  }

  // Telegram
  if (host === 't.me' || host === 'telegram.me' || host === 'telegram.dog') {
    const first = (segs[0] || '').replace(/^@+/, '');
    if (!first || TELEGRAM_NON_PROFILE_SLUGS.has(first.toLowerCase())) {
      if (first.toLowerCase() === 's' && segs[1] && /^[a-zA-Z0-9_]{4,32}$/.test(segs[1])) {
        const cleanTg = segs[1].toLowerCase();
        return {
          valid: true,
          platform: 'telegram',
          username: cleanTg,
          profileUrl: `https://t.me/${cleanTg}`
        };
      }
      return {
        valid: false,
        platform: 'telegram',
        profileUrl: '',
        username: '',
        error: 'कृपया मान्य Telegram लिंक दर्ज करें (उदा: https://t.me/username)।'
      };
    }
    if (!/^[a-zA-Z0-9_]{4,32}$/.test(first)) {
      return {
        valid: false,
        platform: 'telegram',
        profileUrl: '',
        username: '',
        error: 'Telegram username 4 से 32 अक्षरों (a-z, 0-9, _) का होना चाहिए।'
      };
    }
    return {
      valid: true,
      platform: 'telegram',
      username: first.toLowerCase(),
      profileUrl: `https://t.me/${first}`
    };
  }

  // WhatsApp (public links only; detect phone numbers for explicit consent!)
  if (host === 'wa.me' || host === 'whatsapp.com' || host === 'chat.whatsapp.com' || host === 'api.whatsapp.com') {
    if (host === 'chat.whatsapp.com' && segs[0] && /^[a-zA-Z0-9_-]{8,40}$/.test(segs[0])) {
      return {
        valid: true,
        platform: 'whatsapp',
        username: 'group-invite',
        profileUrl: `https://chat.whatsapp.com/${segs[0]}`,
        containsPhoneNumber: false
      };
    }
    if (host === 'whatsapp.com' && segs[0] === 'channel' && segs[1] && /^[a-zA-Z0-9_-]{8,40}$/.test(segs[1])) {
      return {
        valid: true,
        platform: 'whatsapp',
        username: `channel/${segs[1]}`,
        profileUrl: `https://whatsapp.com/channel/${segs[1]}`,
        containsPhoneNumber: false
      };
    }
    if (host === 'wa.me' && segs[0]) {
      const cleanedDigits = segs[0].replace(/[\s()-]/g, '');
      if (cleanedDigits === 'message' && segs[1] && /^[a-zA-Z0-9_-]{8,40}$/.test(segs[1])) {
        return {
          valid: true,
          platform: 'whatsapp',
          username: 'business-link',
          profileUrl: `https://wa.me/message/${segs[1]}`,
          containsPhoneNumber: false
        };
      }
      if (/^\+?\d{6,15}$/.test(cleanedDigits)) {
        const digitsOnly = cleanedDigits.replace(/\D/g, '');
        return {
          valid: true,
          platform: 'whatsapp',
          username: `wa-${digitsOnly.slice(-4)}`,
          profileUrl: `https://wa.me/${digitsOnly}`,
          containsPhoneNumber: true
        };
      }
    }
    if (host === 'api.whatsapp.com' && segs[0] === 'send') {
      const phoneDigits = (parsed.searchParams.get('phone') || '').replace(/\D/g, '');
      if (/^\d{6,15}$/.test(phoneDigits)) {
        return {
          valid: true,
          platform: 'whatsapp',
          username: `wa-${phoneDigits.slice(-4)}`,
          profileUrl: `https://wa.me/${phoneDigits}`,
          containsPhoneNumber: true
        };
      }
    }
    return {
      valid: false,
      platform: 'whatsapp',
      profileUrl: '',
      username: '',
      error: 'कृपया मान्य सार्वजनिक WhatsApp लिंक दर्ज करें (channel, group invite, या consent के साथ wa.me लिंक)।'
    };
  }

  // LinkedIn (personal profile /in/ or company /company/ — never invent unknown slugs)
  if (host === 'linkedin.com' || host.endsWith('.linkedin.com')) {
    const section = (segs[0] || '').toLowerCase();
    const slug = (segs[1] || '').trim();
    if ((section === 'in' || section === 'company') && slug && /^[a-zA-Z0-9%_.-]{3,100}$/.test(slug)) {
      return {
        valid: true,
        platform: 'linkedin',
        username: slug,
        profileUrl: `https://www.linkedin.com/${section}/${slug}`
      };
    }
    return {
      valid: false,
      platform: 'linkedin',
      profileUrl: '',
      username: '',
      error: 'कृपया मान्य LinkedIn प्रोफ़ाइल लिंक दर्ज करें (उदा: https://www.linkedin.com/in/your-name)।'
    };
  }

  // Pinterest
  if (host === 'pinterest.com' || host.startsWith('pinterest.') || host.endsWith('.pinterest.com')) {
    const first = (segs[0] || '').replace(/^@+/, '').toLowerCase();
    if (!first || PINTEREST_NON_PROFILE_SLUGS.has(first) || !/^[a-z0-9_.-]{3,40}$/.test(first)) {
      return {
        valid: false,
        platform: 'pinterest',
        profileUrl: '',
        username: '',
        error: 'कृपया मान्य Pinterest प्रोफ़ाइल लिंक दर्ज करें (उदा: https://www.pinterest.com/username/)।'
      };
    }
    return {
      valid: true,
      platform: 'pinterest',
      username: first,
      profileUrl: `https://www.pinterest.com/${first}/`
    };
  }

  // GitHub
  if (host === 'github.com') {
    const first = (segs[0] || '').replace(/^@+/, '');
    if (
      !first ||
      GITHUB_NON_PROFILE_SLUGS.has(first.toLowerCase()) ||
      segs.length > 1 ||
      !/^[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,37}[a-zA-Z0-9])?$/.test(first)
    ) {
      return {
        valid: false,
        platform: 'github',
        profileUrl: '',
        username: '',
        error: 'कृपया मान्य GitHub प्रोफ़ाइल लिंक दर्ज करें (उदा: https://github.com/username)।'
      };
    }
    return {
      valid: true,
      platform: 'github',
      username: first.toLowerCase(),
      profileUrl: `https://github.com/${first}`
    };
  }

  // Snapchat
  if (host === 'snapchat.com' || host === 'story.snapchat.com') {
    const first = segs[0] || '';
    if (first.toLowerCase() === 'add' && segs[1] && /^[a-zA-Z0-9._-]{3,20}$/.test(segs[1])) {
      const snapUser = segs[1].toLowerCase();
      return {
        valid: true,
        platform: 'snapchat',
        username: snapUser,
        profileUrl: `https://www.snapchat.com/add/${snapUser}`
      };
    }
    if (first.startsWith('@') && /^@[a-zA-Z0-9._-]{3,20}$/.test(first)) {
      const snapUser = first.slice(1).toLowerCase();
      return {
        valid: true,
        platform: 'snapchat',
        username: snapUser,
        profileUrl: `https://www.snapchat.com/@${snapUser}`
      };
    }
    return {
      valid: false,
      platform: 'snapchat',
      profileUrl: '',
      username: '',
      error: 'कृपया मान्य Snapchat प्रोफ़ाइल लिंक दर्ज करें (उदा: https://www.snapchat.com/add/username)।'
    };
  }

  // Threads
  if (host === 'threads.net' || host === 'threads.com') {
    const first = (segs[0] || '').replace(/^@+/, '').toLowerCase();
    if (!first || !/^[a-z0-9._]{1,30}$/.test(first)) {
      return {
        valid: false,
        platform: 'threads',
        profileUrl: '',
        username: '',
        error: 'कृपया मान्य Threads प्रोफ़ाइल लिंक दर्ज करें (उदा: https://www.threads.net/@username)।'
      };
    }
    return {
      valid: true,
      platform: 'threads',
      username: first,
      profileUrl: `https://www.threads.net/@${first}`
    };
  }

  // Generic Website (HTTPS only)
  const check = validateOptionalHttpsUrl(parsed.toString(), 300);
  if (!check.valid || !check.url) {
    return {
      valid: false,
      platform: 'website',
      profileUrl: '',
      username: '',
      error: check.error || 'कृपया मान्य https:// वेबसाइट URL दर्ज करें।'
    };
  }
  return {
    valid: true,
    platform: 'website',
    username: cleanHost(parsed.hostname),
    profileUrl: check.url
  };
}

export function generateSocialProfileUrl(
  platform: SocialPlatformId,
  rawInput: string
): {
  valid: boolean;
  username: string;
  profileUrl: string;
  containsPhoneNumber?: boolean;
  error?: string;
} {
  const trimmed = String(rawInput || '').trim();
  if (!trimmed) {
    return { valid: false, username: '', profileUrl: '', error: 'कृपया username या प्रोफ़ाइल लिंक दर्ज करें।' };
  }

  if (isUnsafeUrlScheme(trimmed)) {
    return { valid: false, username: '', profileUrl: '', error: 'असुरक्षित URL स्कीम की अनुमति नहीं है।' };
  }

  // If input looks like a URL, parse it directly instead of blindly prefixing
  const urlCandidate = normalizeCandidateUrlString(trimmed);
  if (urlCandidate) {
    const parsed = parseSocialProfileUrl(trimmed);
    if (!parsed.valid) {
      return { valid: false, username: '', profileUrl: '', error: parsed.error };
    }
    if (parsed.platform && parsed.platform !== platform && platform !== 'website') {
      return {
        valid: false,
        username: '',
        profileUrl: '',
        error: `यह लिंक ${parsed.platform} का लगता है, ${platform} का नहीं।`
      };
    }
    return {
      valid: true,
      username: parsed.username,
      profileUrl: parsed.profileUrl,
      containsPhoneNumber: parsed.containsPhoneNumber
    };
  }

  if (/\s/.test(trimmed)) {
    return { valid: false, username: '', profileUrl: '', error: 'Username में स्पेस (space) की अनुमति नहीं है।' };
  }

  const normalized = normalizeSocialUsername(platform, trimmed);

  switch (platform) {
    case 'instagram':
      if (!/^[a-z0-9._]{1,30}$/.test(normalized) || normalized.startsWith('.') || normalized.endsWith('.') || normalized.includes('..')) {
        return { valid: false, username: normalized, profileUrl: '', error: 'Instagram username अमान्य है (a-z, 0-9, _, .)।' };
      }
      return { valid: true, username: normalized, profileUrl: `https://www.instagram.com/${normalized}/` };

    case 'facebook':
      if (!/^[a-z0-9.]{3,50}$/.test(normalized) || normalized.startsWith('.') || normalized.endsWith('.')) {
        return { valid: false, username: normalized, profileUrl: '', error: 'Facebook username अमान्य है।' };
      }
      return { valid: true, username: normalized, profileUrl: `https://www.facebook.com/${normalized}` };

    case 'youtube':
      if (!/^[a-zA-Z0-9._-]{3,40}$/.test(normalized)) {
        return { valid: false, username: normalized, profileUrl: '', error: 'YouTube handle 3 से 40 अक्षरों का होना चाहिए।' };
      }
      return { valid: true, username: `@${normalized}`, profileUrl: `https://www.youtube.com/@${normalized}` };

    case 'x':
      if (!/^[a-z0-9_]{1,15}$/.test(normalized)) {
        return { valid: false, username: normalized, profileUrl: '', error: 'X username अधिकतम 15 अक्षरों (a-z, 0-9, _) का होना चाहिए।' };
      }
      return { valid: true, username: normalized, profileUrl: `https://x.com/${normalized}` };

    case 'telegram':
      if (!/^[a-z0-9_]{4,32}$/.test(normalized)) {
        return { valid: false, username: normalized, profileUrl: '', error: 'Telegram username 4 से 32 अक्षरों (a-z, 0-9, _) का होना चाहिए।' };
      }
      return { valid: true, username: normalized, profileUrl: `https://t.me/${normalized}` };

    case 'github':
      if (!/^[a-z0-9](?:[a-z0-9-]{0,37}[a-z0-9])?$/.test(normalized)) {
        return { valid: false, username: normalized, profileUrl: '', error: 'GitHub username अमान्य है।' };
      }
      return { valid: true, username: normalized, profileUrl: `https://github.com/${normalized}` };

    case 'threads':
      if (!/^[a-z0-9._]{1,30}$/.test(normalized) || normalized.startsWith('.') || normalized.endsWith('.')) {
        return { valid: false, username: normalized, profileUrl: '', error: 'Threads username अमान्य है।' };
      }
      return { valid: true, username: normalized, profileUrl: `https://www.threads.net/@${normalized}` };

    case 'pinterest':
      if (!/^[a-z0-9_.-]{3,40}$/.test(normalized)) {
        return { valid: false, username: normalized, profileUrl: '', error: 'Pinterest username अमान्य है।' };
      }
      return { valid: true, username: normalized, profileUrl: `https://www.pinterest.com/${normalized}/` };

    case 'snapchat':
      if (!/^[a-z0-9._-]{3,20}$/.test(normalized)) {
        return { valid: false, username: normalized, profileUrl: '', error: 'Snapchat username 3 से 20 अक्षरों का होना चाहिए।' };
      }
      return { valid: true, username: normalized, profileUrl: `https://www.snapchat.com/add/${normalized}` };

    case 'linkedin':
      return {
        valid: false,
        username: normalized,
        profileUrl: '',
        error: 'LinkedIn के लिए कृपया पूरा https://www.linkedin.com/in/your-profile लिंक पेस्ट करें।'
      };

    case 'whatsapp': {
      const digitsCheck = trimmed.replace(/[\s()-]/g, '');
      if (/^\+?\d{6,15}$/.test(digitsCheck)) {
        const digitsOnly = digitsCheck.replace(/\D/g, '');
        return {
          valid: true,
          username: `wa-${digitsOnly.slice(-4)}`,
          profileUrl: `https://wa.me/${digitsOnly}`,
          containsPhoneNumber: true
        };
      }
      return {
        valid: false,
        username: normalized,
        profileUrl: '',
        error: 'WhatsApp के लिए मान्य सार्वजनिक लिंक पेस्ट करें (channel, group invite, या wa.me लिंक)।'
      };
    }

    case 'website':
    default:
      return {
        valid: false,
        username: '',
        profileUrl: '',
        error: 'Website के लिए पूरा https:// लिंक दर्ज करें (उदा: https://example.com)।'
      };
  }
}

export function detectSocialPlatform(
  raw: string,
  selectedPlatform?: SocialPlatformId | null
): SocialPlatformDetection {
  const trimmed = String(raw || '').trim().replace(/\u200B|\u200C|\u200D|\uFEFF/g, '');
  if (!trimmed) {
    return {
      platform: selectedPlatform || null,
      inputKind: 'unknown',
      normalizedInput: '',
      extractedUsername: '',
      parsedUrl: '',
      requiresPlatformSelection: !selectedPlatform,
      isAmbiguous: false
    };
  }

  if (isUnsafeUrlScheme(trimmed)) {
    return {
      platform: null,
      inputKind: 'url',
      normalizedInput: trimmed,
      extractedUsername: '',
      parsedUrl: '',
      requiresPlatformSelection: false,
      isAmbiguous: false,
      error: 'असुरक्षित URL स्कीम की अनुमति नहीं है।'
    };
  }

  const urlCandidate = normalizeCandidateUrlString(trimmed);
  if (urlCandidate) {
    const parsed = parseSocialProfileUrl(trimmed);
    return {
      platform: parsed.platform,
      inputKind: 'url',
      normalizedInput: urlCandidate,
      extractedUsername: parsed.username,
      parsedUrl: parsed.profileUrl,
      requiresPlatformSelection: !parsed.platform && parsed.valid,
      isAmbiguous: false,
      containsPhoneNumber: parsed.containsPhoneNumber,
      error: parsed.valid ? undefined : parsed.error
    };
  }

  const compactPhone = trimmed.replace(/[\s()-]/g, '');
  if (/^\+?\d{7,15}$/.test(compactPhone)) {
    const digitsOnly = compactPhone.replace(/\D/g, '');
    return {
      platform: selectedPlatform === 'whatsapp' ? 'whatsapp' : null,
      inputKind: 'phone',
      normalizedInput: digitsOnly,
      extractedUsername: `wa-${digitsOnly.slice(-4)}`,
      parsedUrl: selectedPlatform === 'whatsapp' ? `https://wa.me/${digitsOnly}` : '',
      requiresPlatformSelection: selectedPlatform !== 'whatsapp',
      isAmbiguous: true,
      containsPhoneNumber: true
    };
  }

  const isHandle = trimmed.startsWith('@');
  const effectivePlatform = selectedPlatform || null;

  if (!effectivePlatform) {
    return {
      platform: null,
      inputKind: isHandle ? 'handle' : 'username',
      normalizedInput: trimmed.replace(/^@+/, ''),
      extractedUsername: trimmed.replace(/^@+/, ''),
      parsedUrl: '',
      requiresPlatformSelection: true,
      isAmbiguous: true
    };
  }

  const generated = generateSocialProfileUrl(effectivePlatform, trimmed);
  return {
    platform: effectivePlatform,
    inputKind: isHandle ? 'handle' : 'username',
    normalizedInput: normalizeSocialUsername(effectivePlatform, trimmed),
    extractedUsername: generated.username || normalizeSocialUsername(effectivePlatform, trimmed),
    parsedUrl: generated.profileUrl,
    requiresPlatformSelection: false,
    isAmbiguous: false,
    containsPhoneNumber: generated.containsPhoneNumber,
    error: generated.valid ? undefined : generated.error
  };
}

export function validateSocialProfileUrl(
  platform: SocialPlatformId,
  rawUrl: string
): {
  valid: boolean;
  url: string;
  username: string;
  containsPhoneNumber?: boolean;
  error?: string;
} {
  const baseCheck = validateOptionalHttpsUrl(rawUrl, 300);
  if (!baseCheck.valid || !baseCheck.url) {
    return {
      valid: false,
      url: '',
      username: '',
      error: baseCheck.error || 'कृपया मान्य https:// URL दर्ज करें।'
    };
  }

  const parsed = parseSocialProfileUrl(baseCheck.url);
  if (!parsed.valid) {
    return { valid: false, url: '', username: '', error: parsed.error || 'अमान्य सोशल प्रोफ़ाइल URL।' };
  }

  if (platform !== 'website' && parsed.platform !== platform) {
    return {
      valid: false,
      url: '',
      username: '',
      error: `यह URL ${platform} प्लेटफॉर्म से मेल नहीं खाता।`
    };
  }

  return {
    valid: true,
    url: parsed.profileUrl,
    username: parsed.username,
    containsPhoneNumber: parsed.containsPhoneNumber
  };
}

function makeUnavailableAdapter(
  id: SocialPlatformId,
  apiRequirementNote: string
): PlatformAdapter {
  return {
    id,
    hasAuthorizedPublicApi: false,
    apiRequirementNote,
    fetchProfile: async (username, profileUrl) => ({
      platform: id,
      username,
      profileUrl,
      discoveryStatus: 'unavailable',
      discoveryNote: SOCIAL_UNAVAILABLE_MESSAGE,
      requiresSetupNote: apiRequirementNote
    })
  };
}

async function fetchGitHubPublicProfile(
  username: string,
  profileUrl: string,
  options?: { signal?: AbortSignal; fetchImpl?: typeof fetch; timeoutMs?: number }
): Promise<SocialProfileDiscoveryResult> {
  const cleanUser = normalizeSocialUsername('github', username);
  if (!cleanUser || !/^[a-z0-9](?:[a-z0-9-]{0,37}[a-z0-9])?$/.test(cleanUser)) {
    return {
      platform: 'github',
      username: cleanUser,
      profileUrl,
      discoveryStatus: 'invalid',
      discoveryNote: 'GitHub username प्रारूप अमान्य है।'
    };
  }

  const fetchFn = options?.fetchImpl || (typeof fetch === 'function' ? fetch : null);
  if (!fetchFn) {
    return {
      platform: 'github',
      username: cleanUser,
      profileUrl,
      discoveryStatus: 'unavailable',
      discoveryNote: SOCIAL_UNAVAILABLE_MESSAGE
    };
  }

  const cacheKey = `github:${cleanUser}`;
  const cached = discoveryCache.get(cacheKey);
  if (!options?.fetchImpl && cached && Date.now() - cached.ts < DISCOVERY_CACHE_TTL_MS) {
    return cached.value;
  }

  const controller = new AbortController();
  const timeoutMs = options?.timeoutMs ?? DISCOVERY_TIMEOUT_MS;
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  const onExternalAbort = () => controller.abort();
  if (options?.signal) {
    if (options.signal.aborted) {
      clearTimeout(timer);
      return {
        platform: 'github',
        username: cleanUser,
        profileUrl,
        discoveryStatus: 'url-generated',
        discoveryNote: 'Profile link तैयार है।'
      };
    }
    options.signal.addEventListener('abort', onExternalAbort, { once: true });
  }

  try {
    const res = await fetchFn(`https://api.github.com/users/${encodeURIComponent(cleanUser)}`, {
      method: 'GET',
      headers: { Accept: 'application/vnd.github+json' },
      signal: controller.signal
    });

    if (res.status === 404) {
      const result: SocialProfileDiscoveryResult = {
        platform: 'github',
        username: cleanUser,
        profileUrl: `https://github.com/${cleanUser}`,
        discoveryStatus: 'not-found',
        discoverySource: 'github-public-api',
        discoveryNote: 'GitHub API पर यह username नहीं मिला। कृपया spelling जाँचें।'
      };
      discoveryCache.set(cacheKey, { value: result, ts: Date.now() });
      return result;
    }

    if (res.status === 403 || res.status === 429) {
      return {
        platform: 'github',
        username: cleanUser,
        profileUrl: `https://github.com/${cleanUser}`,
        discoveryStatus: 'rate-limited',
        discoverySource: 'github-public-api',
        discoveryNote: 'GitHub API सीमा अस्थायी रूप से पूरी हो गई है। Profile link तैयार है — कृपया कुछ समय बाद पुनः जाँचें।'
      };
    }

    if (!res.ok) {
      return {
        platform: 'github',
        username: cleanUser,
        profileUrl: `https://github.com/${cleanUser}`,
        discoveryStatus: 'unavailable',
        discoverySource: 'github-public-api',
        discoveryNote: SOCIAL_UNAVAILABLE_MESSAGE
      };
    }

    const data = (await res.json()) as Record<string, unknown>;
    const login = String(data.login || cleanUser).trim();
    const rawName = typeof data.name === 'string' ? data.name.trim().slice(0, 80) : '';
    const rawAvatar = typeof data.avatar_url === 'string' ? data.avatar_url : '';
    const htmlCheck = validateOptionalHttpsUrl(String(data.html_url || `https://github.com/${login}`), 300);

    const verifiedResult: SocialProfileDiscoveryResult = {
      platform: 'github',
      username: login.toLowerCase(),
      profileUrl: htmlCheck.valid && htmlCheck.url ? htmlCheck.url : `https://github.com/${login}`,
      discoveryStatus: 'verified',
      discoverySource: 'github-public-api',
      displayName: rawName || undefined,
      avatarUrl: isAllowedGitHubAvatarUrl(rawAvatar) ? rawAvatar.trim() : undefined,
      followersCount: typeof data.followers === 'number' && Number.isFinite(data.followers) ? data.followers : undefined,
      publicReposCount: typeof data.public_repos === 'number' && Number.isFinite(data.public_repos) ? data.public_repos : undefined,
      discoveryNote: 'GitHub Public API पर यह सार्वजनिक handle मिला (अकाउंट स्वामित्व की पुष्टि नहीं)।'
    };
    discoveryCache.set(cacheKey, { value: verifiedResult, ts: Date.now() });
    return verifiedResult;
  } catch (err) {
    const isAbort = err instanceof Error && err.name === 'AbortError';
    return {
      platform: 'github',
      username: cleanUser,
      profileUrl: `https://github.com/${cleanUser}`,
      discoveryStatus: 'unavailable',
      discoverySource: 'github-public-api',
      discoveryNote: isAbort
        ? 'GitHub API अनुरोध का समय समाप्त हो गया। Profile link तैयार है।'
        : SOCIAL_UNAVAILABLE_MESSAGE
    };
  } finally {
    clearTimeout(timer);
    if (options?.signal) {
      options.signal.removeEventListener('abort', onExternalAbort);
    }
  }
}

export const PLATFORM_ADAPTERS: Record<SocialPlatformId, PlatformAdapter> = {
  github: {
    id: 'github',
    hasAuthorizedPublicApi: true,
    apiRequirementNote: 'GitHub Official Public REST API v3 (unauthenticated, CORS-enabled).',
    fetchProfile: fetchGitHubPublicProfile
  },
  instagram: makeUnavailableAdapter('instagram', 'Meta Graph API (OAuth + App ID/Secret) required.'),
  facebook: makeUnavailableAdapter('facebook', 'Meta Graph API (OAuth + App ID/Secret) required.'),
  youtube: makeUnavailableAdapter('youtube', 'YouTube Data API v3 server-side API key required.'),
  x: makeUnavailableAdapter('x', 'X API v2 Bearer Token / OAuth required.'),
  telegram: makeUnavailableAdapter('telegram', 'Telegram Bot API Token (server-side) required.'),
  whatsapp: makeUnavailableAdapter('whatsapp', 'No public WhatsApp profile lookup API exists.'),
  linkedin: makeUnavailableAdapter('linkedin', 'LinkedIn API OAuth 2.0 + Partner access required.'),
  pinterest: makeUnavailableAdapter('pinterest', 'Pinterest API v5 OAuth token required.'),
  snapchat: makeUnavailableAdapter('snapchat', 'No public Snapchat profile lookup API exists.'),
  threads: makeUnavailableAdapter('threads', 'Meta Threads API OAuth token required.'),
  website: makeUnavailableAdapter('website', 'Direct cross-origin website metadata fetching is blocked by CORS.')
};

export function clearSocialDiscoveryCache() {
  discoveryCache.clear();
}

export async function fetchPublicSocialProfile(
  platform: SocialPlatformId,
  usernameOrUrl: string,
  options?: { signal?: AbortSignal; fetchImpl?: typeof fetch; timeoutMs?: number }
): Promise<SocialProfileDiscoveryResult> {
  const generated = generateSocialProfileUrl(platform, usernameOrUrl);
  if (!generated.valid) {
    return {
      platform,
      username: normalizeSocialUsername(platform, usernameOrUrl),
      profileUrl: '',
      discoveryStatus: 'invalid',
      discoveryNote: generated.error || 'कृपया मान्य username या प्रोफ़ाइल URL दर्ज करें।'
    };
  }

  const adapter = PLATFORM_ADAPTERS[platform];
  return adapter.fetchProfile(generated.username, generated.profileUrl, options);
}

export function buildSocialAccountId(platform: SocialPlatformId, seed?: string): string {
  const safeSeed = String(seed || '').toLowerCase().replace(/[^a-z0-9]/g, '').slice(0, 12);
  const rand = Math.random().toString(36).slice(2, 8);
  return `sa_${platform}_${safeSeed || 'acc'}_${Date.now().toString(36)}_${rand}`;
}

export function getSocialAccountDedupeKey(platform: SocialPlatformId, profileUrl: string, username: string): string {
  const cleanUrl = String(profileUrl || '').trim().toLowerCase().replace(/\/+$/, '');
  const cleanUser = normalizeSocialUsername(platform, username);
  return `${platform}::${cleanUrl || cleanUser}`;
}

export function isAllowedGitHubAvatarUrl(raw?: string | null): boolean {
  const trimmed = String(raw || '').trim();
  if (!trimmed || trimmed.length > 400) return false;
  const baseCheck = validateOptionalHttpsUrl(trimmed, 400);
  if (!baseCheck.valid || !baseCheck.url) return false;
  try {
    const parsed = new URL(baseCheck.url);
    return (
      parsed.protocol === 'https:' &&
      parsed.hostname === 'avatars.githubusercontent.com' &&
      !parsed.port &&
      !parsed.username &&
      !parsed.password
    );
  } catch {
    return false;
  }
}

export function sanitizeSocialAccountEntry(raw: Partial<SocialAccountEntry>): SocialAccountEntry | null {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return null;
  if (typeof raw.platform !== 'string' || !(raw.platform in PLATFORM_ADAPTERS)) return null;
  const platform = raw.platform as SocialPlatformId;
  const check = validateSocialProfileUrl(platform, String(raw.profileUrl || ''));
  if (!check.valid || !check.url) return null;

  // Enforce explicit consent before persisting/displaying phone-number WhatsApp links
  if (platform === 'whatsapp' && check.containsPhoneNumber && raw.whatsappPhoneConsent !== true) {
    return null;
  }

  const safeAvatarUrl =
    typeof raw.avatarUrl === 'string' && isAllowedGitHubAvatarUrl(raw.avatarUrl)
      ? raw.avatarUrl.trim()
      : '';
  const safeStatus: SocialDiscoveryStatus =
    raw.discoveryStatus === 'verified' && platform === 'github'
      ? 'verified'
      : raw.discoveryStatus === 'not-found' ||
          raw.discoveryStatus === 'rate-limited' ||
          raw.discoveryStatus === 'unavailable' ||
          raw.discoveryStatus === 'url-generated' ||
          raw.discoveryStatus === 'format-valid'
        ? raw.discoveryStatus
        : 'url-generated';

  return {
    id: typeof raw.id === 'string' && /^sa_[a-z0-9_-]{3,80}$/i.test(raw.id)
      ? raw.id
      : buildSocialAccountId(platform, check.username),
    platform,
    username: typeof raw.username === 'string' && raw.username.trim()
      ? normalizeSocialUsername(platform, raw.username)
      : check.username,
    profileUrl: check.url,
    displayName: typeof raw.displayName === 'string' && raw.displayName.trim() && platform === 'github' && safeStatus === 'verified'
      ? raw.displayName.trim().slice(0, 80)
      : undefined,
    avatarUrl: safeAvatarUrl && platform === 'github' && safeStatus === 'verified'
      ? safeAvatarUrl
      : undefined,
    discoveryStatus: safeStatus,
    discoverySource: typeof raw.discoverySource === 'string' && raw.discoverySource.trim() && safeStatus === 'verified'
      ? raw.discoverySource.trim().slice(0, 40)
      : undefined,
    discoveryNote: typeof raw.discoveryNote === 'string' && raw.discoveryNote.trim()
      ? raw.discoveryNote.trim().slice(0, 220)
      : undefined,
    followersCount:
      typeof raw.followersCount === 'number' && Number.isFinite(raw.followersCount) && platform === 'github' && safeStatus === 'verified'
        ? Math.max(0, Math.round(raw.followersCount))
        : undefined,
    publicReposCount:
      typeof raw.publicReposCount === 'number' && Number.isFinite(raw.publicReposCount) && platform === 'github' && safeStatus === 'verified'
        ? Math.max(0, Math.round(raw.publicReposCount))
        : undefined,
    whatsappPhoneConsent: platform === 'whatsapp' && check.containsPhoneNumber ? true : undefined,
    isLegacySynced: ['instagram', 'facebook', 'youtube', 'website'].includes(platform),
    updatedAt: typeof raw.updatedAt === 'number' && Number.isFinite(raw.updatedAt) ? raw.updatedAt : Date.now()
  };
}

export function sanitizeSocialAccountsList(rawList: unknown): SocialAccountEntry[] {
  if (!Array.isArray(rawList)) return [];
  const byKey = new Map<string, SocialAccountEntry>();
  for (const item of rawList.slice(0, MAX_SOCIAL_ACCOUNTS)) {
    const clean = sanitizeSocialAccountEntry(item as Partial<SocialAccountEntry>);
    if (!clean) continue;
    const key = getSocialAccountDedupeKey(clean.platform, clean.profileUrl, clean.username);
    if (!byKey.has(key)) {
      byKey.set(key, clean);
    }
  }
  return Array.from(byKey.values());
}

export function buildAccountsFromLegacySocialLinks(
  links?: Partial<SocialLinks> | null,
  updatedAt = 0
): SocialAccountEntry[] {
  if (!links) return [];
  const legacyKeys: Array<keyof SocialLinks> = ['instagram', 'facebook', 'youtube', 'website'];
  const entries: SocialAccountEntry[] = [];

  for (const key of legacyKeys) {
    const rawUrl = String(links[key] || '').trim();
    if (!rawUrl) continue;
    const parsed = validateSocialProfileUrl(key, rawUrl);
    if (!parsed.valid || !parsed.url) continue;
    entries.push({
      id: `sa_legacy_${key}`,
      platform: key,
      username: parsed.username,
      profileUrl: parsed.url,
      discoveryStatus: 'unavailable',
      discoveryNote: SOCIAL_UNAVAILABLE_MESSAGE,
      isLegacySynced: true,
      updatedAt: updatedAt || Date.now()
    });
  }

  return entries;
}

export function buildLegacySocialLinksFromAccounts(accounts: SocialAccountEntry[]): SocialLinks {
  const result: SocialLinks = {
    instagram: '',
    facebook: '',
    youtube: '',
    website: ''
  };

  for (const acc of accounts) {
    if (
      (acc.platform === 'instagram' ||
        acc.platform === 'facebook' ||
        acc.platform === 'youtube' ||
        acc.platform === 'website') &&
      !result[acc.platform]
    ) {
      const check = validateOptionalHttpsUrl(acc.profileUrl, 300);
      if (check.valid && check.url) {
        result[acc.platform] = check.url;
      }
    }
  }

  return result;
}

export function getLocalOnlySocialAccountIds(accounts: SocialAccountEntry[]): Set<string> {
  const localOnly = new Set<string>();
  const seenLegacy = new Set<string>();
  for (const acc of accounts) {
    if (
      acc.platform === 'instagram' ||
      acc.platform === 'facebook' ||
      acc.platform === 'youtube' ||
      acc.platform === 'website'
    ) {
      if (!seenLegacy.has(acc.platform)) {
        seenLegacy.add(acc.platform);
        continue;
      }
    }
    localOnly.add(acc.id);
  }
  return localOnly;
}

export function isExtendedAccountOutsideLegacy(accounts: SocialAccountEntry[]): boolean {
  return getLocalOnlySocialAccountIds(accounts).size > 0;
}

export function loadSocialAccounts(
  uid: string | null,
  legacySocialLinks?: Partial<SocialLinks> | null,
  firestoreSocialAccounts?: SocialAccountEntry[] | null,
  options?: {
    isCurrentOwner?: boolean;
    storage?: Pick<Storage, 'getItem' | 'setItem' | 'removeItem'> | null;
  }
): SocialAccountEntry[] {
  const legacyEntries = buildAccountsFromLegacySocialLinks(legacySocialLinks);
  const byKey = new Map<string, SocialAccountEntry>();

  const pushUnique = (entry: SocialAccountEntry | null) => {
    if (!entry) return;
    const key = getSocialAccountDedupeKey(entry.platform, entry.profileUrl, entry.username);
    if (!byKey.has(key)) {
      byKey.set(key, entry);
    }
  };

  // 1. Prefer canonical Firestore socialAccounts if present (post-rules-approval)
  if (Array.isArray(firestoreSocialAccounts) && firestoreSocialAccounts.length > 0) {
    firestoreSocialAccounts.forEach(item => pushUnique(sanitizeSocialAccountEntry(item)));
  }

  // 2. For the signed-in owner ONLY, merge local extended compatibility cache
  if (uid && options?.isCurrentOwner !== false) {
    const storage = getSafeStorage(options?.storage);
    if (storage) {
      try {
        const raw = storage.getItem(`${SOCIAL_ACCOUNTS_STORAGE_PREFIX}${uid}`);
        if (raw) {
          const parsed = JSON.parse(raw);
          if (Array.isArray(parsed)) {
            parsed.forEach(item => pushUnique(sanitizeSocialAccountEntry(item)));
          }
        }
      } catch {
        // Ignore corrupted local cache safely
      }
    }
  }

  // 3. Always preserve backward-compatible legacy Firestore socialLinks
  legacyEntries.forEach(entry => pushUnique(entry));

  return Array.from(byKey.values()).slice(0, MAX_SOCIAL_ACCOUNTS);
}

export function saveSocialAccounts(
  uid: string,
  accounts: SocialAccountEntry[],
  options?: {
    storage?: Pick<Storage, 'getItem' | 'setItem' | 'removeItem'> | null;
  }
): {
  sanitizedAccounts: SocialAccountEntry[];
  legacySocialLinks: SocialLinks;
  extendedSyncPendingRules: boolean;
  firestoreSyncedFields: Array<keyof SocialLinks>;
} {
  const byKey = new Map<string, SocialAccountEntry>();
  for (const raw of accounts.slice(0, MAX_SOCIAL_ACCOUNTS)) {
    const clean = sanitizeSocialAccountEntry(raw);
    if (!clean) continue;
    const key = getSocialAccountDedupeKey(clean.platform, clean.profileUrl, clean.username);
    if (!byKey.has(key)) {
      byKey.set(key, clean);
    }
  }

  const sanitizedAccounts = Array.from(byKey.values());
  const legacySocialLinks = buildLegacySocialLinksFromAccounts(sanitizedAccounts);
  const extendedSyncPendingRules = isExtendedAccountOutsideLegacy(sanitizedAccounts);

  if (uid) {
    const storage = getSafeStorage(options?.storage);
    if (storage) {
      try {
        if (sanitizedAccounts.length > 0) {
          storage.setItem(
            `${SOCIAL_ACCOUNTS_STORAGE_PREFIX}${uid}`,
            JSON.stringify(sanitizedAccounts)
          );
        } else {
          storage.removeItem(`${SOCIAL_ACCOUNTS_STORAGE_PREFIX}${uid}`);
        }
      } catch {
        // Ignore quota errors gracefully; legacy 4 fields still sync to Firestore
      }
    }
  }

  return {
    sanitizedAccounts,
    legacySocialLinks,
    extendedSyncPendingRules,
    firestoreSyncedFields: ['instagram', 'facebook', 'youtube', 'website']
  };
}

export function deleteSocialAccount(
  uid: string,
  accountId: string,
  currentAccounts: SocialAccountEntry[],
  options?: {
    storage?: Pick<Storage, 'getItem' | 'setItem' | 'removeItem'> | null;
  }
): {
  accounts: SocialAccountEntry[];
  legacySocialLinks: SocialLinks;
  extendedSyncPendingRules: boolean;
} {
  const remaining = currentAccounts.filter(acc => acc.id !== accountId);
  const res = saveSocialAccounts(uid, remaining, options);
  return {
    accounts: res.sanitizedAccounts,
    legacySocialLinks: res.legacySocialLinks,
    extendedSyncPendingRules: res.extendedSyncPendingRules
  };
}
