// src/utils/communitySafeUtils.ts
function validateOptionalHttpsUrl(raw, maxLength = 300) {
  const trimmed = String(raw || "").trim();
  if (!trimmed) {
    return { valid: true, url: "" };
  }
  if (trimmed.length > maxLength) {
    return {
      valid: false,
      url: "",
      error: `URL ${maxLength} \u0905\u0915\u094D\u0937\u0930\u094B\u0902 \u0938\u0947 \u0905\u0927\u093F\u0915 \u0928\u0939\u0940\u0902 \u0939\u094B \u0938\u0915\u0924\u093E\u0964`
    };
  }
  if (/^(javascript|data|vbscript|file):/i.test(trimmed)) {
    return {
      valid: false,
      url: "",
      error: "\u0905\u0938\u0941\u0930\u0915\u094D\u0937\u093F\u0924 URL \u0938\u094D\u0915\u0940\u092E \u0915\u0940 \u0905\u0928\u0941\u092E\u0924\u093F \u0928\u0939\u0940\u0902 \u0939\u0948\u0964"
    };
  }
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol !== "https:") {
      return {
        valid: false,
        url: "",
        error: "\u0915\u0947\u0935\u0932 \u0938\u0941\u0930\u0915\u094D\u0937\u093F\u0924 https:// \u0932\u093F\u0902\u0915 \u0939\u0940 \u092E\u093E\u0928\u094D\u092F \u0939\u0948\u0902\u0964"
      };
    }
    if (!parsed.hostname || !parsed.hostname.includes(".")) {
      return {
        valid: false,
        url: "",
        error: "\u0915\u0943\u092A\u092F\u093E \u090F\u0915 \u092E\u093E\u0928\u094D\u092F domain \u0935\u093E\u0932\u093E https:// URL \u0926\u0930\u094D\u091C \u0915\u0930\u0947\u0902\u0964"
      };
    }
    return { valid: true, url: parsed.toString() };
  } catch {
    return {
      valid: false,
      url: "",
      error: "\u0915\u0943\u092A\u092F\u093E \u092E\u093E\u0928\u094D\u092F https:// URL \u0926\u0930\u094D\u091C \u0915\u0930\u0947\u0902\u0964"
    };
  }
}

// src/services/socialAccountsService.ts
var SOCIAL_UNAVAILABLE_MESSAGE = "Profile link \u0924\u0948\u092F\u093E\u0930 \u0939\u0948\u0964 \u0905\u0915\u093E\u0909\u0902\u091F \u0915\u0940 \u0935\u093E\u0938\u094D\u0924\u0935\u093F\u0915 \u0909\u092A\u0932\u092C\u094D\u0927\u0924\u093E \u0915\u0940 \u092A\u0941\u0937\u094D\u091F\u093F \u0907\u0938 \u092A\u094D\u0932\u0947\u091F\u092B\u0949\u0930\u094D\u092E \u0938\u0947 \u0909\u092A\u0932\u092C\u094D\u0927 \u0928\u0939\u0940\u0902 \u0939\u0948\u0964";
var SOCIAL_ACCOUNTS_STORAGE_PREFIX = "sainiwalaa_social_accounts_v1_";
var MAX_SOCIAL_ACCOUNTS = 20;
var DISCOVERY_TIMEOUT_MS = 7e3;
var DISCOVERY_CACHE_TTL_MS = 5 * 6e4;
var discoveryCache = /* @__PURE__ */ new Map();
function getSafeStorage(storage) {
  if (storage !== void 0) return storage;
  if (typeof window === "undefined") return null;
  try {
    return window.localStorage;
  } catch {
    return null;
  }
}
function cleanHost(hostname) {
  return String(hostname || "").trim().toLowerCase().replace(/^www\./, "");
}
function getPathSegments(pathname) {
  return String(pathname || "").split("/").map((seg) => {
    try {
      return decodeURIComponent(seg).trim();
    } catch {
      return seg.trim();
    }
  }).filter(Boolean);
}
function isUnsafeUrlScheme(raw) {
  return /^(javascript|data|vbscript|file|ftp|blob):/i.test(String(raw || "").trim());
}
function isWhatsAppPhoneUrl(rawUrl) {
  const trimmed = String(rawUrl || "").trim();
  if (!trimmed) return false;
  try {
    const parsed = new URL(trimmed);
    const host = cleanHost(parsed.hostname);
    if (host === "wa.me") {
      const segs = getPathSegments(parsed.pathname);
      return Boolean(segs[0] && /^\+?\d{6,15}$/.test(segs[0].replace(/[\s()-]/g, "")));
    }
    if (host === "api.whatsapp.com" || host === "web.whatsapp.com") {
      const phone = (parsed.searchParams.get("phone") || "").replace(/[\s()-]/g, "");
      return /^\+?\d{6,15}$/.test(phone);
    }
    return false;
  } catch {
    return false;
  }
}
function maskWhatsAppDisplayLabel(url, consented = false) {
  if (!isWhatsAppPhoneUrl(url)) {
    const parsed = parseSocialProfileUrl(url);
    if (parsed.valid && parsed.username) return parsed.username;
    return "WhatsApp Link";
  }
  if (!consented) return "WhatsApp (Consent \u0906\u0935\u0936\u094D\u092F\u0915)";
  try {
    const u = new URL(url);
    const host = cleanHost(u.hostname);
    const rawDigits = host === "wa.me" ? (getPathSegments(u.pathname)[0] || "").replace(/\D/g, "") : (u.searchParams.get("phone") || "").replace(/\D/g, "");
    if (rawDigits.length >= 4) {
      return `WhatsApp \u2022\u2022\u2022${rawDigits.slice(-4)}`;
    }
  } catch {
  }
  return "WhatsApp Contact";
}
function normalizeSocialUsername(platform, raw) {
  const trimmed = String(raw || "").trim().replace(/\u200B|\u200C|\u200D|\uFEFF/g, "").replace(/\s+/g, "");
  if (!trimmed) return "";
  if (platform === "website") {
    return trimmed;
  }
  if (platform === "whatsapp") {
    return trimmed.replace(/^@+/, "");
  }
  const withoutAt = trimmed.replace(/^@+/, "").replace(/\/+$/, "");
  if (platform === "instagram" || platform === "threads" || platform === "x" || platform === "pinterest" || platform === "snapchat" || platform === "telegram" || platform === "github" || platform === "facebook") {
    return withoutAt.toLowerCase();
  }
  if (platform === "youtube") {
    return withoutAt;
  }
  if (platform === "linkedin") {
    return withoutAt.toLowerCase();
  }
  return withoutAt;
}
var INSTAGRAM_NON_PROFILE_SLUGS = /* @__PURE__ */ new Set([
  "p",
  "reel",
  "reels",
  "stories",
  "explore",
  "accounts",
  "direct",
  "tv",
  "about",
  "developer"
]);
var FACEBOOK_NON_PROFILE_SLUGS = /* @__PURE__ */ new Set([
  "watch",
  "reel",
  "reels",
  "stories",
  "events",
  "groups",
  "marketplace",
  "share",
  "sharer.php",
  "permalink.php",
  "photo.php",
  "login",
  "help"
]);
var X_NON_PROFILE_SLUGS = /* @__PURE__ */ new Set([
  "home",
  "explore",
  "notifications",
  "messages",
  "search",
  "settings",
  "i",
  "intent",
  "compose",
  "hashtag"
]);
var GITHUB_NON_PROFILE_SLUGS = /* @__PURE__ */ new Set([
  "features",
  "enterprise",
  "explore",
  "topics",
  "trending",
  "collections",
  "events",
  "sponsors",
  "settings",
  "login",
  "signup",
  "marketplace",
  "pricing",
  "notifications",
  "issues",
  "pulls",
  "orgs"
]);
var TELEGRAM_NON_PROFILE_SLUGS = /* @__PURE__ */ new Set([
  "s",
  "share",
  "addstickers",
  "addemoji",
  "proxy",
  "joinchat",
  "login"
]);
var PINTEREST_NON_PROFILE_SLUGS = /* @__PURE__ */ new Set([
  "pin",
  "search",
  "ideas",
  "today",
  "settings",
  "business",
  "create",
  "login"
]);
var KNOWN_SOCIAL_HOST_RE = /^(?:www\.|m\.|mobile\.|story\.)?(?:instagram\.com|instagr\.am|facebook\.com|fb\.com|youtube\.com|x\.com|twitter\.com|t\.me|telegram\.me|telegram\.dog|wa\.me|whatsapp\.com|chat\.whatsapp\.com|api\.whatsapp\.com|linkedin\.com|[a-z]{2}\.linkedin\.com|pinterest\.com|[a-z]{2}\.pinterest\.com|github\.com|snapchat\.com|threads\.net|threads\.com)(?:[/?#].*)?$/i;
var KNOWN_WEBSITE_TLD_RE = /\.(?:com|in|org|net|io|co|ai|app|dev|edu|gov|info|biz|xyz|site|online|blog|store|shop|tech|me|tv|cc|us|uk|de|fr|ca|au|jp|sg|ae|co\.in|org\.in|gov\.in|ac\.in)$/i;
function normalizeCandidateUrlString(raw, allowGenericDomain = false) {
  const trimmed = String(raw || "").trim();
  if (!trimmed || isUnsafeUrlScheme(trimmed) || /\s/.test(trimmed)) return null;
  if (/^https?:\/\//i.test(trimmed)) return trimmed;
  if (KNOWN_SOCIAL_HOST_RE.test(trimmed)) {
    return `https://${trimmed}`;
  }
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
function parseSocialProfileUrl(raw) {
  const trimmed = String(raw || "").trim();
  if (!trimmed) {
    return { valid: false, platform: null, profileUrl: "", username: "", error: "\u0915\u0943\u092A\u092F\u093E URL \u092F\u093E username \u0926\u0930\u094D\u091C \u0915\u0930\u0947\u0902\u0964" };
  }
  if (isUnsafeUrlScheme(trimmed)) {
    return {
      valid: false,
      platform: null,
      profileUrl: "",
      username: "",
      error: "\u0905\u0938\u0941\u0930\u0915\u094D\u0937\u093F\u0924 URL \u0938\u094D\u0915\u0940\u092E \u0915\u0940 \u0905\u0928\u0941\u092E\u0924\u093F \u0928\u0939\u0940\u0902 \u0939\u0948\u0964 \u0915\u0947\u0935\u0932 https:// \u0932\u093F\u0902\u0915 \u092E\u093E\u0928\u094D\u092F \u0939\u0948\u0902\u0964"
    };
  }
  const candidate = normalizeCandidateUrlString(trimmed);
  if (!candidate) {
    return { valid: false, platform: null, profileUrl: "", username: "", error: "\u0905\u092E\u093E\u0928\u094D\u092F URL \u092A\u094D\u0930\u093E\u0930\u0942\u092A\u0964" };
  }
  let parsed;
  try {
    parsed = new URL(candidate);
  } catch {
    return { valid: false, platform: null, profileUrl: "", username: "", error: "\u0905\u092E\u093E\u0928\u094D\u092F URL \u092A\u094D\u0930\u093E\u0930\u0942\u092A\u0964" };
  }
  if (parsed.protocol === "http:") {
    return {
      valid: false,
      platform: null,
      profileUrl: "",
      username: "",
      error: "\u0915\u0947\u0935\u0932 \u0938\u0941\u0930\u0915\u094D\u0937\u093F\u0924 https:// \u0932\u093F\u0902\u0915 \u0939\u0940 \u092E\u093E\u0928\u094D\u092F \u0939\u0948\u0902\u0964"
    };
  }
  if (parsed.protocol !== "https:" || !parsed.hostname || !parsed.hostname.includes(".")) {
    return {
      valid: false,
      platform: null,
      profileUrl: "",
      username: "",
      error: "\u0915\u0943\u092A\u092F\u093E \u092E\u093E\u0928\u094D\u092F domain \u0935\u093E\u0932\u093E https:// URL \u0926\u0930\u094D\u091C \u0915\u0930\u0947\u0902\u0964"
    };
  }
  if (parsed.toString().length > 300) {
    return {
      valid: false,
      platform: null,
      profileUrl: "",
      username: "",
      error: "URL 300 \u0905\u0915\u094D\u0937\u0930\u094B\u0902 \u0938\u0947 \u0905\u0927\u093F\u0915 \u0928\u0939\u0940\u0902 \u0939\u094B \u0938\u0915\u0924\u093E\u0964"
    };
  }
  const host = cleanHost(parsed.hostname);
  const segs = getPathSegments(parsed.pathname);
  if (host === "instagram.com" || host === "instagr.am" || host === "m.instagram.com") {
    const first = (segs[0] || "").replace(/^@+/, "").toLowerCase();
    if (!first || INSTAGRAM_NON_PROFILE_SLUGS.has(first) || !/^[a-z0-9._]{1,30}$/.test(first)) {
      return {
        valid: false,
        platform: "instagram",
        profileUrl: "",
        username: "",
        error: "\u0915\u0943\u092A\u092F\u093E \u092E\u093E\u0928\u094D\u092F Instagram \u092A\u094D\u0930\u094B\u092B\u093C\u093E\u0907\u0932 \u0932\u093F\u0902\u0915 \u0926\u0930\u094D\u091C \u0915\u0930\u0947\u0902 (\u0909\u0926\u093E: https://www.instagram.com/username/)\u0964"
      };
    }
    return {
      valid: true,
      platform: "instagram",
      username: first,
      profileUrl: `https://www.instagram.com/${first}/`
    };
  }
  if (host === "facebook.com" || host === "fb.com" || host === "m.facebook.com" || host === "mobile.facebook.com") {
    const first = (segs[0] || "").trim();
    if (first.toLowerCase() === "profile.php") {
      const fbId = (parsed.searchParams.get("id") || "").trim();
      if (!/^\d{4,25}$/.test(fbId)) {
        return {
          valid: false,
          platform: "facebook",
          profileUrl: "",
          username: "",
          error: "\u0915\u0943\u092A\u092F\u093E \u092E\u093E\u0928\u094D\u092F Facebook profile.php?id=... \u0932\u093F\u0902\u0915 \u0926\u0930\u094D\u091C \u0915\u0930\u0947\u0902\u0964"
        };
      }
      return {
        valid: true,
        platform: "facebook",
        username: `id:${fbId}`,
        profileUrl: `https://www.facebook.com/profile.php?id=${fbId}`
      };
    }
    const cleanFb = first.replace(/^@+/, "");
    if (!cleanFb || FACEBOOK_NON_PROFILE_SLUGS.has(cleanFb.toLowerCase()) || !/^[a-zA-Z0-9.]{3,50}$/.test(cleanFb)) {
      return {
        valid: false,
        platform: "facebook",
        profileUrl: "",
        username: "",
        error: "\u0915\u0943\u092A\u092F\u093E \u092E\u093E\u0928\u094D\u092F Facebook \u092A\u094D\u0930\u094B\u092B\u093C\u093E\u0907\u0932 \u0932\u093F\u0902\u0915 \u0926\u0930\u094D\u091C \u0915\u0930\u0947\u0902 (\u0909\u0926\u093E: https://www.facebook.com/username)\u0964"
      };
    }
    return {
      valid: true,
      platform: "facebook",
      username: cleanFb.toLowerCase(),
      profileUrl: `https://www.facebook.com/${cleanFb}`
    };
  }
  if (host === "youtube.com" || host === "m.youtube.com") {
    const first = segs[0] || "";
    if (first.startsWith("@") && /^@[a-zA-Z0-9._-]{3,40}$/.test(first)) {
      const handle = first.slice(1);
      return {
        valid: true,
        platform: "youtube",
        username: `@${handle}`,
        profileUrl: `https://www.youtube.com/@${handle}`
      };
    }
    if ((first === "channel" || first === "c" || first === "user") && segs[1]) {
      const slug = segs[1];
      if (!/^[a-zA-Z0-9._-]{2,64}$/.test(slug)) {
        return {
          valid: false,
          platform: "youtube",
          profileUrl: "",
          username: "",
          error: "\u0915\u0943\u092A\u092F\u093E \u092E\u093E\u0928\u094D\u092F YouTube \u091A\u0948\u0928\u0932 \u0932\u093F\u0902\u0915 \u0926\u0930\u094D\u091C \u0915\u0930\u0947\u0902\u0964"
        };
      }
      return {
        valid: true,
        platform: "youtube",
        username: first === "channel" ? slug : `${first}/${slug}`,
        profileUrl: `https://www.youtube.com/${first}/${slug}`
      };
    }
    return {
      valid: false,
      platform: "youtube",
      profileUrl: "",
      username: "",
      error: "\u0915\u0943\u092A\u092F\u093E \u092E\u093E\u0928\u094D\u092F YouTube \u091A\u0948\u0928\u0932 \u0932\u093F\u0902\u0915 \u0926\u0930\u094D\u091C \u0915\u0930\u0947\u0902 (\u0909\u0926\u093E: https://www.youtube.com/@channelname)\u0964"
    };
  }
  if (host === "x.com" || host === "twitter.com" || host === "mobile.twitter.com" || host === "mobile.x.com") {
    const first = (segs[0] || "").replace(/^@+/, "").toLowerCase();
    if (!first || X_NON_PROFILE_SLUGS.has(first) || !/^[a-z0-9_]{1,15}$/.test(first)) {
      return {
        valid: false,
        platform: "x",
        profileUrl: "",
        username: "",
        error: "\u0915\u0943\u092A\u092F\u093E \u092E\u093E\u0928\u094D\u092F X (Twitter) \u092A\u094D\u0930\u094B\u092B\u093C\u093E\u0907\u0932 \u0932\u093F\u0902\u0915 \u0926\u0930\u094D\u091C \u0915\u0930\u0947\u0902 (\u0909\u0926\u093E: https://x.com/username)\u0964"
      };
    }
    return {
      valid: true,
      platform: "x",
      username: first,
      profileUrl: `https://x.com/${first}`
    };
  }
  if (host === "t.me" || host === "telegram.me" || host === "telegram.dog") {
    const first = (segs[0] || "").replace(/^@+/, "");
    if (!first || TELEGRAM_NON_PROFILE_SLUGS.has(first.toLowerCase())) {
      if (first.toLowerCase() === "s" && segs[1] && /^[a-zA-Z0-9_]{4,32}$/.test(segs[1])) {
        const cleanTg = segs[1].toLowerCase();
        return {
          valid: true,
          platform: "telegram",
          username: cleanTg,
          profileUrl: `https://t.me/${cleanTg}`
        };
      }
      return {
        valid: false,
        platform: "telegram",
        profileUrl: "",
        username: "",
        error: "\u0915\u0943\u092A\u092F\u093E \u092E\u093E\u0928\u094D\u092F Telegram \u0932\u093F\u0902\u0915 \u0926\u0930\u094D\u091C \u0915\u0930\u0947\u0902 (\u0909\u0926\u093E: https://t.me/username)\u0964"
      };
    }
    if (!/^[a-zA-Z0-9_]{4,32}$/.test(first)) {
      return {
        valid: false,
        platform: "telegram",
        profileUrl: "",
        username: "",
        error: "Telegram username 4 \u0938\u0947 32 \u0905\u0915\u094D\u0937\u0930\u094B\u0902 (a-z, 0-9, _) \u0915\u093E \u0939\u094B\u0928\u093E \u091A\u093E\u0939\u093F\u090F\u0964"
      };
    }
    return {
      valid: true,
      platform: "telegram",
      username: first.toLowerCase(),
      profileUrl: `https://t.me/${first}`
    };
  }
  if (host === "wa.me" || host === "whatsapp.com" || host === "chat.whatsapp.com" || host === "api.whatsapp.com") {
    if (host === "chat.whatsapp.com" && segs[0] && /^[a-zA-Z0-9_-]{8,40}$/.test(segs[0])) {
      return {
        valid: true,
        platform: "whatsapp",
        username: "group-invite",
        profileUrl: `https://chat.whatsapp.com/${segs[0]}`,
        containsPhoneNumber: false
      };
    }
    if (host === "whatsapp.com" && segs[0] === "channel" && segs[1] && /^[a-zA-Z0-9_-]{8,40}$/.test(segs[1])) {
      return {
        valid: true,
        platform: "whatsapp",
        username: `channel/${segs[1]}`,
        profileUrl: `https://whatsapp.com/channel/${segs[1]}`,
        containsPhoneNumber: false
      };
    }
    if (host === "wa.me" && segs[0]) {
      const cleanedDigits = segs[0].replace(/[\s()-]/g, "");
      if (cleanedDigits === "message" && segs[1] && /^[a-zA-Z0-9_-]{8,40}$/.test(segs[1])) {
        return {
          valid: true,
          platform: "whatsapp",
          username: "business-link",
          profileUrl: `https://wa.me/message/${segs[1]}`,
          containsPhoneNumber: false
        };
      }
      if (/^\+?\d{6,15}$/.test(cleanedDigits)) {
        const digitsOnly = cleanedDigits.replace(/\D/g, "");
        return {
          valid: true,
          platform: "whatsapp",
          username: `wa-${digitsOnly.slice(-4)}`,
          profileUrl: `https://wa.me/${digitsOnly}`,
          containsPhoneNumber: true
        };
      }
    }
    if (host === "api.whatsapp.com" && segs[0] === "send") {
      const phoneDigits = (parsed.searchParams.get("phone") || "").replace(/\D/g, "");
      if (/^\d{6,15}$/.test(phoneDigits)) {
        return {
          valid: true,
          platform: "whatsapp",
          username: `wa-${phoneDigits.slice(-4)}`,
          profileUrl: `https://wa.me/${phoneDigits}`,
          containsPhoneNumber: true
        };
      }
    }
    return {
      valid: false,
      platform: "whatsapp",
      profileUrl: "",
      username: "",
      error: "\u0915\u0943\u092A\u092F\u093E \u092E\u093E\u0928\u094D\u092F \u0938\u093E\u0930\u094D\u0935\u091C\u0928\u093F\u0915 WhatsApp \u0932\u093F\u0902\u0915 \u0926\u0930\u094D\u091C \u0915\u0930\u0947\u0902 (channel, group invite, \u092F\u093E consent \u0915\u0947 \u0938\u093E\u0925 wa.me \u0932\u093F\u0902\u0915)\u0964"
    };
  }
  if (host === "linkedin.com" || host.endsWith(".linkedin.com")) {
    const section = (segs[0] || "").toLowerCase();
    const slug = (segs[1] || "").trim();
    if ((section === "in" || section === "company") && slug && /^[a-zA-Z0-9%_.-]{3,100}$/.test(slug)) {
      return {
        valid: true,
        platform: "linkedin",
        username: slug,
        profileUrl: `https://www.linkedin.com/${section}/${slug}`
      };
    }
    return {
      valid: false,
      platform: "linkedin",
      profileUrl: "",
      username: "",
      error: "\u0915\u0943\u092A\u092F\u093E \u092E\u093E\u0928\u094D\u092F LinkedIn \u092A\u094D\u0930\u094B\u092B\u093C\u093E\u0907\u0932 \u0932\u093F\u0902\u0915 \u0926\u0930\u094D\u091C \u0915\u0930\u0947\u0902 (\u0909\u0926\u093E: https://www.linkedin.com/in/your-name)\u0964"
    };
  }
  if (host === "pinterest.com" || host.startsWith("pinterest.") || host.endsWith(".pinterest.com")) {
    const first = (segs[0] || "").replace(/^@+/, "").toLowerCase();
    if (!first || PINTEREST_NON_PROFILE_SLUGS.has(first) || !/^[a-z0-9_.-]{3,40}$/.test(first)) {
      return {
        valid: false,
        platform: "pinterest",
        profileUrl: "",
        username: "",
        error: "\u0915\u0943\u092A\u092F\u093E \u092E\u093E\u0928\u094D\u092F Pinterest \u092A\u094D\u0930\u094B\u092B\u093C\u093E\u0907\u0932 \u0932\u093F\u0902\u0915 \u0926\u0930\u094D\u091C \u0915\u0930\u0947\u0902 (\u0909\u0926\u093E: https://www.pinterest.com/username/)\u0964"
      };
    }
    return {
      valid: true,
      platform: "pinterest",
      username: first,
      profileUrl: `https://www.pinterest.com/${first}/`
    };
  }
  if (host === "github.com") {
    const first = (segs[0] || "").replace(/^@+/, "");
    if (!first || GITHUB_NON_PROFILE_SLUGS.has(first.toLowerCase()) || segs.length > 1 || !/^[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,37}[a-zA-Z0-9])?$/.test(first)) {
      return {
        valid: false,
        platform: "github",
        profileUrl: "",
        username: "",
        error: "\u0915\u0943\u092A\u092F\u093E \u092E\u093E\u0928\u094D\u092F GitHub \u092A\u094D\u0930\u094B\u092B\u093C\u093E\u0907\u0932 \u0932\u093F\u0902\u0915 \u0926\u0930\u094D\u091C \u0915\u0930\u0947\u0902 (\u0909\u0926\u093E: https://github.com/username)\u0964"
      };
    }
    return {
      valid: true,
      platform: "github",
      username: first.toLowerCase(),
      profileUrl: `https://github.com/${first}`
    };
  }
  if (host === "snapchat.com" || host === "story.snapchat.com") {
    const first = segs[0] || "";
    if (first.toLowerCase() === "add" && segs[1] && /^[a-zA-Z0-9._-]{3,20}$/.test(segs[1])) {
      const snapUser = segs[1].toLowerCase();
      return {
        valid: true,
        platform: "snapchat",
        username: snapUser,
        profileUrl: `https://www.snapchat.com/add/${snapUser}`
      };
    }
    if (first.startsWith("@") && /^@[a-zA-Z0-9._-]{3,20}$/.test(first)) {
      const snapUser = first.slice(1).toLowerCase();
      return {
        valid: true,
        platform: "snapchat",
        username: snapUser,
        profileUrl: `https://www.snapchat.com/@${snapUser}`
      };
    }
    return {
      valid: false,
      platform: "snapchat",
      profileUrl: "",
      username: "",
      error: "\u0915\u0943\u092A\u092F\u093E \u092E\u093E\u0928\u094D\u092F Snapchat \u092A\u094D\u0930\u094B\u092B\u093C\u093E\u0907\u0932 \u0932\u093F\u0902\u0915 \u0926\u0930\u094D\u091C \u0915\u0930\u0947\u0902 (\u0909\u0926\u093E: https://www.snapchat.com/add/username)\u0964"
    };
  }
  if (host === "threads.net" || host === "threads.com") {
    const first = (segs[0] || "").replace(/^@+/, "").toLowerCase();
    if (!first || !/^[a-z0-9._]{1,30}$/.test(first)) {
      return {
        valid: false,
        platform: "threads",
        profileUrl: "",
        username: "",
        error: "\u0915\u0943\u092A\u092F\u093E \u092E\u093E\u0928\u094D\u092F Threads \u092A\u094D\u0930\u094B\u092B\u093C\u093E\u0907\u0932 \u0932\u093F\u0902\u0915 \u0926\u0930\u094D\u091C \u0915\u0930\u0947\u0902 (\u0909\u0926\u093E: https://www.threads.net/@username)\u0964"
      };
    }
    return {
      valid: true,
      platform: "threads",
      username: first,
      profileUrl: `https://www.threads.net/@${first}`
    };
  }
  const check = validateOptionalHttpsUrl(parsed.toString(), 300);
  if (!check.valid || !check.url) {
    return {
      valid: false,
      platform: "website",
      profileUrl: "",
      username: "",
      error: check.error || "\u0915\u0943\u092A\u092F\u093E \u092E\u093E\u0928\u094D\u092F https:// \u0935\u0947\u092C\u0938\u093E\u0907\u091F URL \u0926\u0930\u094D\u091C \u0915\u0930\u0947\u0902\u0964"
    };
  }
  return {
    valid: true,
    platform: "website",
    username: cleanHost(parsed.hostname),
    profileUrl: check.url
  };
}
function generateSocialProfileUrl(platform, rawInput) {
  const trimmed = String(rawInput || "").trim();
  if (!trimmed) {
    return { valid: false, username: "", profileUrl: "", error: "\u0915\u0943\u092A\u092F\u093E username \u092F\u093E \u092A\u094D\u0930\u094B\u092B\u093C\u093E\u0907\u0932 \u0932\u093F\u0902\u0915 \u0926\u0930\u094D\u091C \u0915\u0930\u0947\u0902\u0964" };
  }
  if (isUnsafeUrlScheme(trimmed)) {
    return { valid: false, username: "", profileUrl: "", error: "\u0905\u0938\u0941\u0930\u0915\u094D\u0937\u093F\u0924 URL \u0938\u094D\u0915\u0940\u092E \u0915\u0940 \u0905\u0928\u0941\u092E\u0924\u093F \u0928\u0939\u0940\u0902 \u0939\u0948\u0964" };
  }
  const urlCandidate = normalizeCandidateUrlString(trimmed);
  if (urlCandidate) {
    const parsed = parseSocialProfileUrl(trimmed);
    if (!parsed.valid) {
      return { valid: false, username: "", profileUrl: "", error: parsed.error };
    }
    if (parsed.platform && parsed.platform !== platform && platform !== "website") {
      return {
        valid: false,
        username: "",
        profileUrl: "",
        error: `\u092F\u0939 \u0932\u093F\u0902\u0915 ${parsed.platform} \u0915\u093E \u0932\u0917\u0924\u093E \u0939\u0948, ${platform} \u0915\u093E \u0928\u0939\u0940\u0902\u0964`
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
    return { valid: false, username: "", profileUrl: "", error: "Username \u092E\u0947\u0902 \u0938\u094D\u092A\u0947\u0938 (space) \u0915\u0940 \u0905\u0928\u0941\u092E\u0924\u093F \u0928\u0939\u0940\u0902 \u0939\u0948\u0964" };
  }
  const normalized = normalizeSocialUsername(platform, trimmed);
  switch (platform) {
    case "instagram":
      if (!/^[a-z0-9._]{1,30}$/.test(normalized) || normalized.startsWith(".") || normalized.endsWith(".") || normalized.includes("..")) {
        return { valid: false, username: normalized, profileUrl: "", error: "Instagram username \u0905\u092E\u093E\u0928\u094D\u092F \u0939\u0948 (a-z, 0-9, _, .)\u0964" };
      }
      return { valid: true, username: normalized, profileUrl: `https://www.instagram.com/${normalized}/` };
    case "facebook":
      if (!/^[a-z0-9.]{3,50}$/.test(normalized) || normalized.startsWith(".") || normalized.endsWith(".")) {
        return { valid: false, username: normalized, profileUrl: "", error: "Facebook username \u0905\u092E\u093E\u0928\u094D\u092F \u0939\u0948\u0964" };
      }
      return { valid: true, username: normalized, profileUrl: `https://www.facebook.com/${normalized}` };
    case "youtube":
      if (!/^[a-zA-Z0-9._-]{3,40}$/.test(normalized)) {
        return { valid: false, username: normalized, profileUrl: "", error: "YouTube handle 3 \u0938\u0947 40 \u0905\u0915\u094D\u0937\u0930\u094B\u0902 \u0915\u093E \u0939\u094B\u0928\u093E \u091A\u093E\u0939\u093F\u090F\u0964" };
      }
      return { valid: true, username: `@${normalized}`, profileUrl: `https://www.youtube.com/@${normalized}` };
    case "x":
      if (!/^[a-z0-9_]{1,15}$/.test(normalized)) {
        return { valid: false, username: normalized, profileUrl: "", error: "X username \u0905\u0927\u093F\u0915\u0924\u092E 15 \u0905\u0915\u094D\u0937\u0930\u094B\u0902 (a-z, 0-9, _) \u0915\u093E \u0939\u094B\u0928\u093E \u091A\u093E\u0939\u093F\u090F\u0964" };
      }
      return { valid: true, username: normalized, profileUrl: `https://x.com/${normalized}` };
    case "telegram":
      if (!/^[a-z0-9_]{4,32}$/.test(normalized)) {
        return { valid: false, username: normalized, profileUrl: "", error: "Telegram username 4 \u0938\u0947 32 \u0905\u0915\u094D\u0937\u0930\u094B\u0902 (a-z, 0-9, _) \u0915\u093E \u0939\u094B\u0928\u093E \u091A\u093E\u0939\u093F\u090F\u0964" };
      }
      return { valid: true, username: normalized, profileUrl: `https://t.me/${normalized}` };
    case "github":
      if (!/^[a-z0-9](?:[a-z0-9-]{0,37}[a-z0-9])?$/.test(normalized)) {
        return { valid: false, username: normalized, profileUrl: "", error: "GitHub username \u0905\u092E\u093E\u0928\u094D\u092F \u0939\u0948\u0964" };
      }
      return { valid: true, username: normalized, profileUrl: `https://github.com/${normalized}` };
    case "threads":
      if (!/^[a-z0-9._]{1,30}$/.test(normalized) || normalized.startsWith(".") || normalized.endsWith(".")) {
        return { valid: false, username: normalized, profileUrl: "", error: "Threads username \u0905\u092E\u093E\u0928\u094D\u092F \u0939\u0948\u0964" };
      }
      return { valid: true, username: normalized, profileUrl: `https://www.threads.net/@${normalized}` };
    case "pinterest":
      if (!/^[a-z0-9_.-]{3,40}$/.test(normalized)) {
        return { valid: false, username: normalized, profileUrl: "", error: "Pinterest username \u0905\u092E\u093E\u0928\u094D\u092F \u0939\u0948\u0964" };
      }
      return { valid: true, username: normalized, profileUrl: `https://www.pinterest.com/${normalized}/` };
    case "snapchat":
      if (!/^[a-z0-9._-]{3,20}$/.test(normalized)) {
        return { valid: false, username: normalized, profileUrl: "", error: "Snapchat username 3 \u0938\u0947 20 \u0905\u0915\u094D\u0937\u0930\u094B\u0902 \u0915\u093E \u0939\u094B\u0928\u093E \u091A\u093E\u0939\u093F\u090F\u0964" };
      }
      return { valid: true, username: normalized, profileUrl: `https://www.snapchat.com/add/${normalized}` };
    case "linkedin":
      return {
        valid: false,
        username: normalized,
        profileUrl: "",
        error: "LinkedIn \u0915\u0947 \u0932\u093F\u090F \u0915\u0943\u092A\u092F\u093E \u092A\u0942\u0930\u093E https://www.linkedin.com/in/your-profile \u0932\u093F\u0902\u0915 \u092A\u0947\u0938\u094D\u091F \u0915\u0930\u0947\u0902\u0964"
      };
    case "whatsapp": {
      const digitsCheck = trimmed.replace(/[\s()-]/g, "");
      if (/^\+?\d{6,15}$/.test(digitsCheck)) {
        const digitsOnly = digitsCheck.replace(/\D/g, "");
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
        profileUrl: "",
        error: "WhatsApp \u0915\u0947 \u0932\u093F\u090F \u092E\u093E\u0928\u094D\u092F \u0938\u093E\u0930\u094D\u0935\u091C\u0928\u093F\u0915 \u0932\u093F\u0902\u0915 \u092A\u0947\u0938\u094D\u091F \u0915\u0930\u0947\u0902 (channel, group invite, \u092F\u093E wa.me \u0932\u093F\u0902\u0915)\u0964"
      };
    }
    case "website":
    default:
      return {
        valid: false,
        username: "",
        profileUrl: "",
        error: "Website \u0915\u0947 \u0932\u093F\u090F \u092A\u0942\u0930\u093E https:// \u0932\u093F\u0902\u0915 \u0926\u0930\u094D\u091C \u0915\u0930\u0947\u0902 (\u0909\u0926\u093E: https://example.com)\u0964"
      };
  }
}
function detectSocialPlatform(raw, selectedPlatform) {
  const trimmed = String(raw || "").trim().replace(/\u200B|\u200C|\u200D|\uFEFF/g, "");
  if (!trimmed) {
    return {
      platform: selectedPlatform || null,
      inputKind: "unknown",
      normalizedInput: "",
      extractedUsername: "",
      parsedUrl: "",
      requiresPlatformSelection: !selectedPlatform,
      isAmbiguous: false
    };
  }
  if (isUnsafeUrlScheme(trimmed)) {
    return {
      platform: null,
      inputKind: "url",
      normalizedInput: trimmed,
      extractedUsername: "",
      parsedUrl: "",
      requiresPlatformSelection: false,
      isAmbiguous: false,
      error: "\u0905\u0938\u0941\u0930\u0915\u094D\u0937\u093F\u0924 URL \u0938\u094D\u0915\u0940\u092E \u0915\u0940 \u0905\u0928\u0941\u092E\u0924\u093F \u0928\u0939\u0940\u0902 \u0939\u0948\u0964"
    };
  }
  const urlCandidate = normalizeCandidateUrlString(trimmed);
  if (urlCandidate) {
    const parsed = parseSocialProfileUrl(trimmed);
    return {
      platform: parsed.platform,
      inputKind: "url",
      normalizedInput: urlCandidate,
      extractedUsername: parsed.username,
      parsedUrl: parsed.profileUrl,
      requiresPlatformSelection: !parsed.platform && parsed.valid,
      isAmbiguous: false,
      containsPhoneNumber: parsed.containsPhoneNumber,
      error: parsed.valid ? void 0 : parsed.error
    };
  }
  const compactPhone = trimmed.replace(/[\s()-]/g, "");
  if (/^\+?\d{7,15}$/.test(compactPhone)) {
    const digitsOnly = compactPhone.replace(/\D/g, "");
    return {
      platform: selectedPlatform === "whatsapp" ? "whatsapp" : null,
      inputKind: "phone",
      normalizedInput: digitsOnly,
      extractedUsername: `wa-${digitsOnly.slice(-4)}`,
      parsedUrl: selectedPlatform === "whatsapp" ? `https://wa.me/${digitsOnly}` : "",
      requiresPlatformSelection: selectedPlatform !== "whatsapp",
      isAmbiguous: true,
      containsPhoneNumber: true
    };
  }
  const isHandle = trimmed.startsWith("@");
  const effectivePlatform = selectedPlatform || null;
  if (!effectivePlatform) {
    return {
      platform: null,
      inputKind: isHandle ? "handle" : "username",
      normalizedInput: trimmed.replace(/^@+/, ""),
      extractedUsername: trimmed.replace(/^@+/, ""),
      parsedUrl: "",
      requiresPlatformSelection: true,
      isAmbiguous: true
    };
  }
  const generated = generateSocialProfileUrl(effectivePlatform, trimmed);
  return {
    platform: effectivePlatform,
    inputKind: isHandle ? "handle" : "username",
    normalizedInput: normalizeSocialUsername(effectivePlatform, trimmed),
    extractedUsername: generated.username || normalizeSocialUsername(effectivePlatform, trimmed),
    parsedUrl: generated.profileUrl,
    requiresPlatformSelection: false,
    isAmbiguous: false,
    containsPhoneNumber: generated.containsPhoneNumber,
    error: generated.valid ? void 0 : generated.error
  };
}
function validateSocialProfileUrl(platform, rawUrl) {
  const baseCheck = validateOptionalHttpsUrl(rawUrl, 300);
  if (!baseCheck.valid || !baseCheck.url) {
    return {
      valid: false,
      url: "",
      username: "",
      error: baseCheck.error || "\u0915\u0943\u092A\u092F\u093E \u092E\u093E\u0928\u094D\u092F https:// URL \u0926\u0930\u094D\u091C \u0915\u0930\u0947\u0902\u0964"
    };
  }
  const parsed = parseSocialProfileUrl(baseCheck.url);
  if (!parsed.valid) {
    return { valid: false, url: "", username: "", error: parsed.error || "\u0905\u092E\u093E\u0928\u094D\u092F \u0938\u094B\u0936\u0932 \u092A\u094D\u0930\u094B\u092B\u093C\u093E\u0907\u0932 URL\u0964" };
  }
  if (platform !== "website" && parsed.platform !== platform) {
    return {
      valid: false,
      url: "",
      username: "",
      error: `\u092F\u0939 URL ${platform} \u092A\u094D\u0932\u0947\u091F\u092B\u0949\u0930\u094D\u092E \u0938\u0947 \u092E\u0947\u0932 \u0928\u0939\u0940\u0902 \u0916\u093E\u0924\u093E\u0964`
    };
  }
  return {
    valid: true,
    url: parsed.profileUrl,
    username: parsed.username,
    containsPhoneNumber: parsed.containsPhoneNumber
  };
}
function makeUnavailableAdapter(id, apiRequirementNote) {
  return {
    id,
    hasAuthorizedPublicApi: false,
    apiRequirementNote,
    fetchProfile: async (username, profileUrl) => ({
      platform: id,
      username,
      profileUrl,
      discoveryStatus: "unavailable",
      discoveryNote: SOCIAL_UNAVAILABLE_MESSAGE,
      requiresSetupNote: apiRequirementNote
    })
  };
}
async function fetchGitHubPublicProfile(username, profileUrl, options) {
  const cleanUser = normalizeSocialUsername("github", username);
  if (!cleanUser || !/^[a-z0-9](?:[a-z0-9-]{0,37}[a-z0-9])?$/.test(cleanUser)) {
    return {
      platform: "github",
      username: cleanUser,
      profileUrl,
      discoveryStatus: "invalid",
      discoveryNote: "GitHub username \u092A\u094D\u0930\u093E\u0930\u0942\u092A \u0905\u092E\u093E\u0928\u094D\u092F \u0939\u0948\u0964"
    };
  }
  const fetchFn = options?.fetchImpl || (typeof fetch === "function" ? fetch : null);
  if (!fetchFn) {
    return {
      platform: "github",
      username: cleanUser,
      profileUrl,
      discoveryStatus: "unavailable",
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
        platform: "github",
        username: cleanUser,
        profileUrl,
        discoveryStatus: "url-generated",
        discoveryNote: "Profile link \u0924\u0948\u092F\u093E\u0930 \u0939\u0948\u0964"
      };
    }
    options.signal.addEventListener("abort", onExternalAbort, { once: true });
  }
  try {
    const res = await fetchFn(`https://api.github.com/users/${encodeURIComponent(cleanUser)}`, {
      method: "GET",
      headers: { Accept: "application/vnd.github+json" },
      signal: controller.signal
    });
    if (res.status === 404) {
      const result = {
        platform: "github",
        username: cleanUser,
        profileUrl: `https://github.com/${cleanUser}`,
        discoveryStatus: "not-found",
        discoverySource: "github-public-api",
        discoveryNote: "GitHub API \u092A\u0930 \u092F\u0939 username \u0928\u0939\u0940\u0902 \u092E\u093F\u0932\u093E\u0964 \u0915\u0943\u092A\u092F\u093E spelling \u091C\u093E\u0901\u091A\u0947\u0902\u0964"
      };
      discoveryCache.set(cacheKey, { value: result, ts: Date.now() });
      return result;
    }
    if (res.status === 403 || res.status === 429) {
      return {
        platform: "github",
        username: cleanUser,
        profileUrl: `https://github.com/${cleanUser}`,
        discoveryStatus: "rate-limited",
        discoverySource: "github-public-api",
        discoveryNote: "GitHub API \u0938\u0940\u092E\u093E \u0905\u0938\u094D\u0925\u093E\u092F\u0940 \u0930\u0942\u092A \u0938\u0947 \u092A\u0942\u0930\u0940 \u0939\u094B \u0917\u0908 \u0939\u0948\u0964 Profile link \u0924\u0948\u092F\u093E\u0930 \u0939\u0948 \u2014 \u0915\u0943\u092A\u092F\u093E \u0915\u0941\u091B \u0938\u092E\u092F \u092C\u093E\u0926 \u092A\u0941\u0928\u0903 \u091C\u093E\u0901\u091A\u0947\u0902\u0964"
      };
    }
    if (!res.ok) {
      return {
        platform: "github",
        username: cleanUser,
        profileUrl: `https://github.com/${cleanUser}`,
        discoveryStatus: "unavailable",
        discoverySource: "github-public-api",
        discoveryNote: SOCIAL_UNAVAILABLE_MESSAGE
      };
    }
    const data = await res.json();
    const login = String(data.login || cleanUser).trim();
    const rawName = typeof data.name === "string" ? data.name.trim().slice(0, 80) : "";
    const rawAvatar = typeof data.avatar_url === "string" ? data.avatar_url : "";
    const htmlCheck = validateOptionalHttpsUrl(String(data.html_url || `https://github.com/${login}`), 300);
    const verifiedResult = {
      platform: "github",
      username: login.toLowerCase(),
      profileUrl: htmlCheck.valid && htmlCheck.url ? htmlCheck.url : `https://github.com/${login}`,
      discoveryStatus: "verified",
      discoverySource: "github-public-api",
      displayName: rawName || void 0,
      avatarUrl: isAllowedGitHubAvatarUrl(rawAvatar) ? rawAvatar.trim() : void 0,
      followersCount: typeof data.followers === "number" && Number.isFinite(data.followers) ? data.followers : void 0,
      publicReposCount: typeof data.public_repos === "number" && Number.isFinite(data.public_repos) ? data.public_repos : void 0,
      discoveryNote: "GitHub Public API \u092A\u0930 \u092F\u0939 \u0938\u093E\u0930\u094D\u0935\u091C\u0928\u093F\u0915 handle \u092E\u093F\u0932\u093E (\u0905\u0915\u093E\u0909\u0902\u091F \u0938\u094D\u0935\u093E\u092E\u093F\u0924\u094D\u0935 \u0915\u0940 \u092A\u0941\u0937\u094D\u091F\u093F \u0928\u0939\u0940\u0902)\u0964"
    };
    discoveryCache.set(cacheKey, { value: verifiedResult, ts: Date.now() });
    return verifiedResult;
  } catch (err) {
    const isAbort = err instanceof Error && err.name === "AbortError";
    return {
      platform: "github",
      username: cleanUser,
      profileUrl: `https://github.com/${cleanUser}`,
      discoveryStatus: "unavailable",
      discoverySource: "github-public-api",
      discoveryNote: isAbort ? "GitHub API \u0905\u0928\u0941\u0930\u094B\u0927 \u0915\u093E \u0938\u092E\u092F \u0938\u092E\u093E\u092A\u094D\u0924 \u0939\u094B \u0917\u092F\u093E\u0964 Profile link \u0924\u0948\u092F\u093E\u0930 \u0939\u0948\u0964" : SOCIAL_UNAVAILABLE_MESSAGE
    };
  } finally {
    clearTimeout(timer);
    if (options?.signal) {
      options.signal.removeEventListener("abort", onExternalAbort);
    }
  }
}
var PLATFORM_ADAPTERS = {
  github: {
    id: "github",
    hasAuthorizedPublicApi: true,
    apiRequirementNote: "GitHub Official Public REST API v3 (unauthenticated, CORS-enabled).",
    fetchProfile: fetchGitHubPublicProfile
  },
  instagram: makeUnavailableAdapter("instagram", "Meta Graph API (OAuth + App ID/Secret) required."),
  facebook: makeUnavailableAdapter("facebook", "Meta Graph API (OAuth + App ID/Secret) required."),
  youtube: makeUnavailableAdapter("youtube", "YouTube Data API v3 server-side API key required."),
  x: makeUnavailableAdapter("x", "X API v2 Bearer Token / OAuth required."),
  telegram: makeUnavailableAdapter("telegram", "Telegram Bot API Token (server-side) required."),
  whatsapp: makeUnavailableAdapter("whatsapp", "No public WhatsApp profile lookup API exists."),
  linkedin: makeUnavailableAdapter("linkedin", "LinkedIn API OAuth 2.0 + Partner access required."),
  pinterest: makeUnavailableAdapter("pinterest", "Pinterest API v5 OAuth token required."),
  snapchat: makeUnavailableAdapter("snapchat", "No public Snapchat profile lookup API exists."),
  threads: makeUnavailableAdapter("threads", "Meta Threads API OAuth token required."),
  website: makeUnavailableAdapter("website", "Direct cross-origin website metadata fetching is blocked by CORS.")
};
function clearSocialDiscoveryCache() {
  discoveryCache.clear();
}
async function fetchPublicSocialProfile(platform, usernameOrUrl, options) {
  const generated = generateSocialProfileUrl(platform, usernameOrUrl);
  if (!generated.valid) {
    return {
      platform,
      username: normalizeSocialUsername(platform, usernameOrUrl),
      profileUrl: "",
      discoveryStatus: "invalid",
      discoveryNote: generated.error || "\u0915\u0943\u092A\u092F\u093E \u092E\u093E\u0928\u094D\u092F username \u092F\u093E \u092A\u094D\u0930\u094B\u092B\u093C\u093E\u0907\u0932 URL \u0926\u0930\u094D\u091C \u0915\u0930\u0947\u0902\u0964"
    };
  }
  const adapter = PLATFORM_ADAPTERS[platform];
  return adapter.fetchProfile(generated.username, generated.profileUrl, options);
}
function buildSocialAccountId(platform, seed) {
  const safeSeed = String(seed || "").toLowerCase().replace(/[^a-z0-9]/g, "").slice(0, 12);
  const rand = Math.random().toString(36).slice(2, 8);
  return `sa_${platform}_${safeSeed || "acc"}_${Date.now().toString(36)}_${rand}`;
}
function getSocialAccountDedupeKey(platform, profileUrl, username) {
  const cleanUrl = String(profileUrl || "").trim().toLowerCase().replace(/\/+$/, "");
  const cleanUser = normalizeSocialUsername(platform, username);
  return `${platform}::${cleanUrl || cleanUser}`;
}
function isAllowedGitHubAvatarUrl(raw) {
  const trimmed = String(raw || "").trim();
  if (!trimmed || trimmed.length > 400) return false;
  const baseCheck = validateOptionalHttpsUrl(trimmed, 400);
  if (!baseCheck.valid || !baseCheck.url) return false;
  try {
    const parsed = new URL(baseCheck.url);
    return parsed.protocol === "https:" && parsed.hostname === "avatars.githubusercontent.com" && !parsed.port && !parsed.username && !parsed.password;
  } catch {
    return false;
  }
}
function sanitizeSocialAccountEntry(raw) {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return null;
  if (typeof raw.platform !== "string" || !(raw.platform in PLATFORM_ADAPTERS)) return null;
  const platform = raw.platform;
  const check = validateSocialProfileUrl(platform, String(raw.profileUrl || ""));
  if (!check.valid || !check.url) return null;
  if (platform === "whatsapp" && check.containsPhoneNumber && raw.whatsappPhoneConsent !== true) {
    return null;
  }
  const safeAvatarUrl = typeof raw.avatarUrl === "string" && isAllowedGitHubAvatarUrl(raw.avatarUrl) ? raw.avatarUrl.trim() : "";
  const safeStatus = raw.discoveryStatus === "verified" && platform === "github" ? "verified" : raw.discoveryStatus === "not-found" || raw.discoveryStatus === "rate-limited" || raw.discoveryStatus === "unavailable" || raw.discoveryStatus === "url-generated" || raw.discoveryStatus === "format-valid" ? raw.discoveryStatus : "url-generated";
  return {
    id: typeof raw.id === "string" && /^sa_[a-z0-9_-]{3,80}$/i.test(raw.id) ? raw.id : buildSocialAccountId(platform, check.username),
    platform,
    username: typeof raw.username === "string" && raw.username.trim() ? normalizeSocialUsername(platform, raw.username) : check.username,
    profileUrl: check.url,
    displayName: typeof raw.displayName === "string" && raw.displayName.trim() && platform === "github" && safeStatus === "verified" ? raw.displayName.trim().slice(0, 80) : void 0,
    avatarUrl: safeAvatarUrl && platform === "github" && safeStatus === "verified" ? safeAvatarUrl : void 0,
    discoveryStatus: safeStatus,
    discoverySource: typeof raw.discoverySource === "string" && raw.discoverySource.trim() && safeStatus === "verified" ? raw.discoverySource.trim().slice(0, 40) : void 0,
    discoveryNote: typeof raw.discoveryNote === "string" && raw.discoveryNote.trim() ? raw.discoveryNote.trim().slice(0, 220) : void 0,
    followersCount: typeof raw.followersCount === "number" && Number.isFinite(raw.followersCount) && platform === "github" && safeStatus === "verified" ? Math.max(0, Math.round(raw.followersCount)) : void 0,
    publicReposCount: typeof raw.publicReposCount === "number" && Number.isFinite(raw.publicReposCount) && platform === "github" && safeStatus === "verified" ? Math.max(0, Math.round(raw.publicReposCount)) : void 0,
    whatsappPhoneConsent: platform === "whatsapp" && check.containsPhoneNumber ? true : void 0,
    isLegacySynced: ["instagram", "facebook", "youtube", "website"].includes(platform),
    updatedAt: typeof raw.updatedAt === "number" && Number.isFinite(raw.updatedAt) ? raw.updatedAt : Date.now()
  };
}
function sanitizeSocialAccountsList(rawList) {
  if (!Array.isArray(rawList)) return [];
  const byKey = /* @__PURE__ */ new Map();
  for (const item of rawList.slice(0, MAX_SOCIAL_ACCOUNTS)) {
    const clean = sanitizeSocialAccountEntry(item);
    if (!clean) continue;
    const key = getSocialAccountDedupeKey(clean.platform, clean.profileUrl, clean.username);
    if (!byKey.has(key)) {
      byKey.set(key, clean);
    }
  }
  return Array.from(byKey.values());
}
function buildAccountsFromLegacySocialLinks(links, updatedAt = 0) {
  if (!links) return [];
  const legacyKeys = ["instagram", "facebook", "youtube", "website"];
  const entries = [];
  for (const key of legacyKeys) {
    const rawUrl = String(links[key] || "").trim();
    if (!rawUrl) continue;
    const parsed = validateSocialProfileUrl(key, rawUrl);
    if (!parsed.valid || !parsed.url) continue;
    entries.push({
      id: `sa_legacy_${key}`,
      platform: key,
      username: parsed.username,
      profileUrl: parsed.url,
      discoveryStatus: "unavailable",
      discoveryNote: SOCIAL_UNAVAILABLE_MESSAGE,
      isLegacySynced: true,
      updatedAt: updatedAt || Date.now()
    });
  }
  return entries;
}
function buildLegacySocialLinksFromAccounts(accounts) {
  const result = {
    instagram: "",
    facebook: "",
    youtube: "",
    website: ""
  };
  for (const acc of accounts) {
    if ((acc.platform === "instagram" || acc.platform === "facebook" || acc.platform === "youtube" || acc.platform === "website") && !result[acc.platform]) {
      const check = validateOptionalHttpsUrl(acc.profileUrl, 300);
      if (check.valid && check.url) {
        result[acc.platform] = check.url;
      }
    }
  }
  return result;
}
function getLocalOnlySocialAccountIds(accounts) {
  const localOnly = /* @__PURE__ */ new Set();
  const seenLegacy = /* @__PURE__ */ new Set();
  for (const acc of accounts) {
    if (acc.platform === "instagram" || acc.platform === "facebook" || acc.platform === "youtube" || acc.platform === "website") {
      if (!seenLegacy.has(acc.platform)) {
        seenLegacy.add(acc.platform);
        continue;
      }
    }
    localOnly.add(acc.id);
  }
  return localOnly;
}
function isExtendedAccountOutsideLegacy(accounts) {
  return getLocalOnlySocialAccountIds(accounts).size > 0;
}
function loadSocialAccounts(uid, legacySocialLinks, firestoreSocialAccounts, options) {
  const legacyEntries = buildAccountsFromLegacySocialLinks(legacySocialLinks);
  const byKey = /* @__PURE__ */ new Map();
  const pushUnique = (entry) => {
    if (!entry) return;
    const key = getSocialAccountDedupeKey(entry.platform, entry.profileUrl, entry.username);
    if (!byKey.has(key)) {
      byKey.set(key, entry);
    }
  };
  if (Array.isArray(firestoreSocialAccounts) && firestoreSocialAccounts.length > 0) {
    firestoreSocialAccounts.forEach((item) => pushUnique(sanitizeSocialAccountEntry(item)));
  }
  if (uid && options?.isCurrentOwner !== false) {
    const storage = getSafeStorage(options?.storage);
    if (storage) {
      try {
        const raw = storage.getItem(`${SOCIAL_ACCOUNTS_STORAGE_PREFIX}${uid}`);
        if (raw) {
          const parsed = JSON.parse(raw);
          if (Array.isArray(parsed)) {
            parsed.forEach((item) => pushUnique(sanitizeSocialAccountEntry(item)));
          }
        }
      } catch {
      }
    }
  }
  legacyEntries.forEach((entry) => pushUnique(entry));
  return Array.from(byKey.values()).slice(0, MAX_SOCIAL_ACCOUNTS);
}
function saveSocialAccounts(uid, accounts, options) {
  const byKey = /* @__PURE__ */ new Map();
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
      }
    }
  }
  return {
    sanitizedAccounts,
    legacySocialLinks,
    extendedSyncPendingRules,
    firestoreSyncedFields: ["instagram", "facebook", "youtube", "website"]
  };
}
function deleteSocialAccount(uid, accountId, currentAccounts, options) {
  const remaining = currentAccounts.filter((acc) => acc.id !== accountId);
  const res = saveSocialAccounts(uid, remaining, options);
  return {
    accounts: res.sanitizedAccounts,
    legacySocialLinks: res.legacySocialLinks,
    extendedSyncPendingRules: res.extendedSyncPendingRules
  };
}
export {
  MAX_SOCIAL_ACCOUNTS,
  PLATFORM_ADAPTERS,
  SOCIAL_ACCOUNTS_STORAGE_PREFIX,
  SOCIAL_UNAVAILABLE_MESSAGE,
  buildAccountsFromLegacySocialLinks,
  buildLegacySocialLinksFromAccounts,
  buildSocialAccountId,
  clearSocialDiscoveryCache,
  deleteSocialAccount,
  detectSocialPlatform,
  fetchPublicSocialProfile,
  generateSocialProfileUrl,
  getLocalOnlySocialAccountIds,
  getSocialAccountDedupeKey,
  isAllowedGitHubAvatarUrl,
  isExtendedAccountOutsideLegacy,
  isUnsafeUrlScheme,
  isWhatsAppPhoneUrl,
  loadSocialAccounts,
  maskWhatsAppDisplayLabel,
  normalizeSocialUsername,
  parseSocialProfileUrl,
  sanitizeSocialAccountEntry,
  sanitizeSocialAccountsList,
  saveSocialAccounts,
  validateSocialProfileUrl
};
