/// <reference types="vite/client" />
import { initializeApp, getApps, getApp, FirebaseApp } from 'firebase/app';
import {
  Auth,
  UserCredential,
  browserLocalPersistence,
  browserSessionPersistence,
  connectAuthEmulator,
  getAuth,
  getRedirectResult,
  indexedDBLocalPersistence,
  setPersistence
} from 'firebase/auth';
import { getFirestore, connectFirestoreEmulator, Firestore } from 'firebase/firestore';

interface FirebaseEnvConfig {
  apiKey: string;
  authDomain: string;
  projectId: string;
  storageBucket?: string;
  messagingSenderId?: string;
  appId: string;
}

const REQUIRED_ENV_KEYS = [
  'VITE_FIREBASE_API_KEY',
  'VITE_FIREBASE_AUTH_DOMAIN',
  'VITE_FIREBASE_PROJECT_ID',
  'VITE_FIREBASE_APP_ID'
] as const;

type FirebaseEnvKey =
  | (typeof REQUIRED_ENV_KEYS)[number]
  | 'VITE_FIREBASE_STORAGE_BUCKET'
  | 'VITE_FIREBASE_MESSAGING_SENDER_ID'
  | 'VITE_FIREBASE_USE_EMULATOR';

function readEnvString(readBuildValue: () => unknown, runtimeKey: FirebaseEnvKey): string {
  try {
    const buildVal = readBuildValue();
    if (typeof buildVal === 'string' && buildVal.trim()) {
      return buildVal.trim();
    }
  } catch {
    // Fallback below when import.meta.env is unavailable in plain Node runtime
  }

  try {
    if (typeof process !== 'undefined' && process && typeof process.env === 'object') {
      const procVal = process.env[runtimeKey];
      if (typeof procVal === 'string' && procVal.trim()) {
        return procVal.trim();
      }
    }
  } catch {
    // Safe noop in browser runtimes without process
  }

  return '';
}

function readViteEnv(key: FirebaseEnvKey): string {
  switch (key) {
    case 'VITE_FIREBASE_API_KEY':
      return readEnvString(() => import.meta.env.VITE_FIREBASE_API_KEY, key);
    case 'VITE_FIREBASE_AUTH_DOMAIN':
      return readEnvString(() => import.meta.env.VITE_FIREBASE_AUTH_DOMAIN, key);
    case 'VITE_FIREBASE_PROJECT_ID':
      return readEnvString(() => import.meta.env.VITE_FIREBASE_PROJECT_ID, key);
    case 'VITE_FIREBASE_APP_ID':
      return readEnvString(() => import.meta.env.VITE_FIREBASE_APP_ID, key);
    case 'VITE_FIREBASE_STORAGE_BUCKET':
      return readEnvString(() => import.meta.env.VITE_FIREBASE_STORAGE_BUCKET, key);
    case 'VITE_FIREBASE_MESSAGING_SENDER_ID':
      return readEnvString(() => import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID, key);
    case 'VITE_FIREBASE_USE_EMULATOR':
      return readEnvString(() => import.meta.env.VITE_FIREBASE_USE_EMULATOR, key);
  }
}

export function isFirebaseEmulatorMode(): boolean {
  return readViteEnv('VITE_FIREBASE_USE_EMULATOR').toLowerCase() === 'true';
}

export function getMissingFirebaseEnvKeys(): string[] {
  if (isFirebaseEmulatorMode()) return [];
  return REQUIRED_ENV_KEYS.filter(key => !readViteEnv(key));
}

export function getFirebaseStorageBucket(): string {
  return readViteEnv('VITE_FIREBASE_STORAGE_BUCKET');
}

export function isFirebaseStorageConfigured(): boolean {
  if (!isFirebaseConfigured()) return false;
  return Boolean(getFirebaseStorageBucket());
}

export function isFirebaseConfigured(): boolean {
  return getMissingFirebaseEnvKeys().length === 0;
}

let didLogConfigDiagnostics = false;

export function logFirebaseConfigDiagnosticsOnce(): void {
  if (didLogConfigDiagnostics || isFirebaseConfigured()) return;
  didLogConfigDiagnostics = true;
  const missing = getMissingFirebaseEnvKeys();
  console.warn(
    `[SAINIWALAA Community] Firebase Web configuration is unavailable (${missing.join(', ')}). Community interactive features are paused.`
  );
}

function getFirebaseConfig(): FirebaseEnvConfig | null {
  if (typeof window === 'undefined') return null;

  if (isFirebaseEmulatorMode()) {
    const projectId = readViteEnv('VITE_FIREBASE_PROJECT_ID') || 'demo-sainiwalaa-emulator';
    return {
      apiKey: readViteEnv('VITE_FIREBASE_API_KEY') || 'emulator-local-key',
      authDomain: readViteEnv('VITE_FIREBASE_AUTH_DOMAIN') || `${projectId}.firebaseapp.com`,
      projectId,
      messagingSenderId: readViteEnv('VITE_FIREBASE_MESSAGING_SENDER_ID') || '000000000000',
      appId: readViteEnv('VITE_FIREBASE_APP_ID') || '1:000000000000:web:localemulator'
    };
  }

  if (!isFirebaseConfigured()) {
    return null;
  }

  return {
    apiKey: readViteEnv('VITE_FIREBASE_API_KEY'),
    authDomain: readViteEnv('VITE_FIREBASE_AUTH_DOMAIN'),
    projectId: readViteEnv('VITE_FIREBASE_PROJECT_ID'),
    storageBucket: readViteEnv('VITE_FIREBASE_STORAGE_BUCKET') || undefined,
    messagingSenderId: readViteEnv('VITE_FIREBASE_MESSAGING_SENDER_ID') || undefined,
    appId: readViteEnv('VITE_FIREBASE_APP_ID')
  };
}

let cachedApp: FirebaseApp | null = null;
let cachedAuth: Auth | null = null;
let cachedDb: Firestore | null = null;
let emulatorConnected = false;
let persistencePromise: Promise<void> | null = null;
let redirectResultPromise: Promise<UserCredential | null> | null = null;

export async function ensureFirebaseAuthPersistence(authInstance?: Auth | null): Promise<void> {
  const auth = authInstance ?? getFirebaseAuthInstance();
  if (!auth || typeof window === 'undefined') return;
  if (persistencePromise) return persistencePromise;

  persistencePromise = (async () => {
    try {
      await setPersistence(auth, browserLocalPersistence);
    } catch {
      try {
        await setPersistence(auth, indexedDBLocalPersistence);
      } catch {
        try {
          await setPersistence(auth, browserSessionPersistence);
        } catch {
          // Safe noop if browser privacy mode blocks all storage backends
        }
      }
    }
  })();

  return persistencePromise;
}

export async function consumeGoogleRedirectResult(authInstance?: Auth | null): Promise<UserCredential | null> {
  const auth = authInstance ?? getFirebaseAuthInstance();
  if (!auth || typeof window === 'undefined') return null;
  if (!redirectResultPromise) {
    redirectResultPromise = (async () => {
      await ensureFirebaseAuthPersistence(auth);
      return getRedirectResult(auth);
    })();
  }
  return redirectResultPromise;
}

export function resetGoogleRedirectResultCache(): void {
  redirectResultPromise = null;
}

export function getFirebaseAppInstance(): FirebaseApp | null {
  if (typeof window === 'undefined') return null;
  if (cachedApp) return cachedApp;

  const config = getFirebaseConfig();
  if (!config) return null;

  cachedApp = getApps().length > 0 ? getApp() : initializeApp(config);
  return cachedApp;
}

export function getFirebaseAuthInstance(): Auth | null {
  const app = getFirebaseAppInstance();
  if (!app) return null;
  if (!cachedAuth) {
    cachedAuth = getAuth(app);
    if (isFirebaseEmulatorMode() && !emulatorConnected) {
      connectAuthEmulator(cachedAuth, 'http://127.0.0.1:9099', { disableWarnings: true });
    }
    void ensureFirebaseAuthPersistence(cachedAuth);
  }
  return cachedAuth;
}

export function getFirestoreDbInstance(): Firestore | null {
  const app = getFirebaseAppInstance();
  if (!app) return null;
  if (!cachedDb) {
    cachedDb = getFirestore(app);
    if (isFirebaseEmulatorMode() && !emulatorConnected) {
      connectFirestoreEmulator(cachedDb, '127.0.0.1', 8085);
      emulatorConnected = true;
    }
  }
  return cachedDb;
}
