// src/services/socialAccountsFirestore.ts
import {
  collection,
  deleteField,
  doc,
  getDoc,
  getDocs,
  limit,
  query,
  runTransaction,
  serverTimestamp,
  updateDoc
} from "firebase/firestore";

// src/utils/communityErrorHelpers.ts
var CommunityActionError = class extends Error {
  kind;
  waitSeconds;
  constructor(kind, message, waitSeconds) {
    super(message);
    this.name = "CommunityActionError";
    this.kind = kind;
    this.waitSeconds = waitSeconds;
  }
};
function extractErrorCode(err) {
  if (err && typeof err === "object" && "code" in err) {
    return String(err.code || "").trim().toLowerCase();
  }
  return "";
}
function isAuthOrPermissionError(err) {
  if (err instanceof CommunityActionError) {
    return err.kind === "permission-denied" || err.kind === "auth-expired";
  }
  const code = extractErrorCode(err);
  const msg = err instanceof Error ? err.message.toLowerCase() : "";
  return code.includes("permission-denied") || code.includes("unauthenticated") || code.includes("user-token-expired") || code.includes("requires-recent-login") || msg.includes("insufficient permissions") || msg.includes("permission-denied") || msg.includes("permission denied") || msg.includes("unauthenticated");
}
function isNetworkError(err) {
  if (err instanceof CommunityActionError) {
    return err.kind === "network-failure";
  }
  const code = extractErrorCode(err);
  const msg = err instanceof Error ? err.message.toLowerCase() : "";
  return code.includes("unavailable") || code.includes("network-request-failed") || code.includes("deadline-exceeded") || msg.includes("failed to fetch") || msg.includes("network error") || msg.includes("client is offline");
}
function formatCommunityActionError(err, context = "general") {
  if (err instanceof CommunityActionError) {
    return err;
  }
  const code = extractErrorCode(err);
  const rawMsg = err instanceof Error ? err.message : String(err || "");
  const lower = rawMsg.toLowerCase();
  const hasRawFirebaseLeak = lower.includes("missing or insufficient permissions") || lower.includes("permission-denied") || lower.includes("firebaseerror") || lower.includes("client is offline");
  if (code.includes("unauthenticated") || code.includes("user-token-expired") || code.includes("id-token-expired") || code.includes("requires-recent-login") || lower.includes("unauthenticated") || lower.includes("token-expired")) {
    return new CommunityActionError(
      "auth-expired",
      "\u0906\u092A\u0915\u093E \u0932\u0949\u0917\u093F\u0928 \u0938\u0947\u0936\u0928 \u0938\u092E\u093E\u092A\u094D\u0924 \u0939\u094B \u0917\u092F\u093E \u0939\u0948\u0964 \u0915\u0943\u092A\u092F\u093E \u0926\u094B\u092C\u093E\u0930\u093E Google Sign-In \u0915\u0930\u0947\u0902\u0964"
    );
  }
  if (isNetworkError(err)) {
    return new CommunityActionError(
      "network-failure",
      "\u0928\u0947\u091F\u0935\u0930\u094D\u0915 \u0938\u092E\u0938\u094D\u092F\u093E \u0915\u0947 \u0915\u093E\u0930\u0923 \u0938\u0930\u094D\u0935\u0930 \u0938\u0947 \u0938\u0902\u092A\u0930\u094D\u0915 \u0928\u0939\u0940\u0902 \u0939\u094B \u0938\u0915\u093E\u0964 \u0915\u0943\u092A\u092F\u093E \u0907\u0902\u091F\u0930\u0928\u0947\u091F \u091C\u093E\u0901\u091A\u0915\u0930 \u092A\u0941\u0928\u0903 \u092A\u094D\u0930\u092F\u093E\u0938 \u0915\u0930\u0947\u0902\u0964"
    );
  }
  if (code.includes("invalid-argument") || code.includes("failed-precondition")) {
    return new CommunityActionError(
      "invalid-content",
      "\u0905\u092E\u093E\u0928\u094D\u092F \u0921\u0947\u091F\u093E \u092F\u093E \u0905\u0927\u0942\u0930\u0940 \u0936\u0930\u094D\u0924 \u0915\u0947 \u0915\u093E\u0930\u0923 \u092F\u0939 \u0915\u093E\u0930\u094D\u092F \u092A\u0942\u0930\u093E \u0928\u0939\u0940\u0902 \u0939\u094B \u0938\u0915\u093E\u0964 \u0915\u0943\u092A\u092F\u093E \u0938\u092D\u0940 \u0935\u093F\u0935\u0930\u0923 \u091C\u093E\u0901\u091A\u0947\u0902\u0964"
    );
  }
  if (isAuthOrPermissionError(err) || hasRawFirebaseLeak) {
    switch (context) {
      case "create-post":
        return new CommunityActionError(
          "permission-denied",
          "\u092A\u094B\u0938\u094D\u091F \u092A\u094D\u0930\u0915\u093E\u0936\u093F\u0924 \u0928\u0939\u0940\u0902 \u0939\u094B \u0938\u0915\u0940\u0964 \u0915\u0943\u092A\u092F\u093E \u091C\u093E\u0901\u091A\u0947\u0902 \u0915\u093F \u0906\u092A\u0915\u0940 \u092A\u094D\u0930\u094B\u092B\u093C\u093E\u0907\u0932 \u092A\u0942\u0930\u0940 \u0939\u0948, \u0936\u0940\u0930\u094D\u0937\u0915/\u0935\u093F\u0935\u0930\u0923 \u0935 \u0932\u093F\u0902\u0915 \u092E\u093E\u0928\u094D\u092F \u0939\u0948\u0902 \u0914\u0930 \u092A\u093F\u091B\u0932\u0940 \u092A\u094B\u0938\u094D\u091F \u0915\u094B \u0915\u092E \u0938\u0947 \u0915\u092E 30 \u0938\u0947\u0915\u0902\u0921 \u0939\u094B \u091A\u0941\u0915\u0947 \u0939\u0948\u0902\u0964"
        );
      case "edit-post":
        return new CommunityActionError(
          "permission-denied",
          "\u092A\u094B\u0938\u094D\u091F \u0938\u0902\u092A\u093E\u0926\u093F\u0924 \u0928\u0939\u0940\u0902 \u0939\u094B \u0938\u0915\u0940\u0964 \u0906\u092A \u0915\u0947\u0935\u0932 \u0905\u092A\u0928\u0940 \u092A\u094B\u0938\u094D\u091F \u0915\u094B \u092E\u093E\u0928\u094D\u092F \u0935\u093F\u0935\u0930\u0923 \u0914\u0930 \u0938\u0941\u0930\u0915\u094D\u0937\u093F\u0924 https:// \u0932\u093F\u0902\u0915 \u0915\u0947 \u0938\u093E\u0925 \u0905\u092A\u0921\u0947\u091F \u0915\u0930 \u0938\u0915\u0924\u0947 \u0939\u0948\u0902\u0964"
        );
      case "comment":
        return new CommunityActionError(
          "permission-denied",
          "\u0915\u092E\u0947\u0902\u091F \u092D\u0947\u091C\u093E \u0928\u0939\u0940\u0902 \u091C\u093E \u0938\u0915\u093E\u0964 \u0915\u0943\u092A\u092F\u093E \u0938\u0941\u0928\u093F\u0936\u094D\u091A\u093F\u0924 \u0915\u0930\u0947\u0902 \u0915\u093F \u0906\u092A \u0932\u0949\u0917\u093F\u0928 \u0939\u0948\u0902, \u092A\u094D\u0930\u094B\u092B\u093C\u093E\u0907\u0932 \u092A\u0942\u0930\u0940 \u0939\u0948 \u0914\u0930 \u092F\u0939 \u091A\u0930\u094D\u091A\u093E \u091F\u093F\u092A\u094D\u092A\u0923\u093F\u092F\u094B\u0902 \u0915\u0947 \u0932\u093F\u090F \u0916\u0941\u0932\u0940 \u0939\u0948\u0964"
        );
      case "like":
        return new CommunityActionError(
          "permission-denied",
          "Like \u0905\u092A\u0921\u0947\u091F \u0915\u0930\u0928\u0947 \u0915\u0947 \u0932\u093F\u090F \u0938\u0915\u094D\u0930\u093F\u092F Google Sign-In \u0938\u0947\u0936\u0928 \u0906\u0935\u0936\u094D\u092F\u0915 \u0939\u0948\u0964"
        );
      case "follow":
        return new CommunityActionError(
          "permission-denied",
          "Follow \u0905\u092A\u0921\u0947\u091F \u0915\u0930\u0928\u0947 \u0915\u0947 \u0932\u093F\u090F Google Sign-In \u0914\u0930 \u092A\u0942\u0930\u094D\u0923 \u092A\u094D\u0930\u094B\u092B\u093C\u093E\u0907\u0932 \u0906\u0935\u0936\u094D\u092F\u0915 \u0939\u0948\u0964"
        );
      case "report":
        return new CommunityActionError(
          "permission-denied",
          "\u0906\u092A \u092A\u0939\u0932\u0947 \u0939\u0940 \u0907\u0938 \u0938\u093E\u092E\u0917\u094D\u0930\u0940 \u0915\u0940 \u0930\u093F\u092A\u094B\u0930\u094D\u091F \u0915\u0930 \u091A\u0941\u0915\u0947 \u0939\u0948\u0902 \u092F\u093E \u092F\u0939 \u0938\u093E\u092E\u0917\u094D\u0930\u0940 \u0905\u092D\u0940 \u0909\u092A\u0932\u092C\u094D\u0927 \u0928\u0939\u0940\u0902 \u0939\u0948\u0964"
        );
      case "load-post":
        return new CommunityActionError(
          "permission-denied",
          "\u092F\u0939 \u091A\u0930\u094D\u091A\u093E \u0905\u092D\u0940 \u0938\u093E\u0930\u094D\u0935\u091C\u0928\u093F\u0915 \u0930\u0942\u092A \u0938\u0947 \u0909\u092A\u0932\u092C\u094D\u0927 \u0928\u0939\u0940\u0902 \u0939\u0948 \u092F\u093E \u0907\u0938\u0947 \u0926\u0947\u0916\u0928\u0947 \u0915\u0947 \u0932\u093F\u090F \u0932\u0949\u0917\u093F\u0928 \u0906\u0935\u0936\u094D\u092F\u0915 \u0939\u0948\u0964"
        );
      case "admin":
        return new CommunityActionError(
          "permission-denied",
          "\u0907\u0938 \u092E\u0949\u0921\u0930\u0947\u0936\u0928 \u0915\u093E\u0930\u094D\u092F \u0915\u0947 \u0932\u093F\u090F \u0938\u0924\u094D\u092F\u093E\u092A\u093F\u0924 \u090F\u0921\u092E\u093F\u0928 \u0905\u0928\u0941\u092E\u0924\u093F \u0906\u0935\u0936\u094D\u092F\u0915 \u0939\u0948\u0964"
        );
      default:
        return new CommunityActionError(
          "permission-denied",
          "\u0907\u0938 \u0915\u093E\u0930\u094D\u092F \u0915\u094B \u092A\u0942\u0930\u093E \u0915\u0930\u0928\u0947 \u0915\u0940 \u0905\u0928\u0941\u092E\u0924\u093F \u0928\u0939\u0940\u0902 \u0939\u0948\u0964 \u0915\u0943\u092A\u092F\u093E \u0905\u092A\u0928\u0947 \u0905\u0915\u093E\u0909\u0902\u091F \u0938\u0947\u0936\u0928 \u0914\u0930 \u092A\u094D\u0930\u094B\u092B\u093C\u093E\u0907\u0932 \u0915\u0940 \u091C\u093E\u0901\u091A \u0915\u0930\u0947\u0902\u0964"
        );
    }
  }
  if (err instanceof Error && rawMsg.trim() && /[\u0900-\u097F]/.test(rawMsg)) {
    return new CommunityActionError("unknown", rawMsg.trim());
  }
  return new CommunityActionError(
    "unknown",
    "\u092A\u094D\u0930\u0915\u094D\u0930\u093F\u092F\u093E \u092A\u0942\u0930\u0940 \u0915\u0930\u0928\u0947 \u092E\u0947\u0902 \u0905\u0938\u094D\u0925\u093E\u092F\u0940 \u0938\u092E\u0938\u094D\u092F\u093E \u0906\u0908\u0964 \u0915\u0943\u092A\u092F\u093E \u0915\u0941\u091B \u0915\u094D\u0937\u0923 \u092C\u093E\u0926 \u092A\u0941\u0928\u0903 \u092A\u094D\u0930\u092F\u093E\u0938 \u0915\u0930\u0947\u0902\u0964"
  );
}

// src/services/firebaseClient.ts
import { initializeApp, getApps, getApp } from "firebase/app";
import {
  browserLocalPersistence,
  browserSessionPersistence,
  connectAuthEmulator,
  getAuth,
  getRedirectResult,
  indexedDBLocalPersistence,
  setPersistence
} from "firebase/auth";
import { getFirestore, connectFirestoreEmulator } from "firebase/firestore";
var REQUIRED_ENV_KEYS = [
  "VITE_FIREBASE_API_KEY",
  "VITE_FIREBASE_AUTH_DOMAIN",
  "VITE_FIREBASE_PROJECT_ID",
  "VITE_FIREBASE_APP_ID"
];
function readEnvString(readBuildValue, runtimeKey) {
  try {
    const buildVal = readBuildValue();
    if (typeof buildVal === "string" && buildVal.trim()) {
      return buildVal.trim();
    }
  } catch {
  }
  try {
    if (typeof process !== "undefined" && process && typeof process.env === "object") {
      const procVal = process.env[runtimeKey];
      if (typeof procVal === "string" && procVal.trim()) {
        return procVal.trim();
      }
    }
  } catch {
  }
  return "";
}
function readViteEnv(key) {
  switch (key) {
    case "VITE_FIREBASE_API_KEY":
      return readEnvString(() => import.meta.env.VITE_FIREBASE_API_KEY, key);
    case "VITE_FIREBASE_AUTH_DOMAIN":
      return readEnvString(() => import.meta.env.VITE_FIREBASE_AUTH_DOMAIN, key);
    case "VITE_FIREBASE_PROJECT_ID":
      return readEnvString(() => import.meta.env.VITE_FIREBASE_PROJECT_ID, key);
    case "VITE_FIREBASE_APP_ID":
      return readEnvString(() => import.meta.env.VITE_FIREBASE_APP_ID, key);
    case "VITE_FIREBASE_STORAGE_BUCKET":
      return readEnvString(() => import.meta.env.VITE_FIREBASE_STORAGE_BUCKET, key);
    case "VITE_FIREBASE_MESSAGING_SENDER_ID":
      return readEnvString(() => import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID, key);
    case "VITE_FIREBASE_USE_EMULATOR":
      return readEnvString(() => import.meta.env.VITE_FIREBASE_USE_EMULATOR, key);
  }
}
function isFirebaseEmulatorMode() {
  return readViteEnv("VITE_FIREBASE_USE_EMULATOR").toLowerCase() === "true";
}
function getMissingFirebaseEnvKeys() {
  if (isFirebaseEmulatorMode()) return [];
  return REQUIRED_ENV_KEYS.filter((key) => !readViteEnv(key));
}
function isFirebaseConfigured() {
  return getMissingFirebaseEnvKeys().length === 0;
}
function getFirebaseConfig() {
  if (typeof window === "undefined") return null;
  if (isFirebaseEmulatorMode()) {
    const projectId = readViteEnv("VITE_FIREBASE_PROJECT_ID") || "demo-sainiwalaa-emulator";
    return {
      apiKey: readViteEnv("VITE_FIREBASE_API_KEY") || "emulator-local-key",
      authDomain: readViteEnv("VITE_FIREBASE_AUTH_DOMAIN") || `${projectId}.firebaseapp.com`,
      projectId,
      messagingSenderId: readViteEnv("VITE_FIREBASE_MESSAGING_SENDER_ID") || "000000000000",
      appId: readViteEnv("VITE_FIREBASE_APP_ID") || "1:000000000000:web:localemulator"
    };
  }
  if (!isFirebaseConfigured()) {
    return null;
  }
  return {
    apiKey: readViteEnv("VITE_FIREBASE_API_KEY"),
    authDomain: readViteEnv("VITE_FIREBASE_AUTH_DOMAIN"),
    projectId: readViteEnv("VITE_FIREBASE_PROJECT_ID"),
    storageBucket: readViteEnv("VITE_FIREBASE_STORAGE_BUCKET") || void 0,
    messagingSenderId: readViteEnv("VITE_FIREBASE_MESSAGING_SENDER_ID") || void 0,
    appId: readViteEnv("VITE_FIREBASE_APP_ID")
  };
}
var cachedApp = null;
var cachedDb = null;
var emulatorConnected = false;
function getFirebaseAppInstance() {
  if (typeof window === "undefined") return null;
  if (cachedApp) return cachedApp;
  const config = getFirebaseConfig();
  if (!config) return null;
  cachedApp = getApps().length > 0 ? getApp() : initializeApp(config);
  return cachedApp;
}
function getFirestoreDbInstance() {
  const app = getFirebaseAppInstance();
  if (!app) return null;
  if (!cachedDb) {
    cachedDb = getFirestore(app);
    if (isFirebaseEmulatorMode() && !emulatorConnected) {
      connectFirestoreEmulator(cachedDb, "127.0.0.1", 8085);
      emulatorConnected = true;
    }
  }
  return cachedDb;
}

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

// src/services/socialAccountsFirestore.ts
var SOCIAL_ACCOUNTS_QUERY_LIMIT = 30;
var SOCIAL_ACCOUNTS_SUBCOLLECTION = "socialAccounts";
var SOCIAL_QUOTA_COLLECTION = "meta";
var SOCIAL_QUOTA_DOC_ID = "socialQuota";
function isValidQuotaCount(val) {
  return typeof val === "number" && Number.isInteger(val) && val >= 0 && val <= MAX_SOCIAL_ACCOUNTS;
}
function getSafeBrowserStorage(storage) {
  if (storage !== void 0) return storage;
  if (typeof window === "undefined") return null;
  try {
    return window.localStorage;
  } catch {
    return null;
  }
}
function toSocialAccountMillis(val) {
  if (typeof val === "number" && Number.isFinite(val)) return val;
  if (val && typeof val === "object" && "toMillis" in val && typeof val.toMillis === "function") {
    return val.toMillis();
  }
  if (val && typeof val === "object" && "seconds" in val && typeof val.seconds === "number") {
    const sec = val.seconds;
    const nano = "nanoseconds" in val && typeof val.nanoseconds === "number" ? val.nanoseconds : 0;
    return Math.round(sec * 1e3 + nano / 1e6);
  }
  return 0;
}
function getEffectiveDb(injected) {
  if (injected !== void 0) return injected;
  return getFirestoreDbInstance();
}
function clampQueryLimit(requested) {
  if (typeof requested !== "number" || !Number.isFinite(requested)) {
    return SOCIAL_ACCOUNTS_QUERY_LIMIT;
  }
  return Math.max(1, Math.min(SOCIAL_ACCOUNTS_QUERY_LIMIT, Math.floor(requested)));
}
var VALID_PERSISTED_STATUSES = /* @__PURE__ */ new Set([
  "format-valid",
  "url-generated",
  "verified",
  "not-found",
  "rate-limited",
  "unavailable"
]);
var VALID_ACCOUNT_ID_RE = /^sa_[a-zA-Z0-9_-]{3,80}$/;
function buildSocialAccountCreatePayload(raw, serverTsFactory = serverTimestamp) {
  const clean = sanitizeSocialAccountEntry(raw);
  if (!clean) {
    return {
      valid: false,
      error: "\u0938\u094B\u0936\u0932 \u0905\u0915\u093E\u0909\u0902\u091F \u0915\u093E \u0935\u093F\u0935\u0930\u0923 \u0905\u092E\u093E\u0928\u094D\u092F \u0939\u0948 \u092F\u093E WhatsApp \u0928\u0902\u092C\u0930 \u0915\u0947 \u0932\u093F\u090F \u0938\u0939\u092E\u0924\u093F \u0906\u0935\u0936\u094D\u092F\u0915 \u0939\u0948\u0964"
    };
  }
  const urlCheck = validateSocialProfileUrl(clean.platform, clean.profileUrl);
  if (!urlCheck.valid || !urlCheck.url) {
    return {
      valid: false,
      error: urlCheck.error || "\u0915\u0943\u092A\u092F\u093E \u092E\u093E\u0928\u094D\u092F https:// \u0938\u094B\u0936\u0932 \u092A\u094D\u0930\u094B\u092B\u093C\u093E\u0907\u0932 \u0932\u093F\u0902\u0915 \u0926\u0930\u094D\u091C \u0915\u0930\u0947\u0902\u0964"
    };
  }
  if (clean.platform === "whatsapp" && isWhatsAppPhoneUrl(urlCheck.url) && clean.whatsappPhoneConsent !== true) {
    return {
      valid: false,
      error: "WhatsApp \u0928\u0902\u092C\u0930 \u0938\u093E\u0930\u094D\u0935\u091C\u0928\u093F\u0915 \u0915\u0930\u0928\u0947 \u0938\u0947 \u092A\u0939\u0932\u0947 \u0938\u094D\u092A\u0937\u094D\u091F \u0938\u0939\u092E\u0924\u093F \u0906\u0935\u0936\u094D\u092F\u0915 \u0939\u0948\u0964"
    };
  }
  if (!VALID_ACCOUNT_ID_RE.test(clean.id)) {
    return {
      valid: false,
      error: "\u0938\u094B\u0936\u0932 \u0905\u0915\u093E\u0909\u0902\u091F ID \u092A\u094D\u0930\u093E\u0930\u0942\u092A \u0905\u092E\u093E\u0928\u094D\u092F \u0939\u0948\u0964"
    };
  }
  const cleanUsername = clean.username.trim().slice(0, 100);
  if (!cleanUsername) {
    return {
      valid: false,
      error: "\u0915\u0943\u092A\u092F\u093E \u092E\u093E\u0928\u094D\u092F username \u0926\u0930\u094D\u091C \u0915\u0930\u0947\u0902\u0964"
    };
  }
  const safeStatus = VALID_PERSISTED_STATUSES.has(clean.discoveryStatus) ? clean.discoveryStatus : "url-generated";
  const finalStatus = safeStatus === "verified" && clean.platform !== "github" ? "url-generated" : safeStatus;
  const isVerifiedGitHub = clean.platform === "github" && finalStatus === "verified";
  const payload = {
    id: clean.id,
    platform: clean.platform,
    username: cleanUsername,
    profileUrl: urlCheck.url,
    discoveryStatus: finalStatus,
    isLegacySynced: ["instagram", "facebook", "youtube", "website"].includes(clean.platform),
    createdAt: serverTsFactory(),
    updatedAt: serverTsFactory()
  };
  if (clean.discoveryNote) {
    payload.discoveryNote = clean.discoveryNote.trim().slice(0, 220);
  }
  if (isVerifiedGitHub && clean.displayName) {
    payload.displayName = clean.displayName.trim().slice(0, 80);
  }
  if (isVerifiedGitHub && clean.avatarUrl && isAllowedGitHubAvatarUrl(clean.avatarUrl)) {
    payload.avatarUrl = clean.avatarUrl.trim();
  }
  if (isVerifiedGitHub && clean.discoverySource) {
    payload.discoverySource = clean.discoverySource.trim().slice(0, 40);
  }
  if (isVerifiedGitHub && typeof clean.followersCount === "number" && Number.isFinite(clean.followersCount)) {
    payload.followersCount = Math.min(1e8, Math.max(0, Math.round(clean.followersCount)));
  }
  if (isVerifiedGitHub && typeof clean.publicReposCount === "number" && Number.isFinite(clean.publicReposCount)) {
    payload.publicReposCount = Math.min(1e6, Math.max(0, Math.round(clean.publicReposCount)));
  }
  if (clean.platform === "whatsapp" && typeof clean.whatsappPhoneConsent === "boolean") {
    payload.whatsappPhoneConsent = clean.whatsappPhoneConsent;
  }
  return {
    valid: true,
    accountId: clean.id,
    sanitized: {
      ...clean,
      username: cleanUsername,
      profileUrl: urlCheck.url,
      discoveryStatus: finalStatus
    },
    payload
  };
}
function buildSocialAccountUpdatePayload(existingId, existingPlatform, raw, serverTsFactory = serverTimestamp, deleteFieldFactory = deleteField) {
  if (!VALID_ACCOUNT_ID_RE.test(existingId)) {
    return { valid: false, error: "\u0938\u094B\u0936\u0932 \u0905\u0915\u093E\u0909\u0902\u091F ID \u0905\u092E\u093E\u0928\u094D\u092F \u0939\u0948\u0964" };
  }
  if (raw.platform && raw.platform !== existingPlatform) {
    return { valid: false, error: "\u092E\u094C\u091C\u0942\u0926\u093E \u0938\u094B\u0936\u0932 \u0905\u0915\u093E\u0909\u0902\u091F \u0915\u093E \u092A\u094D\u0932\u0947\u091F\u092B\u0949\u0930\u094D\u092E \u092C\u0926\u0932\u093E \u0928\u0939\u0940\u0902 \u091C\u093E \u0938\u0915\u0924\u093E\u0964" };
  }
  const built = buildSocialAccountCreatePayload(
    { ...raw, id: existingId, platform: existingPlatform },
    serverTsFactory
  );
  if (!built.valid) {
    return built;
  }
  const { createdAt: _omitCreated, id: _omitId, platform: _omitPlatform, ...mutableFields } = built.payload;
  const updatePayload = {
    ...mutableFields,
    updatedAt: serverTsFactory()
  };
  for (const optionalKey of [
    "displayName",
    "avatarUrl",
    "discoverySource",
    "discoveryNote",
    "followersCount",
    "publicReposCount",
    "whatsappPhoneConsent"
  ]) {
    if (!(optionalKey in mutableFields)) {
      updatePayload[optionalKey] = deleteFieldFactory();
    }
  }
  return {
    valid: true,
    sanitized: built.sanitized,
    payload: updatePayload
  };
}
function mapSocialAccountDoc(docId, rawData) {
  if (!rawData || typeof rawData !== "object") return null;
  const createdMs = toSocialAccountMillis(rawData.createdAt);
  const updatedMs = toSocialAccountMillis(rawData.updatedAt) || createdMs;
  const clean = sanitizeSocialAccountEntry({
    id: typeof rawData.id === "string" && rawData.id ? rawData.id : docId,
    platform: rawData.platform,
    username: typeof rawData.username === "string" ? rawData.username : "",
    profileUrl: typeof rawData.profileUrl === "string" ? rawData.profileUrl : "",
    displayName: typeof rawData.displayName === "string" ? rawData.displayName : void 0,
    avatarUrl: typeof rawData.avatarUrl === "string" ? rawData.avatarUrl : void 0,
    discoveryStatus: rawData.discoveryStatus,
    discoverySource: typeof rawData.discoverySource === "string" ? rawData.discoverySource : void 0,
    discoveryNote: typeof rawData.discoveryNote === "string" ? rawData.discoveryNote : void 0,
    followersCount: typeof rawData.followersCount === "number" ? rawData.followersCount : void 0,
    publicReposCount: typeof rawData.publicReposCount === "number" ? rawData.publicReposCount : void 0,
    whatsappPhoneConsent: typeof rawData.whatsappPhoneConsent === "boolean" ? rawData.whatsappPhoneConsent : void 0,
    isLegacySynced: typeof rawData.isLegacySynced === "boolean" ? rawData.isLegacySynced : void 0,
    updatedAt: updatedMs || Date.now()
  });
  if (!clean) return null;
  return {
    ...clean,
    createdAt: createdMs || void 0,
    updatedAt: updatedMs || clean.updatedAt
  };
}
async function fetchSocialAccountsFromFirestore(uid, options) {
  if (!uid) {
    return { accounts: [], ok: true };
  }
  const db = getEffectiveDb(options?.db);
  if (!db) {
    return {
      accounts: [],
      ok: false,
      error: new CommunityActionError(
        "network-failure",
        "\u0938\u094B\u0936\u0932 \u0905\u0915\u093E\u0909\u0902\u091F \u0938\u0947\u0935\u093E \u0905\u092D\u0940 \u0909\u092A\u0932\u092C\u094D\u0927 \u0928\u0939\u0940\u0902 \u0939\u0948\u0964 \u0915\u0943\u092A\u092F\u093E \u0915\u0941\u091B \u0938\u092E\u092F \u092C\u093E\u0926 \u092A\u0941\u0928\u0903 \u092A\u094D\u0930\u092F\u093E\u0938 \u0915\u0930\u0947\u0902\u0964"
      )
    };
  }
  try {
    const safeLimit = clampQueryLimit(options?.limitCount);
    const q = query(
      collection(db, "users", uid, SOCIAL_ACCOUNTS_SUBCOLLECTION),
      limit(safeLimit)
    );
    const snap = await getDocs(q);
    const byKey = /* @__PURE__ */ new Map();
    snap.docs.forEach((docSnap) => {
      const mapped = mapSocialAccountDoc(docSnap.id, docSnap.data());
      if (!mapped) return;
      const key = getSocialAccountDedupeKey(mapped.platform, mapped.profileUrl, mapped.username);
      if (!byKey.has(key)) {
        byKey.set(key, mapped);
      }
    });
    const accounts = Array.from(byKey.values()).sort(
      (a, b) => (a.createdAt || a.updatedAt || 0) - (b.createdAt || b.updatedAt || 0)
    );
    return { accounts, ok: true };
  } catch (err) {
    return {
      accounts: [],
      ok: false,
      error: formatCommunityActionError(err, "load-profile")
    };
  }
}
async function createSocialAccountInFirestore(uid, entry, options) {
  if (!uid) {
    throw new CommunityActionError("auth-expired", "\u0915\u0943\u092A\u092F\u093E \u092A\u0939\u0932\u0947 Google Sign-In \u0915\u0930\u0947\u0902\u0964");
  }
  const db = getEffectiveDb(options?.db);
  if (!db) {
    throw new CommunityActionError(
      "network-failure",
      "\u0915\u092E\u094D\u092F\u0941\u0928\u093F\u091F\u0940 \u0938\u0947\u0935\u093E \u0905\u092D\u0940 \u0909\u092A\u0932\u092C\u094D\u0927 \u0928\u0939\u0940\u0902 \u0939\u0948\u0964 \u0915\u0943\u092A\u092F\u093E \u0915\u0941\u091B \u0938\u092E\u092F \u092C\u093E\u0926 \u092A\u0941\u0928\u0903 \u092A\u094D\u0930\u092F\u093E\u0938 \u0915\u0930\u0947\u0902\u0964"
    );
  }
  const built = buildSocialAccountCreatePayload(entry);
  if (!built.valid) {
    throw new CommunityActionError("invalid-content", built.error);
  }
  let currentAccounts = options?.existingAccounts;
  if (!options?.skipPrecheck && !currentAccounts) {
    const existingRes = await fetchSocialAccountsFromFirestore(uid, {
      db,
      limitCount: SOCIAL_ACCOUNTS_QUERY_LIMIT
    });
    if (!existingRes.ok) {
      throw existingRes.error || formatCommunityActionError(new Error("load failed"), "load-profile");
    }
    currentAccounts = existingRes.accounts;
  }
  if (currentAccounts) {
    const targetKey = getSocialAccountDedupeKey(
      built.sanitized.platform,
      built.sanitized.profileUrl,
      built.sanitized.username
    );
    const duplicate = currentAccounts.some(
      (acc) => getSocialAccountDedupeKey(acc.platform, acc.profileUrl, acc.username) === targetKey
    );
    if (duplicate) {
      throw new CommunityActionError("invalid-content", "\u092F\u0939 \u0938\u094B\u0936\u0932 \u0905\u0915\u093E\u0909\u0902\u091F \u092A\u0939\u0932\u0947 \u0938\u0947 \u0938\u0939\u0947\u091C\u093E \u091C\u093E \u091A\u0941\u0915\u093E \u0939\u0948\u0964");
    }
    if (currentAccounts.length >= MAX_SOCIAL_ACCOUNTS) {
      throw new CommunityActionError(
        "invalid-content",
        `\u0905\u0927\u093F\u0915\u0924\u092E ${MAX_SOCIAL_ACCOUNTS} \u0938\u094B\u0936\u0932 \u0905\u0915\u093E\u0909\u0902\u091F \u0939\u0940 \u091C\u094B\u0921\u093C\u0947 \u091C\u093E \u0938\u0915\u0924\u0947 \u0939\u0948\u0902\u0964`
      );
    }
  }
  try {
    const accountRef = doc(db, "users", uid, SOCIAL_ACCOUNTS_SUBCOLLECTION, built.accountId);
    const quotaRef = doc(db, "users", uid, SOCIAL_QUOTA_COLLECTION, SOCIAL_QUOTA_DOC_ID);
    const hasKnownExistingAccounts = Array.isArray(currentAccounts) && currentAccounts.length > 0;
    await runTransaction(db, async (tx) => {
      const accountSnap = await tx.get(accountRef);
      const quotaSnap = await tx.get(quotaRef);
      if (accountSnap.exists()) {
        throw new CommunityActionError(
          "invalid-content",
          "\u092F\u0939 \u0938\u094B\u0936\u0932 \u0905\u0915\u093E\u0909\u0902\u091F ID \u092A\u0939\u0932\u0947 \u0938\u0947 \u0938\u0939\u0947\u091C\u093E \u091C\u093E \u091A\u0941\u0915\u093E \u0939\u0948\u0964"
        );
      }
      if (quotaSnap.exists()) {
        const rawCount = quotaSnap.data()?.count;
        if (!isValidQuotaCount(rawCount)) {
          throw new CommunityActionError(
            "permission-denied",
            "\u0905\u0915\u093E\u0909\u0902\u091F \u0915\u094B\u091F\u093E \u0930\u093F\u0915\u0949\u0930\u094D\u0921 \u0905\u092E\u093E\u0928\u094D\u092F \u0939\u0948\u0964 \u0915\u0943\u092A\u092F\u093E \u0938\u0939\u093E\u092F\u0924\u093E \u0938\u0947 \u0938\u0902\u092A\u0930\u094D\u0915 \u0915\u0930\u0947\u0902\u0964"
          );
        }
        if (rawCount >= MAX_SOCIAL_ACCOUNTS) {
          throw new CommunityActionError(
            "invalid-content",
            `\u0905\u0927\u093F\u0915\u0924\u092E ${MAX_SOCIAL_ACCOUNTS} \u0938\u094B\u0936\u0932 \u0905\u0915\u093E\u0909\u0902\u091F \u0939\u0940 \u091C\u094B\u0921\u093C\u0947 \u091C\u093E \u0938\u0915\u0924\u0947 \u0939\u0948\u0902\u0964`
          );
        }
        tx.set(accountRef, built.payload);
        tx.update(quotaRef, {
          count: rawCount + 1,
          lastOp: "create",
          lastAccountId: built.accountId,
          updatedAt: serverTimestamp()
        });
      } else {
        if (hasKnownExistingAccounts) {
          throw new CommunityActionError(
            "permission-denied",
            "\u0905\u0915\u093E\u0909\u0902\u091F \u0915\u094B\u091F\u093E \u0930\u093F\u0915\u0949\u0930\u094D\u0921 \u0909\u092A\u0932\u092C\u094D\u0927 \u0928\u0939\u0940\u0902 \u0939\u0948\u0964 \u092E\u094C\u091C\u0942\u0926\u093E \u0916\u093E\u0924\u0947 \u0938\u0941\u0930\u0915\u094D\u0937\u093F\u0924 \u0939\u0948\u0902; \u0928\u092F\u093E \u0916\u093E\u0924\u093E \u0928\u0939\u0940\u0902 \u091C\u094B\u0921\u093C\u093E \u0917\u092F\u093E\u0964"
          );
        }
        tx.set(accountRef, built.payload);
        tx.set(quotaRef, {
          count: 1,
          lastOp: "create",
          lastAccountId: built.accountId,
          updatedAt: serverTimestamp()
        });
      }
    });
    const now = Date.now();
    return {
      ...built.sanitized,
      createdAt: now,
      updatedAt: now
    };
  } catch (err) {
    if (err instanceof CommunityActionError) {
      throw err;
    }
    throw formatCommunityActionError(err, "general");
  }
}
async function updateSocialAccountInFirestore(uid, accountId, updates, options) {
  if (!uid) {
    throw new CommunityActionError("auth-expired", "\u0915\u0943\u092A\u092F\u093E \u092A\u0939\u0932\u0947 Google Sign-In \u0915\u0930\u0947\u0902\u0964");
  }
  const db = getEffectiveDb(options?.db);
  if (!db) {
    throw new CommunityActionError(
      "network-failure",
      "\u0915\u092E\u094D\u092F\u0941\u0928\u093F\u091F\u0940 \u0938\u0947\u0935\u093E \u0905\u092D\u0940 \u0909\u092A\u0932\u092C\u094D\u0927 \u0928\u0939\u0940\u0902 \u0939\u0948\u0964 \u0915\u0943\u092A\u092F\u093E \u0915\u0941\u091B \u0938\u092E\u092F \u092C\u093E\u0926 \u092A\u0941\u0928\u0903 \u092A\u094D\u0930\u092F\u093E\u0938 \u0915\u0930\u0947\u0902\u0964"
    );
  }
  const targetRef = doc(db, "users", uid, SOCIAL_ACCOUNTS_SUBCOLLECTION, accountId);
  let existingSnap;
  try {
    existingSnap = await getDoc(targetRef);
  } catch (err) {
    throw formatCommunityActionError(err, "general");
  }
  if (!existingSnap.exists()) {
    throw new CommunityActionError("invalid-content", "\u092F\u0939 \u0938\u094B\u0936\u0932 \u0905\u0915\u093E\u0909\u0902\u091F \u0905\u092C \u0909\u092A\u0932\u092C\u094D\u0927 \u0928\u0939\u0940\u0902 \u0939\u0948\u0964");
  }
  const existingMapped = mapSocialAccountDoc(
    existingSnap.id,
    existingSnap.data()
  );
  if (!existingMapped) {
    throw new CommunityActionError("invalid-content", "\u092E\u094C\u091C\u0942\u0926\u093E \u0938\u094B\u0936\u0932 \u0905\u0915\u093E\u0909\u0902\u091F \u0921\u0947\u091F\u093E \u0905\u092E\u093E\u0928\u094D\u092F \u0939\u0948\u0964");
  }
  const built = buildSocialAccountUpdatePayload(
    accountId,
    existingMapped.platform,
    updates
  );
  if (!built.valid) {
    throw new CommunityActionError("invalid-content", built.error);
  }
  const currentAccounts = options?.existingAccounts;
  if (currentAccounts) {
    const targetKey = getSocialAccountDedupeKey(
      built.sanitized.platform,
      built.sanitized.profileUrl,
      built.sanitized.username
    );
    const duplicate = currentAccounts.some(
      (acc) => acc.id !== accountId && getSocialAccountDedupeKey(acc.platform, acc.profileUrl, acc.username) === targetKey
    );
    if (duplicate) {
      throw new CommunityActionError("invalid-content", "\u092F\u0939 \u0938\u094B\u0936\u0932 \u0905\u0915\u093E\u0909\u0902\u091F \u092A\u0939\u0932\u0947 \u0938\u0947 \u0906\u092A\u0915\u0940 \u0938\u0942\u091A\u0940 \u092E\u0947\u0902 \u092E\u094C\u091C\u0942\u0926 \u0939\u0948\u0964");
    }
  }
  try {
    await updateDoc(targetRef, built.payload);
    return {
      ...built.sanitized,
      createdAt: existingMapped.createdAt,
      updatedAt: Date.now()
    };
  } catch (err) {
    throw formatCommunityActionError(err, "general");
  }
}
async function deleteSocialAccountInFirestore(uid, accountId, options) {
  if (!uid) {
    throw new CommunityActionError("auth-expired", "\u0915\u0943\u092A\u092F\u093E \u092A\u0939\u0932\u0947 Google Sign-In \u0915\u0930\u0947\u0902\u0964");
  }
  const db = getEffectiveDb(options?.db);
  if (!db) {
    throw new CommunityActionError(
      "network-failure",
      "\u0915\u092E\u094D\u092F\u0941\u0928\u093F\u091F\u0940 \u0938\u0947\u0935\u093E \u0905\u092D\u0940 \u0909\u092A\u0932\u092C\u094D\u0927 \u0928\u0939\u0940\u0902 \u0939\u0948\u0964 \u0915\u0943\u092A\u092F\u093E \u0915\u0941\u091B \u0938\u092E\u092F \u092C\u093E\u0926 \u092A\u0941\u0928\u0903 \u092A\u094D\u0930\u092F\u093E\u0938 \u0915\u0930\u0947\u0902\u0964"
    );
  }
  try {
    const accountRef = doc(db, "users", uid, SOCIAL_ACCOUNTS_SUBCOLLECTION, accountId);
    const quotaRef = doc(db, "users", uid, SOCIAL_QUOTA_COLLECTION, SOCIAL_QUOTA_DOC_ID);
    await runTransaction(db, async (tx) => {
      const accountSnap = await tx.get(accountRef);
      const quotaSnap = await tx.get(quotaRef);
      if (!accountSnap.exists()) {
        throw new CommunityActionError("invalid-content", "\u092F\u0939 \u0938\u094B\u0936\u0932 \u0905\u0915\u093E\u0909\u0902\u091F \u0905\u092C \u0909\u092A\u0932\u092C\u094D\u0927 \u0928\u0939\u0940\u0902 \u0939\u0948\u0964");
      }
      if (!quotaSnap.exists()) {
        throw new CommunityActionError(
          "permission-denied",
          "\u0905\u0915\u093E\u0909\u0902\u091F \u0915\u094B\u091F\u093E \u0930\u093F\u0915\u0949\u0930\u094D\u0921 \u0909\u092A\u0932\u092C\u094D\u0927 \u0928\u0939\u0940\u0902 \u0939\u0948\u0964 \u0938\u0941\u0930\u0915\u094D\u0937\u093F\u0924 \u0930\u0942\u092A \u0938\u0947 \u0939\u091F\u093E\u092F\u093E \u0928\u0939\u0940\u0902 \u091C\u093E \u0938\u0915\u093E\u0964"
        );
      }
      const rawCount = quotaSnap.data()?.count;
      if (!isValidQuotaCount(rawCount) || rawCount <= 0) {
        throw new CommunityActionError(
          "permission-denied",
          "\u0905\u0915\u093E\u0909\u0902\u091F \u0915\u094B\u091F\u093E \u0930\u093F\u0915\u0949\u0930\u094D\u0921 \u0905\u092E\u093E\u0928\u094D\u092F \u0939\u0948\u0964 \u0915\u0943\u092A\u092F\u093E \u0938\u0939\u093E\u092F\u0924\u093E \u0938\u0947 \u0938\u0902\u092A\u0930\u094D\u0915 \u0915\u0930\u0947\u0902\u0964"
        );
      }
      tx.delete(accountRef);
      tx.update(quotaRef, {
        count: rawCount - 1,
        lastOp: "delete",
        lastAccountId: accountId,
        updatedAt: serverTimestamp()
      });
    });
  } catch (err) {
    if (err instanceof CommunityActionError) {
      throw err;
    }
    throw formatCommunityActionError(err, "general");
  }
}
async function syncLegacySocialLinksToUserDoc(uid, accounts, options) {
  const legacyLinks = buildLegacySocialLinksFromAccounts(accounts);
  const db = getEffectiveDb(options?.db);
  if (!db || !uid) return legacyLinks;
  try {
    await updateDoc(doc(db, "users", uid), {
      socialLinks: legacyLinks,
      updatedAt: serverTimestamp()
    });
  } catch (err) {
    throw formatCommunityActionError(err, "general");
  }
  return legacyLinks;
}
function readLocalCachedSocialAccounts(uid, storage) {
  if (!uid) return [];
  const store = getSafeBrowserStorage(storage);
  if (!store) return [];
  try {
    const raw = store.getItem(`${SOCIAL_ACCOUNTS_STORAGE_PREFIX}${uid}`);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    const byKey = /* @__PURE__ */ new Map();
    for (const item of parsed.slice(0, MAX_SOCIAL_ACCOUNTS)) {
      const clean = sanitizeSocialAccountEntry(item);
      if (!clean) continue;
      const key = getSocialAccountDedupeKey(clean.platform, clean.profileUrl, clean.username);
      if (!byKey.has(key)) {
        byKey.set(key, clean);
      }
    }
    return Array.from(byKey.values());
  } catch {
    return [];
  }
}
function mergeSocialAccountsSources(params) {
  const syncedKeys = /* @__PURE__ */ new Set();
  const byKey = /* @__PURE__ */ new Map();
  const pushUnique = (entry, isSynced) => {
    if (!entry) return;
    const key = getSocialAccountDedupeKey(entry.platform, entry.profileUrl, entry.username);
    if (isSynced) syncedKeys.add(key);
    if (!byKey.has(key)) {
      byKey.set(key, entry);
    }
  };
  const firestoreList = Array.isArray(params.firestoreAccounts) ? params.firestoreAccounts : [];
  firestoreList.forEach((acc) => pushUnique(sanitizeSocialAccountEntry(acc), true));
  const legacyEntries = buildAccountsFromLegacySocialLinks(params.legacySocialLinks);
  legacyEntries.forEach((acc) => pushUnique(acc, true));
  const localOnlyPending = [];
  if (params.uid && params.isCurrentOwner && params.includeLocalCache !== false) {
    const localEntries = readLocalCachedSocialAccounts(params.uid, params.storage);
    for (const acc of localEntries) {
      const key = getSocialAccountDedupeKey(acc.platform, acc.profileUrl, acc.username);
      if (!syncedKeys.has(key)) {
        localOnlyPending.push(acc);
      }
      pushUnique(acc, false);
    }
  }
  return {
    merged: Array.from(byKey.values()).slice(0, MAX_SOCIAL_ACCOUNTS),
    syncedKeys,
    localOnlyPending
  };
}
async function migrateLocalSocialAccountsToFirestore(uid, options) {
  if (!uid) {
    throw new CommunityActionError("auth-expired", "Migration \u0938\u0947 \u092A\u0939\u0932\u0947 Google Sign-In \u0906\u0935\u0936\u094D\u092F\u0915 \u0939\u0948\u0964");
  }
  const db = getEffectiveDb(options?.db);
  if (!db) {
    throw new CommunityActionError(
      "network-failure",
      "\u0915\u092E\u094D\u092F\u0941\u0928\u093F\u091F\u0940 \u0938\u0947\u0935\u093E \u0905\u092D\u0940 \u0909\u092A\u0932\u092C\u094D\u0927 \u0928\u0939\u0940\u0902 \u0939\u0948\u0964 \u0906\u092A\u0915\u093E \u0938\u094D\u0925\u093E\u0928\u0940\u092F \u0921\u0947\u091F\u093E \u0938\u0941\u0930\u0915\u094D\u0937\u093F\u0924 \u0930\u0916\u093E \u0917\u092F\u093E \u0939\u0948\u0964"
    );
  }
  const store = getSafeBrowserStorage(options?.storage);
  const localEntries = readLocalCachedSocialAccounts(uid, store);
  if (localEntries.length === 0) {
    const current = await fetchSocialAccountsFromFirestore(uid, { db });
    return {
      migratedCount: 0,
      skippedDuplicateCount: 0,
      skippedOverLimitCount: 0,
      failed: current.ok ? [] : [{ id: "fetch", platform: "all", error: current.error?.message || "Read failed" }],
      verified: current.ok,
      clearedLocalCache: false,
      accounts: current.accounts
    };
  }
  const initialRes = await fetchSocialAccountsFromFirestore(uid, {
    db,
    limitCount: SOCIAL_ACCOUNTS_QUERY_LIMIT
  });
  if (!initialRes.ok) {
    throw initialRes.error || new CommunityActionError(
      "network-failure",
      "\u092E\u094C\u091C\u0942\u0926\u093E Firestore \u0916\u093E\u0924\u0947 \u091C\u093E\u0901\u091A\u0947 \u0928\u0939\u0940\u0902 \u091C\u093E \u0938\u0915\u0947\u0964 \u0938\u094D\u0925\u093E\u0928\u0940\u092F \u0921\u0947\u091F\u093E \u0938\u0941\u0930\u0915\u094D\u0937\u093F\u0924 \u0930\u0916\u093E \u0917\u092F\u093E \u0939\u0948\u0964"
    );
  }
  const knownAccounts = [...initialRes.accounts];
  const existingIds = new Set(initialRes.accounts.map((acc) => acc.id));
  const existingKeys = new Set(
    initialRes.accounts.map(
      (acc) => getSocialAccountDedupeKey(acc.platform, acc.profileUrl, acc.username)
    )
  );
  let totalCount = initialRes.accounts.length;
  let migratedCount = 0;
  let skippedDuplicateCount = 0;
  let skippedOverLimitCount = 0;
  const failed = [];
  const expectedKeys = /* @__PURE__ */ new Set();
  for (const localAcc of localEntries) {
    const key = getSocialAccountDedupeKey(localAcc.platform, localAcc.profileUrl, localAcc.username);
    if (existingKeys.has(key)) {
      skippedDuplicateCount += 1;
      expectedKeys.add(key);
      continue;
    }
    if (existingIds.has(localAcc.id)) {
      failed.push({
        id: localAcc.id,
        platform: localAcc.platform,
        error: "\u092F\u0939 \u0938\u094B\u0936\u0932 \u0905\u0915\u093E\u0909\u0902\u091F ID \u092A\u0939\u0932\u0947 \u0938\u0947 \u0915\u093F\u0938\u0940 \u0905\u0928\u094D\u092F \u0932\u093F\u0902\u0915 \u0915\u0947 \u0938\u093E\u0925 \u0938\u0939\u0947\u091C\u093E \u091C\u093E \u091A\u0941\u0915\u093E \u0939\u0948\u0964"
      });
      continue;
    }
    if (totalCount >= MAX_SOCIAL_ACCOUNTS) {
      skippedOverLimitCount += 1;
      continue;
    }
    try {
      const created = await createSocialAccountInFirestore(uid, localAcc, {
        db,
        existingAccounts: knownAccounts
      });
      knownAccounts.push(created);
      existingIds.add(created.id);
      existingKeys.add(key);
      expectedKeys.add(key);
      totalCount += 1;
      migratedCount += 1;
    } catch (err) {
      const formatted = formatCommunityActionError(err, "general");
      failed.push({
        id: localAcc.id,
        platform: localAcc.platform,
        error: formatted.message
      });
    }
  }
  const verifyRes = await fetchSocialAccountsFromFirestore(uid, {
    db,
    limitCount: SOCIAL_ACCOUNTS_QUERY_LIMIT
  });
  const verifiedKeys = new Set(
    verifyRes.accounts.map(
      (acc) => getSocialAccountDedupeKey(acc.platform, acc.profileUrl, acc.username)
    )
  );
  const allExpectedConfirmed = verifyRes.ok && Array.from(expectedKeys).every((key) => verifiedKeys.has(key));
  const verified = failed.length === 0 && skippedOverLimitCount === 0 && allExpectedConfirmed;
  if (options?.syncLegacyUserDoc !== false && migratedCount > 0 && verifyRes.ok) {
    try {
      await syncLegacySocialLinksToUserDoc(uid, verifyRes.accounts, { db });
    } catch {
    }
  }
  let clearedLocalCache = false;
  if (verified && store) {
    try {
      store.removeItem(`${SOCIAL_ACCOUNTS_STORAGE_PREFIX}${uid}`);
      clearedLocalCache = true;
    } catch {
      clearedLocalCache = false;
    }
  }
  return {
    migratedCount,
    skippedDuplicateCount,
    skippedOverLimitCount,
    failed,
    verified,
    clearedLocalCache,
    accounts: verifyRes.ok ? verifyRes.accounts : initialRes.accounts
  };
}
export {
  SOCIAL_ACCOUNTS_QUERY_LIMIT,
  SOCIAL_ACCOUNTS_SUBCOLLECTION,
  SOCIAL_QUOTA_COLLECTION,
  SOCIAL_QUOTA_DOC_ID,
  buildSocialAccountCreatePayload,
  buildSocialAccountUpdatePayload,
  createSocialAccountInFirestore,
  deleteSocialAccountInFirestore,
  fetchSocialAccountsFromFirestore,
  mapSocialAccountDoc,
  mergeSocialAccountsSources,
  migrateLocalSocialAccountsToFirestore,
  readLocalCachedSocialAccounts,
  syncLegacySocialLinksToUserDoc,
  toSocialAccountMillis,
  updateSocialAccountInFirestore
};
