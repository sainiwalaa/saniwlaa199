export type CommunityErrorKind =
  | 'profile-incomplete'
  | 'cooldown-active'
  | 'permission-denied'
  | 'network-failure'
  | 'auth-expired'
  | 'invalid-content'
  | 'unknown';

export class CommunityActionError extends Error {
  readonly kind: CommunityErrorKind;
  readonly waitSeconds?: number;

  constructor(kind: CommunityErrorKind, message: string, waitSeconds?: number) {
    super(message);
    this.name = 'CommunityActionError';
    this.kind = kind;
    this.waitSeconds = waitSeconds;
  }
}

export function extractErrorCode(err: unknown): string {
  if (err && typeof err === 'object' && 'code' in err) {
    return String((err as { code?: unknown }).code || '').trim().toLowerCase();
  }
  return '';
}

export function isAuthOrPermissionError(err: unknown): boolean {
  if (err instanceof CommunityActionError) {
    return err.kind === 'permission-denied' || err.kind === 'auth-expired';
  }
  const code = extractErrorCode(err);
  const msg = err instanceof Error ? err.message.toLowerCase() : '';
  return (
    code.includes('permission-denied') ||
    code.includes('unauthenticated') ||
    code.includes('user-token-expired') ||
    code.includes('requires-recent-login') ||
    msg.includes('insufficient permissions') ||
    msg.includes('permission-denied') ||
    msg.includes('permission denied') ||
    msg.includes('unauthenticated')
  );
}

export function isNetworkError(err: unknown): boolean {
  if (err instanceof CommunityActionError) {
    return err.kind === 'network-failure';
  }
  const code = extractErrorCode(err);
  const msg = err instanceof Error ? err.message.toLowerCase() : '';
  return (
    code.includes('unavailable') ||
    code.includes('network-request-failed') ||
    code.includes('deadline-exceeded') ||
    msg.includes('failed to fetch') ||
    msg.includes('network error') ||
    msg.includes('client is offline')
  );
}

export function formatCommunityActionError(
  err: unknown,
  context:
    | 'load-feed'
    | 'load-post'
    | 'load-profile'
    | 'create-post'
    | 'edit-post'
    | 'delete-post'
    | 'comment'
    | 'like'
    | 'follow'
    | 'report'
    | 'admin'
    | 'general' = 'general'
): CommunityActionError {
  if (err instanceof CommunityActionError) {
    return err;
  }

  const code = extractErrorCode(err);
  const rawMsg = err instanceof Error ? err.message : String(err || '');
  const lower = rawMsg.toLowerCase();

  // Preserve already localized Hindi domain errors (e.g. validation, cooldown, duplicate checks)
  // while NEVER letting raw Firebase technical errors ("Missing or insufficient permissions.") pass through.
  const hasRawFirebaseLeak =
    lower.includes('missing or insufficient permissions') ||
    lower.includes('permission-denied') ||
    lower.includes('firebaseerror') ||
    lower.includes('client is offline');

  if (
    code.includes('unauthenticated') ||
    code.includes('user-token-expired') ||
    code.includes('id-token-expired') ||
    code.includes('requires-recent-login') ||
    lower.includes('unauthenticated') ||
    lower.includes('token-expired')
  ) {
    return new CommunityActionError(
      'auth-expired',
      'आपका लॉगिन सेशन समाप्त हो गया है। कृपया दोबारा Google Sign-In करें।'
    );
  }

  if (isNetworkError(err)) {
    return new CommunityActionError(
      'network-failure',
      'नेटवर्क समस्या के कारण सर्वर से संपर्क नहीं हो सका। कृपया इंटरनेट जाँचकर पुनः प्रयास करें।'
    );
  }

  if (code.includes('invalid-argument') || code.includes('failed-precondition')) {
    return new CommunityActionError(
      'invalid-content',
      'अमान्य डेटा या अधूरी शर्त के कारण यह कार्य पूरा नहीं हो सका। कृपया सभी विवरण जाँचें।'
    );
  }

  if (isAuthOrPermissionError(err) || hasRawFirebaseLeak) {
    switch (context) {
      case 'create-post':
        return new CommunityActionError(
          'permission-denied',
          'पोस्ट प्रकाशित नहीं हो सकी। कृपया जाँचें कि आपकी प्रोफ़ाइल पूरी है, शीर्षक/विवरण व लिंक मान्य हैं और पिछली पोस्ट को कम से कम 30 सेकंड हो चुके हैं।'
        );
      case 'edit-post':
        return new CommunityActionError(
          'permission-denied',
          'पोस्ट संपादित नहीं हो सकी। आप केवल अपनी पोस्ट को मान्य विवरण और सुरक्षित https:// लिंक के साथ अपडेट कर सकते हैं।'
        );
      case 'comment':
        return new CommunityActionError(
          'permission-denied',
          'कमेंट भेजा नहीं जा सका। कृपया सुनिश्चित करें कि आप लॉगिन हैं, प्रोफ़ाइल पूरी है और यह चर्चा टिप्पणियों के लिए खुली है।'
        );
      case 'like':
        return new CommunityActionError(
          'permission-denied',
          'Like अपडेट करने के लिए सक्रिय Google Sign-In सेशन आवश्यक है।'
        );
      case 'follow':
        return new CommunityActionError(
          'permission-denied',
          'Follow अपडेट करने के लिए Google Sign-In और पूर्ण प्रोफ़ाइल आवश्यक है।'
        );
      case 'report':
        return new CommunityActionError(
          'permission-denied',
          'आप पहले ही इस सामग्री की रिपोर्ट कर चुके हैं या यह सामग्री अभी उपलब्ध नहीं है।'
        );
      case 'load-post':
        return new CommunityActionError(
          'permission-denied',
          'यह चर्चा अभी सार्वजनिक रूप से उपलब्ध नहीं है या इसे देखने के लिए लॉगिन आवश्यक है।'
        );
      case 'admin':
        return new CommunityActionError(
          'permission-denied',
          'इस मॉडरेशन कार्य के लिए सत्यापित एडमिन अनुमति आवश्यक है।'
        );
      default:
        return new CommunityActionError(
          'permission-denied',
          'इस कार्य को पूरा करने की अनुमति नहीं है। कृपया अपने अकाउंट सेशन और प्रोफ़ाइल की जाँच करें।'
        );
    }
  }

  if (err instanceof Error && rawMsg.trim() && /[\u0900-\u097F]/.test(rawMsg)) {
    return new CommunityActionError('unknown', rawMsg.trim());
  }

  return new CommunityActionError(
    'unknown',
    'प्रक्रिया पूरी करने में अस्थायी समस्या आई। कृपया कुछ क्षण बाद पुनः प्रयास करें।'
  );
}
