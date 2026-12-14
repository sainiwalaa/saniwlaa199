import { Product } from '../types/deals';
import { getParsedPrice, getStableId, normalizeMarket } from './productUtils';

export interface ParsedSearchQuery {
  raw: string;
  textTokens: string[];
  minPrice: number | null;
  maxPrice: number | null;
}

// Bidirectional equivalence groups for spelling variations, English <-> Hinglish <-> Hindi
const SYNONYM_GROUPS: string[][] = [
  ['kurti', 'kurta', 'कुर्ती', 'कुर्ता'],
  ['mug', 'mugs', 'cup', 'cups', 'मग', 'कप'],
  ['tshirt', 't-shirt', 'tshirts', 't-shirts', 'tee', 'tees', 'टीशर्ट', 'टी-शर्ट'],
  ['jaipur', 'jaipuri', 'जयपुर', 'जयपुरी'],
  ['shoes', 'shoe', 'shose', 'footwear', 'sneaker', 'sneakers', 'जूते', 'जूता', 'स्नीकर', 'स्नीकर्स', 'joota', 'joote', 'juta', 'jute'],
  ['sandal', 'sandals', 'slipper', 'slippers', 'चप्पल', 'सैंडल', 'chappal'],
  ['shirt', 'shirts', 'शर्ट', 'कमीज', 'kameez'],
  ['jeans', 'jean', 'denim', 'जींस'],
  ['pant', 'pants', 'trouser', 'trousers', 'पैंट', 'पायजामा'],
  ['saree', 'sarees', 'sari', 'साड़ी', 'साडी', 'sadi'],
  ['dupatta', 'chunni', 'दुपट्टा', 'चुन्नी'],
  ['lehenga', 'lehnga', 'लहंगा'],
  ['fashion', 'clothing', 'clothes', 'apparel', 'wear', 'फैशन', 'कपड़े', 'कपड़ा', 'kapde', 'kapda'],
  ['mobile', 'mobiles', 'phone', 'phones', 'smartphone', 'smartphones', 'मोबाइल', 'फोन', 'स्मार्टफोन'],
  ['watch', 'watches', 'smartwatch', 'smartwatches', 'घड़ी', 'स्मार्टवॉच', 'ghadi'],
  ['earbuds', 'earbud', 'buds', 'earphone', 'earphones', 'headphone', 'headphones', 'ईयरबड्स', 'ईयरफोन', 'हेडफोन'],
  ['lamp', 'lamps', 'light', 'lights', 'लैंप', 'लाइट', 'रोशनी'],
  ['wall', 'दीवार'],
  ['kitchen', 'appliances', 'appliance', 'किचन', 'रसोई', 'बर्तन', 'rasoi', 'bartan'],
  ['toys', 'toy', 'games', 'game', 'खिलौने', 'खिलौना', 'गेम', 'khilone', 'khilauna'],
  ['furniture', 'decor', 'home', 'फर्नीचर', 'सजावट', 'घर', 'ghar'],
  ['grocery', 'groceries', 'daily', 'किराना', 'राशन', 'kirana', 'rashan'],
  ['health', 'wellness', 'हेल्थ', 'सेहत', 'स्वास्थ्य', 'sehat'],
  ['bag', 'bags', 'backpack', 'बैग', 'बस्ता'],
  ['bottle', 'bottles', 'बोतल', 'botal'],
  ['bedsheet', 'bedsheets', 'चद्दर', 'चादर', 'बेडशीट', 'chadar'],
  ['flipkart', 'flipkard', 'फ्लिपकार्ट'],
  ['amazon', 'अमेजन', 'अमेज़न'],
  ['meesho', 'मीशो'],
  ['ajio', 'ajo', 'अजियो'],
  ['myntra', 'मिंत्रा'],
  ['men', 'mens', 'man', 'पुरुष', 'लड़कों', 'mard'],
  ['women', 'womens', 'woman', 'ladies', 'girl', 'girls', 'महिला', 'महिलाओं', 'लड़कियों'],
  ['kids', 'kid', 'child', 'children', 'बच्चों', 'बच्चे'],
  ['cotton', 'कॉटन', 'सूती', 'suti'],
  ['floral', 'flower', 'फूल', 'फ्लोरल'],
  ['black', 'काला', 'काले', 'kaala', 'kala'],
  ['white', 'सफेद', 'safed'],
  ['red', 'लाल', 'laal', 'lal'],
  ['blue', 'नीला', 'neela', 'nila'],
  ['green', 'हरा', 'hara'],
  ['yellow', 'पीला', 'peela', 'pila'],
  ['pink', 'गुलाबी', 'gulabi']
];

const TOKEN_EQUIVALENTS = new Map<string, string[]>();
for (const group of SYNONYM_GROUPS) {
  const uniqueGroup = Array.from(new Set(group.map(t => t.toLowerCase())));
  for (const term of uniqueGroup) {
    const existing = TOKEN_EQUIVALENTS.get(term) || [];
    TOKEN_EQUIVALENTS.set(term, Array.from(new Set([...existing, ...uniqueGroup])));
  }
}

export function normalizeSearchText(text: string): string {
  return text
    .toLowerCase()
    .replace(/['’`]/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

function stripSeparators(text: string): string {
  return text.replace(/[\s\-_./\\|&]+/g, '');
}

export function parseSearchQuery(rawQuery: string): ParsedSearchQuery {
  const trimmed = normalizeSearchText(rawQuery);
  if (!trimmed) {
    return { raw: '', textTokens: [], minPrice: null, maxPrice: null };
  }

  let working = trimmed;
  let minPrice: number | null = null;
  let maxPrice: number | null = null;

  // 1. Price range: "between 300 and 600", "300 to 600", "300-600", "₹300 - ₹600"
  const rangeRegex =
    /(?:\bbetween\s+)?(?:₹|rs\.?|inr)?\s*(\d{2,7})\s*(?:-|to|and|से)\s*(?:₹|rs\.?|inr)?\s*(\d{2,7})(?:\s*(?:rs\.?|inr|rupees?|के\s*बीच|तक))?/gi;
  working = working.replace(rangeRegex, (_, aStr, bStr) => {
    const a = parseInt(aStr, 10);
    const b = parseInt(bStr, 10);
    if (!isNaN(a) && !isNaN(b)) {
      const lo = Math.min(a, b);
      const hi = Math.max(a, b);
      minPrice = minPrice === null ? lo : Math.max(minPrice, lo);
      maxPrice = maxPrice === null ? hi : Math.min(maxPrice, hi);
      return ' ';
    }
    return _;
  });

  // 2. Max price (English): "under 500", "below ₹500", "less than 500", "upto 500", "up to 500", "max 500", "<= 500", "< 500"
  const enMaxRegex =
    /(?:\b(?:under|below|upto|max|within|budget)\b|\bless\s+than\b|\bup\s+to\b|<=|<)\s*(?:₹|rs\.?|inr)?\s*(\d{1,7})(?:\s*(?:rs\.?|inr|rupees?|\/-))?/gi;
  working = working.replace(enMaxRegex, (_, numStr) => {
    const val = parseInt(numStr, 10);
    if (!isNaN(val) && val > 0) {
      maxPrice = maxPrice === null ? val : Math.min(maxPrice, val);
      return ' ';
    }
    return _;
  });

  // 3. Max price (Hindi/Hinglish suffix): "500 ke andar", "500 ke niche", "500 ke neeche", "500 se kam", "500 tak", "500 के अंदर", "500 से कम"
  const hiMaxRegex =
    /(?:₹|rs\.?|inr)?\s*(\d{1,7})\s*(?:rs\.?|inr|rupees?|रुपये|रुपए)?\s*(?:ke\s+(?:andar|ander|niche|neeche)|se\s+kam|tak|only|के\s+(?:अंदर|नीचे)|से\s+कम|तक)(?=\s|$)/gi;
  working = working.replace(hiMaxRegex, (_, numStr) => {
    const val = parseInt(numStr, 10);
    if (!isNaN(val) && val > 0) {
      maxPrice = maxPrice === null ? val : Math.min(maxPrice, val);
      return ' ';
    }
    return _;
  });

  // 4. Min price (English): "above 500", "over 500", "more than 500", "min 500", "starting 500", ">= 500", "> 500"
  const enMinRegex =
    /(?:\b(?:above|over|min|minimum|starting|from)\b|\bmore\s+than\b|>=|>)\s*(?:₹|rs\.?|inr)?\s*(\d{1,7})(?:\s*(?:rs\.?|inr|rupees?|\/-))?/gi;
  working = working.replace(enMinRegex, (_, numStr) => {
    const val = parseInt(numStr, 10);
    if (!isNaN(val) && val >= 0) {
      minPrice = minPrice === null ? val : Math.max(minPrice, val);
      return ' ';
    }
    return _;
  });

  // 5. Min price (Hindi/Hinglish suffix): "500 se upar", "500 se jyada", "500 se zyada", "500 से ऊपर", "500 से ज्यादा"
  const hiMinRegex =
    /(?:₹|rs\.?|inr)?\s*(\d{1,7})\s*(?:rs\.?|inr|rupees?|रुपये|रुपए)?\s*(?:se\s+(?:upar|oopar|jyada|zyada|zyaada)|से\s+(?:ऊपर|ज्यादा))(?=\s|$)/gi;
  working = working.replace(hiMinRegex, (_, numStr) => {
    const val = parseInt(numStr, 10);
    if (!isNaN(val) && val >= 0) {
      minPrice = minPrice === null ? val : Math.max(minPrice, val);
      return ' ';
    }
    return _;
  });

  // Strip noise words like standalone "rupees", "rs", "₹" left behind after price extraction
  if (minPrice !== null || maxPrice !== null) {
    working = working.replace(/(?:^|\s)(?:₹|rs\.?|inr|rupees?|price|deals?|products?|under|below|above|के|में|वाला|वाले)(?=\s|$)/gi, ' ');
  }

  // Handle multi-word phrases like "t shirt" -> keep individual tokens and handle compound matching
  const rawTokens = working
    .replace(/[|,>+!?;:()[\]{}]+/g, ' ')
    .split(/\s+/)
    .map(t => t.trim())
    .filter(Boolean);

  // Merge adjacent "t" + "shirt" -> "tshirt" for seamless matching
  const mergedTokens: string[] = [];
  for (let i = 0; i < rawTokens.length; i++) {
    const curr = rawTokens[i];
    const next = rawTokens[i + 1];
    if (curr === 't' && (next === 'shirt' || next === 'shirts')) {
      mergedTokens.push(next === 'shirts' ? 'tshirts' : 'tshirt');
      i++;
    } else if ((curr === 'टी' || curr === 't') && next === 'शर्ट') {
      mergedTokens.push('टीशर्ट');
      i++;
    } else {
      mergedTokens.push(curr);
    }
  }

  return {
    raw: trimmed,
    textTokens: mergedTokens,
    minPrice,
    maxPrice
  };
}

export function getTokenVariants(token: string): string[] {
  const lower = token.toLowerCase();
  const variants = new Set<string>([lower]);

  const mapped = TOKEN_EQUIVALENTS.get(lower);
  if (mapped) {
    mapped.forEach(m => variants.add(m));
  }

  // Handle simple plural / hyphen variations safely (words >= 4 chars)
  const compact = stripSeparators(lower);
  if (compact && compact !== lower) {
    variants.add(compact);
    const compactMapped = TOKEN_EQUIVALENTS.get(compact);
    if (compactMapped) {
      compactMapped.forEach(m => variants.add(m));
    }
  }

  if (lower.length >= 4 && lower.endsWith('s') && !lower.endsWith('ss')) {
    const singular = lower.slice(0, -1);
    variants.add(singular);
    const singularMapped = TOKEN_EQUIVALENTS.get(singular);
    if (singularMapped) {
      singularMapped.forEach(m => variants.add(m));
    }
  }

  return Array.from(variants);
}

export interface ProductSearchIndex {
  name: string;
  keywords: string;
  desc: string;
  cat: string;
  market: string;
  badge: string;
  idText: string;
  compactAll: string;
}

export function buildProductSearchIndex(product: Product, index: number): ProductSearchIndex {
  const name = normalizeSearchText(product.NAME || '');
  const keywords = normalizeSearchText(product.KEYWORDS || '');
  const desc = normalizeSearchText(product.DESCRIPTION || '');
  const cat = normalizeSearchText(product.CATEGORY || '');
  const rawMarket = normalizeSearchText(product.MARKET || '');
  const normMarket = normalizeSearchText(normalizeMarket(product.MARKET));
  const market = `${rawMarket} ${normMarket}`.trim();
  const badge = normalizeSearchText(product.BADGE || '');
  const stableId = getStableId(product, index).toLowerCase();
  const rowId =
    product._ROW !== undefined && product._ROW !== null
      ? String(product._ROW)
      : stableId.split('_')[0] || '';
  const idText = `${stableId} ${rowId}`.trim();
  const compactAll = stripSeparators(`${name} ${keywords} ${cat} ${market} ${badge}`);

  return {
    name,
    keywords,
    desc,
    cat,
    market,
    badge,
    idText,
    compactAll
  };
}

const WORD_BOUNDARY_REGEX_CACHE = new Map<string, RegExp>();

function escapeRegExp(str: string): string {
  return str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function getWordBoundaryRegex(term: string): RegExp {
  let re = WORD_BOUNDARY_REGEX_CACHE.get(term);
  if (!re) {
    re = new RegExp(`(?:^|[^a-z0-9])${escapeRegExp(term)}(?:$|[^a-z0-9])`, 'i');
    WORD_BOUNDARY_REGEX_CACHE.set(term, re);
  }
  return re;
}

function needsWordBoundaryMatch(variant: string, originalToken: string): boolean {
  if (variant === 'tee' || variant === 'tees') return true;
  if (variant !== originalToken && /^[a-z0-9]+$/.test(variant) && variant.length <= 4) {
    return true;
  }
  return false;
}

export function fieldMatchesVariant(
  fieldText: string,
  variant: string,
  originalToken: string
): boolean {
  if (!fieldText) return false;
  if (needsWordBoundaryMatch(variant, originalToken)) {
    return getWordBoundaryRegex(variant).test(fieldText);
  }
  return fieldText.includes(variant);
}

export function matchesParsedSearch(
  product: Product,
  productIndex: number,
  parsed: ParsedSearchQuery,
  searchIdx?: ProductSearchIndex
): boolean {
  // 1. Price constraints (if specified, product MUST have a valid numeric price)
  if (parsed.minPrice !== null || parsed.maxPrice !== null) {
    const price = getParsedPrice(product);
    if (price === null || price <= 0) return false;
    if (parsed.minPrice !== null && price < parsed.minPrice) return false;
    if (parsed.maxPrice !== null && price > parsed.maxPrice) return false;
  }

  // 2. Text token constraints
  if (parsed.textTokens.length === 0) {
    return true;
  }

  const idx = searchIdx || buildProductSearchIndex(product, productIndex);

  return parsed.textTokens.every(token => {
    const originalLower = token.toLowerCase();
    const variants = getTokenVariants(token);
    return variants.some(v => {
      const compactV = stripSeparators(v);
      const allowCompact = !needsWordBoundaryMatch(v, originalLower) && compactV.length >= 4;
      return (
        fieldMatchesVariant(idx.name, v, originalLower) ||
        fieldMatchesVariant(idx.keywords, v, originalLower) ||
        fieldMatchesVariant(idx.cat, v, originalLower) ||
        fieldMatchesVariant(idx.market, v, originalLower) ||
        fieldMatchesVariant(idx.desc, v, originalLower) ||
        fieldMatchesVariant(idx.badge, v, originalLower) ||
        fieldMatchesVariant(idx.idText, v, originalLower) ||
        (allowCompact && idx.compactAll.includes(compactV))
      );
    });
  });
}
