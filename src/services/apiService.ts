import { ApiResponse } from '../types/deals';
import { getCachedApiResponse, setCachedApiResponse } from './cacheService';

const API_URL =
  'https://script.google.com/macros/s/AKfycbzA_hAO03gKPWIJ0UwhREB62hEbUusiyqZPO1_yrlmkGfOYsvnh46KZi3CC4rqANrzE/exec';

const TIMEOUT_MS = 15000;

export async function fetchWithTimeout(url: string, timeoutMs: number): Promise<Response> {
  const controller = new AbortController();
  const id = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const response = await fetch(url, {
      signal: controller.signal,
      headers: {
        Accept: 'application/json'
      }
    });
    clearTimeout(id);
    return response;
  } catch (error) {
    clearTimeout(id);
    throw error;
  }
}

function filterObjectArray<T extends object>(value: unknown): T[] {
  if (!Array.isArray(value)) return [];
  return value.filter((item): item is T => Boolean(item) && typeof item === 'object' && !Array.isArray(item));
}

export function validateAndNormalizeApiResponse(raw: unknown): ApiResponse {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
    throw new Error('Malformed API payload received from server');
  }

  const record = raw as Record<string, unknown>;
  if (record.success === false) {
    throw new Error('Deals API reported an unsuccessful response');
  }
  if (!Array.isArray(record.products)) {
    throw new Error('Deals API response is missing the products array');
  }

  return {
    success: true,
    products: filterObjectArray(record.products),
    hero: filterObjectArray(record.hero),
    header: filterObjectArray(record.header),
    footer: filterObjectArray(record.footer),
    categories: Array.isArray(record.categories) ? record.categories : []
  };
}

let inFlightDealsRequest: Promise<ApiResponse> | null = null;

export function fetchDealsApi(retries = 2): Promise<ApiResponse> {
  if (inFlightDealsRequest) {
    return inFlightDealsRequest;
  }

  const request = (async (): Promise<ApiResponse> => {
    let lastError: unknown = null;

    for (let attempt = 0; attempt <= retries; attempt++) {
      try {
        const response = await fetchWithTimeout(API_URL, TIMEOUT_MS);
        if (!response.ok) {
          throw new Error(`Server returned HTTP ${response.status}`);
        }
        const rawData: unknown = await response.json();
        const data = validateAndNormalizeApiResponse(rawData);

        // Save validated data to cache
        setCachedApiResponse(data);
        return data;
      } catch (err: unknown) {
        lastError = err;
        if (attempt < retries) {
          // Wait 1.5s before retry
          await new Promise(r => setTimeout(r, 1500));
        }
      }
    }

    // If network or payload validation failed, try to fallback to cached response (including stale cache)
    const cached = getCachedApiResponse(true);
    if (cached && Array.isArray(cached.products) && (cached.products.length > 0 || (cached.hero?.length ?? 0) > 0)) {
      console.warn('API request failed, falling back to cached response');
      return cached;
    }

    throw lastError instanceof Error ? lastError : new Error('Failed to fetch deals from server');
  })().finally(() => {
    inFlightDealsRequest = null;
  });

  inFlightDealsRequest = request;
  return request;
}
