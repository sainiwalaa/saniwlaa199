import { Auth, AuthProvider, User, UserCredential } from 'firebase/auth';

export interface FormattedAuthError {
  code: string;
  message: string;
  isPopupBlocked: boolean;
  isUserCancelled: boolean;
}

export interface GoogleSignInOutcome {
  user: User | null;
  redirected: boolean;
}

export function extractFirebaseErrorCode(err: unknown): string {
  if (err && typeof err === 'object' && 'code' in err) {
    return String((err as { code?: unknown }).code || '').trim().toLowerCase();
  }
  return '';
}

export function formatFirebaseAuthError(err: unknown): FormattedAuthError {
  const code = extractFirebaseErrorCode(err);
  const rawMsg = err instanceof Error ? err.message : String(err || '');

  if (code === 'auth/popup-blocked' || rawMsg.toLowerCase().includes('popup-blocked')) {
    return {
      code: 'auth/popup-blocked',
      message: 'ब्राउज़र ने Google Sign-In पॉपअप ब्लॉक कर दिया है। आपको सुरक्षित Google लॉगिन पेज पर ले जाया जा रहा है...',
      isPopupBlocked: true,
      isUserCancelled: false
    };
  }

  if (code === 'auth/popup-closed-by-user') {
    return {
      code,
      message: 'आपने Google Sign-In पॉपअप बंद कर दिया। लॉगिन पूरा करने के लिए कृपया फिर से क्लिक करें।',
      isPopupBlocked: false,
      isUserCancelled: true
    };
  }

  if (code === 'auth/cancelled-popup-request') {
    return {
      code,
      message: 'पिछला साइन-इन अनुरोध अभी प्रक्रिया में है। कृपया कुछ सेकंड प्रतीक्षा कर पुनः प्रयास करें।',
      isPopupBlocked: false,
      isUserCancelled: true
    };
  }

  if (code === 'auth/unauthorized-domain') {
    return {
      code,
      message: 'यह डोमेन Firebase Authentication Authorized Domains में सक्रिय नहीं है। कृपया साइट एडमिन को सूचित करें।',
      isPopupBlocked: false,
      isUserCancelled: false
    };
  }

  if (code === 'auth/network-request-failed') {
    return {
      code,
      message: 'इंटरनेट नेटवर्क समस्या के कारण Google Sign-In पूरा नहीं हो सका। कनेक्शन जाँचकर पुनः प्रयास करें।',
      isPopupBlocked: false,
      isUserCancelled: false
    };
  }

  if (code === 'auth/requires-recent-login') {
    return {
      code,
      message: 'सुरक्षा सत्यापन के लिए कृपया दोबारा Google Sign-In करके इस कार्य की पुष्टि करें।',
      isPopupBlocked: false,
      isUserCancelled: false
    };
  }

  if (code === 'auth/web-storage-unsupported') {
    return {
      code,
      message: 'आपके ब्राउज़र में कुकीज़ या स्टोरेज बंद है। लॉगिन सेशन बनाए रखने के लिए ब्राउज़र स्टोरेज सक्षम करें।',
      isPopupBlocked: false,
      isUserCancelled: false
    };
  }

  return {
    code: code || 'auth/unknown',
    message: rawMsg || 'Google Sign-In असफल रहा। कृपया कुछ देर बाद पुनः प्रयास करें।',
    isPopupBlocked: false,
    isUserCancelled: false
  };
}

export async function performGoogleSignInWithFallback<P extends AuthProvider>(deps: {
  auth: Auth;
  provider: P;
  ensurePersistence: (auth: Auth) => Promise<void>;
  signInWithPopup: (auth: Auth, provider: P) => Promise<UserCredential>;
  signInWithRedirect: (auth: Auth, provider: P) => Promise<never | void>;
}): Promise<GoogleSignInOutcome> {
  await deps.ensurePersistence(deps.auth);

  try {
    const cred = await deps.signInWithPopup(deps.auth, deps.provider);
    return { user: cred.user, redirected: false };
  } catch (err) {
    const formatted = formatFirebaseAuthError(err);
    if (formatted.isPopupBlocked) {
      try {
        await deps.signInWithRedirect(deps.auth, deps.provider);
        return { user: null, redirected: true };
      } catch (redirectErr) {
        const redirectFormatted = formatFirebaseAuthError(redirectErr);
        throw new Error(redirectFormatted.message);
      }
    }
    throw new Error(formatted.message);
  }
}

/**
 * In-memory-only verified Admin session cache (never trusts localStorage, cookies, or URL params).
 * Cleared strictly on sign-out or UID switch; always backed by Firestore admins/{uid} check.
 */
export class AdminSessionMemoryCache {
  private readonly entries = new Map<string, { isAdmin: boolean; verifiedAt: number }>();
  private readonly ttlMs: number;

  constructor(ttlMs = 5 * 60 * 1000) {
    this.ttlMs = ttlMs;
  }

  getFresh(uid: string, now = Date.now()): boolean | null {
    if (!uid) return false;
    const hit = this.entries.get(uid);
    if (!hit) return null;
    if (now - hit.verifiedAt > this.ttlMs) return null;
    return hit.isAdmin;
  }

  peek(uid: string): boolean {
    if (!uid) return false;
    return Boolean(this.entries.get(uid)?.isAdmin);
  }

  set(uid: string, isAdmin: boolean, now = Date.now()): void {
    if (!uid) return;
    this.entries.set(uid, { isAdmin: Boolean(isAdmin), verifiedAt: now });
  }

  clear(uid?: string): void {
    if (uid) {
      this.entries.delete(uid);
    } else {
      this.entries.clear();
    }
  }
}
