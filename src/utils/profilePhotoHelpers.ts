import { validateOptionalHttpsUrl } from './communitySafeUtils';

export const PROFILE_PHOTO_MAX_BYTES = 2 * 1024 * 1024; // 2 MB
export const OFFICIAL_FALLBACK_AVATAR_PATH = '/logo-512.png';

export const PROFILE_PHOTO_ALLOWED_MIME_TYPES = new Set([
  'image/jpeg',
  'image/jpg',
  'image/png',
  'image/webp'
]);

const PROFILE_PHOTO_ALLOWED_EXTENSIONS = new Set(['jpg', 'jpeg', 'png', 'webp']);

export interface ProfilePhotoFileLike {
  name: string;
  type: string;
  size: number;
}

export function validateProfilePhotoMetadata(
  file: ProfilePhotoFileLike | null | undefined
): { valid: boolean; mimeType?: string; error?: string } {
  if (!file) {
    return { valid: false, error: 'कृपया एक मान्य फ़ोटो चुनें।' };
  }
  const mime = String(file.type || '').trim().toLowerCase();
  const normalizedMime = mime === 'image/jpg' ? 'image/jpeg' : mime;
  const ext = String(file.name || '')
    .trim()
    .toLowerCase()
    .split('.')
    .pop() || '';

  if (!PROFILE_PHOTO_ALLOWED_MIME_TYPES.has(mime) || !PROFILE_PHOTO_ALLOWED_EXTENSIONS.has(ext)) {
    return {
      valid: false,
      error: 'केवल JPG, JPEG, PNG या WebP इमेज फ़ाइल ही अपलोड की जा सकती है।'
    };
  }
  if (!Number.isFinite(file.size) || file.size <= 0) {
    return {
      valid: false,
      error: 'चयनित फ़ाइल खाली या अमान्य है।'
    };
  }
  if (file.size > PROFILE_PHOTO_MAX_BYTES) {
    return {
      valid: false,
      error: 'प्रोफ़ाइल फ़ोटो का आकार अधिकतम 2 MB हो सकता है।'
    };
  }
  return { valid: true, mimeType: normalizedMime };
}

/**
 * Verifies real image binary magic bytes so renamed scripts/HTML files cannot pass as photos.
 */
export function validateProfilePhotoSignature(
  bytes: Uint8Array,
  expectedMimeType: string
): { valid: boolean; error?: string } {
  if (!bytes || bytes.length < 12) {
    return { valid: false, error: 'इमेज फ़ाइल सामग्री अमान्य या अधूरी है।' };
  }

  const isJpeg = bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff;
  const isPng =
    bytes[0] === 0x89 &&
    bytes[1] === 0x50 &&
    bytes[2] === 0x4e &&
    bytes[3] === 0x47 &&
    bytes[4] === 0x0d &&
    bytes[5] === 0x0a &&
    bytes[6] === 0x1a &&
    bytes[7] === 0x0a;
  const isWebp =
    bytes[0] === 0x52 &&
    bytes[1] === 0x49 &&
    bytes[2] === 0x46 &&
    bytes[3] === 0x46 &&
    bytes[8] === 0x57 &&
    bytes[9] === 0x45 &&
    bytes[10] === 0x42 &&
    bytes[11] === 0x50;

  if (expectedMimeType === 'image/jpeg' && !isJpeg) {
    return { valid: false, error: 'फ़ाइल की सामग्री मान्य JPEG इमेज नहीं है।' };
  }
  if (expectedMimeType === 'image/png' && !isPng) {
    return { valid: false, error: 'फ़ाइल की सामग्री मान्य PNG इमेज नहीं है।' };
  }
  if (expectedMimeType === 'image/webp' && !isWebp) {
    return { valid: false, error: 'फ़ाइल की सामग्री मान्य WebP इमेज नहीं है।' };
  }
  if (!isJpeg && !isPng && !isWebp) {
    return { valid: false, error: 'केवल वास्तविक JPG, PNG या WebP इमेज ही मान्य हैं।' };
  }

  return { valid: true };
}

export async function validateProfilePhotoFileContent(
  file: File
): Promise<{ valid: boolean; mimeType?: string; error?: string }> {
  const metaCheck = validateProfilePhotoMetadata(file);
  if (!metaCheck.valid || !metaCheck.mimeType) {
    return metaCheck;
  }

  try {
    const headerBuf = await file.slice(0, 16).arrayBuffer();
    const bytes = new Uint8Array(headerBuf);
    const sigCheck = validateProfilePhotoSignature(bytes, metaCheck.mimeType);
    if (!sigCheck.valid) {
      return sigCheck;
    }
    return { valid: true, mimeType: metaCheck.mimeType };
  } catch {
    return { valid: false, error: 'चयनित इमेज फ़ाइल पढ़ी नहीं जा सकी।' };
  }
}

export function resolveAvatarFallback(avatarUrl?: string): {
  primarySrc: string | null;
  fallbackLogoSrc: string;
} {
  const valid = validateOptionalHttpsUrl(avatarUrl || '', 500);
  return {
    primarySrc: valid.valid && valid.url ? valid.url : null,
    fallbackLogoSrc: OFFICIAL_FALLBACK_AVATAR_PATH
  };
}
