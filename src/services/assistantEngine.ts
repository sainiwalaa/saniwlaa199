import {
  AssistantArticleItem,
  AssistantDealFilterAction,
  AssistantIntent,
  AssistantMessage,
  AssistantOfficialLink,
  AssistantPendingNotice,
  AssistantProductItem
} from '../types/assistant';
import { BlogArticle, SarkariPendingItem } from '../types/blog';
import { Product, SortOption } from '../types/deals';
import { filterAndRankProducts } from './rankingService';
import {
  formatMrp,
  formatPrice,
  getCategories,
  getDiscountPercentage,
  getOptionalRating,
  getParsedPrice,
  getStableId,
  hasValidLink,
  isTopPick,
  isVisible,
  normalizeMarket
} from '../utils/productUtils';
import { normalizeSearchText, parseSearchQuery } from '../utils/searchUtils';
import { getProductPath } from '../utils/urlUtils';

const STALE_DAYS_THRESHOLD = 90;
const MAX_PRODUCTS_PER_REPLY = 5;
const MAX_COMPARE_ITEMS = 3;
const MAX_ARTICLES_PER_REPLY = 3;

export const SUGGESTED_QUESTIONS: string[] = [
  'Amazon par shoes dikhao',
  '500 rupaye se kam ke deals',
  'Sabse saste available products',
  'Flipkart mobile deals',
  'Kitchen ke best products',
  'Teen products compare karo',
  'Online earning kaise karein?',
  'DigiLocker kaise use karein?'
];

const MARKET_ALIASES: Array<{ market: string; patterns: string[] }> = [
  { market: 'Amazon', patterns: ['amazon', 'amazn', 'अमेजन', 'अमेज़न'] },
  { market: 'Flipkart', patterns: ['flipkart', 'flipkard', 'flipcart', 'फ्लिपकार्ट'] },
  { market: 'Meesho', patterns: ['meesho', 'mesho', 'मीशो'] },
  { market: 'AJIO', patterns: ['ajio', 'ajo', 'अजियो'] },
  { market: 'Myntra', patterns: ['myntra', 'मिंत्रा'] }
];

const GREETING_RE = /^(hi|hello|hey|namaste|namaskar|hlo|hii+|hola|good\s*(morning|afternoon|evening)|नमस्ते|हेलो|हाय)\b/i;

const HELP_RE = /\b(help|madad|kya\s+kar\s+sakte|how\s+to\s+use|features?|options?|kya\s+puch|commands?)\b|मदद|क्या कर सकते/i;

const CURRENT_PRODUCT_RE =
  /\b(is|iss|this|current|ye|yeh)\s+(product|item|deal|chiz|cheez)\b|\b(iska|iski|iske)\s+(price|rate|kimat|discount|rating|mrp|link|details?|info|baar?e|bare)\b|\bprice\s+kya\s+hai\b|\bkimat\s+kya\s+hai\b|इस प्रोडक्ट|इसका प्राइस|इसकी कीमत|इसकी रेटिंग/i;

const COMPARE_RE =
  /\b(compare|comparison|tulna|versus|vs|difference\s+between|fark|behtar\s+kaun)\b|तुलना|कंपेयर|फर्क/i;

const SARKARI_KEYWORDS = [
  'sarkari', 'सरकारी', 'digilocker', 'डिजिलॉकर', 'aadhaar', 'aadhar', 'आधार',
  'pan', 'पैन', 'passport', 'पासपोर्ट', 'voter', 'वोटर', 'epic', 'ration', 'राशन',
  'pm-kisan', 'pm kisan', 'kisan', 'किसान', 'yojana', 'योजना', 'scholarship',
  'छात्रवृत्ति', 'nsp', 'awas', 'आवास', 'ujjwala', 'उज्ज्वला', 'ayushman', 'आयुष्मान',
  'abha', 'आभा', 'apaar', 'अपार', 'eshram', 'e-shram', 'epfo', 'pf', 'uan',
  'bhulekh', 'भूलेख', 'nrega', 'नरेगा', 'driving', 'licence', 'license', 'parivahan',
  'sso', 'jan aadhaar', 'emitra', 'e-mitra', 'umang', 'birth certificate', 'crs',
  'sauchalay', 'surya ghar', 'vishwakarma', 'mudra', 'sukanya', 'matru vandana',
  'sanchar saathi', 'sim check', 'lpg', 'gas subsidy', 'farmer', 'agristack',
  'fasal bima', 'govt', 'government', 'portal', 'pension', 'nsap', 'job card'
];

const BLOG_TECH_KEYWORDS = [
  'online earning', 'earning', 'earn', 'affiliate', 'amazon associates', 'paisa',
  'paise', 'income', 'kamaye', 'kamai', 'कमाई', 'कमाए', 'कैसे कमाएं', 'naukri',
  'job', 'career', 'rpsc', 'rssb', 'ncs', 'course', 'swayam', 'skill india',
  'digital skill', 'digital marketing', 'computer', 'blog', 'guide', 'article',
  'kaise banaye', 'kaise use', 'kaise kare', 'kaise karein', 'apply', 'status check',
  'registration', 'download', 'ekyc', 'kyc', 'online', 'tutorial', 'seekhein'
];

const DEAL_KEYWORDS = [
  'deal', 'deals', 'offer', 'offers', 'product', 'products', 'buy', 'shop', 'shopping',
  'price', 'rate', 'mrp', 'discount', 'off', 'sale', 'cheap', 'cheapest', 'saste',
  'sasta', 'budget', 'under', 'below', 'above', 'mehenga', 'expensive', 'rating',
  'top pick', 'trending', 'dikhao', 'batao', 'chahiye', 'compare', 'shoes', 'shoe',
  'kurti', 'kurta', 'saree', 'shirt', 'tshirt', 'jeans', 'mobile', 'phone',
  'watch', 'earbuds', 'headphone', 'kitchen', 'lamp', 'decor', 'furniture', 'toy',
  'toys', 'bag', 'bottle', 'bedsheet', 'sandal', 'slipper', 'fashion', 'electronics',
  'grocery', 'amazon', 'flipkart', 'flipkard', 'meesho', 'ajio', 'ajo', 'myntra',
  'जूते', 'कुर्ती', 'साड़ी', 'मोबाइल', 'घड़ी', 'किचन', 'रसोई', 'सस्ता', 'सस्ते', 'डील'
];

const NOISE_WORDS = new Set([
  'par', 'pe', 'per', 'me', 'mein', 'ke', 'ka', 'ki', 'ko', 'se', 'hai', 'hain',
  'kya', 'kaun', 'dikhao', 'dikha', 'dikhaiye', 'batao', 'bataiye', 'chahiye',
  'show', 'me', 'find', 'search', 'give', 'list', 'please', 'pls', 'plz', 'best',
  'good', 'top', 'available', 'latest', 'trending', 'all', 'some', 'any', 'for',
  'on', 'in', 'with', 'from', 'the', 'a', 'an', 'of', 'and', 'or', 'deals', 'deal',
  'products', 'product', 'items', 'item', 'offers', 'offer', 'options', 'option',
  'rupaye', 'rupee', 'rupees', 'rs', 'inr', 'price', 'wala', 'wale', 'wali',
  'sabse', 'zyada', 'jyada', 'bahut', 'badiya', 'accha', 'achha', 'achi', 'compare',
  'karo', 'kardo', 'karna', 'teen', 'do', 'chaar', 'char', 'ek', 'three', 'two',
  'दिखाओ', 'बताओ', 'चाहिए', 'के', 'का', 'की', 'में', 'पर', 'से', 'सबसे', 'अच्छे',
  'अच्छा', 'बेस्ट', 'डील', 'डील्स', 'प्रोडक्ट', 'प्रोडक्ट्स', 'करो', 'तुलना'
]);

const DEAL_STRIP_WORDS = new Set([
  'saste', 'sasta', 'sasti', 'cheapest', 'cheap', 'lowest', 'low', 'high', 'mehenga', 'mehenge',
  'mehengi', 'expensive', 'premium', 'highest', 'discount', 'discounts', 'chhoot', 'off',
  'rating', 'ratings', 'rated', 'star', 'stars', 'kam', 'upar', 'oopar', 'andar', 'neeche',
  'niche', 'beech', 'bich', 'tak', 'adhik', 'less', 'more', 'above', 'below', 'under', 'upto',
  'between', 'min', 'max', 'rupaya', 'rupaye', 'rupee', 'rupees', 'rs', 'inr', 'to', 'range',
  'सस्ता', 'सस्ते', 'सस्ती', 'महंगा', 'महंगे', 'डिस्काउंट', 'छूट', 'रेटिंग',
  'रुपये', 'रुपए', 'रु', 'कम', 'अंदर', 'नीचे', 'तक', 'ज्यादा', 'ऊपर', 'बीच', 'अधिक'
]);

const KNOWLEDGE_NOISE_WORDS = new Set([
  ...NOISE_WORDS,
  'kaise', 'use', 'karen', 'karein', 'kare', 'banaye', 'banayein', 'how', 'to',
  'about', 'guide', 'help', 'info', 'information', 'details', 'detail', 'kahan',
  'कैसे', 'करें', 'बनाएं', 'बनाएँ', 'इस्तेमाल', 'जानकारी', 'गाइड'
]);

const HINGLISH_QUERY_SYNONYMS: Record<string, string[]> = {
  earning: ['earning', 'earn', 'affiliate', 'income', 'कमाई', 'कमाए', 'पैसे'],
  earn: ['earning', 'earn', 'affiliate', 'income', 'कमाई'],
  paisa: ['earning', 'affiliate', 'income', 'कमाई', 'amazon associates'],
  paise: ['earning', 'affiliate', 'income', 'कमाई', 'amazon associates'],
  kamaye: ['earning', 'affiliate', 'income', 'कमाई'],
  kamai: ['earning', 'affiliate', 'income', 'कमाई'],
  affiliate: ['affiliate', 'associates', 'commission', 'कमाई'],
  digilocker: ['digilocker', 'डिजिलॉकर'],
  aadhaar: ['aadhaar', 'aadhar', 'आधार', 'uidai'],
  aadhar: ['aadhaar', 'aadhar', 'आधार', 'uidai'],
  pan: ['pan', 'पैन', 'nsdl', 'uti', 'income tax'],
  passport: ['passport', 'पासपोर्ट', 'psk'],
  voter: ['voter', 'वोटर', 'epic', 'election'],
  ration: ['ration', 'राशन', 'nfsa', 'mera ration'],
  kisan: ['kisan', 'किसान', 'pm-kisan', 'agristack'],
  scholarship: ['scholarship', 'छात्रवृत्ति', 'nsp', 'otr'],
  awas: ['awas', 'आवास', 'pmay'],
  ayushman: ['ayushman', 'आयुष्मान', 'golden card', 'abha'],
  eshram: ['eshram', 'e-shram', 'ई-श्रम'],
  epfo: ['epfo', 'pf', 'uan', 'pension'],
  bhulekh: ['bhulekh', 'भूलेख', 'land', 'khata'],
  licence: ['licence', 'license', 'driving', 'parivahan', 'dl'],
  license: ['licence', 'license', 'driving', 'parivahan', 'dl'],
  naukri: ['naukri', 'job', 'career', 'rpsc', 'rssb', 'ncs', 'भर्ती'],
  job: ['job', 'career', 'naukri', 'rpsc', 'rssb', 'ncs', 'भर्ती'],
  course: ['course', 'swayam', 'skill india', 'शिक्षा', 'डिजिटल'],
  sso: ['sso', 'rajasthan', 'emitra', 'e-mitra']
};

const HINDI_DIGIT_MAP: Record<string, string> = {
  '०': '0', '१': '1', '२': '2', '३': '3', '४': '4',
  '५': '5', '६': '6', '७': '7', '८': '8', '९': '9'
};

const DEAL_DISCLAIMER =
  'Note: Prices, discounts, and stock can change anytime. Please verify on the store before ordering.';
const SARKARI_DISCLAIMER =
  'Note: Fees, eligibility, and deadlines change. Always confirm on the official .gov.in / .nic.in portal before applying.';

interface KnowledgeCache {
  articles: BlogArticle[];
  categoryTitles: Record<string, string>;
  pendingItems: SarkariPendingItem[];
}

let knowledgeCachePromise: Promise<KnowledgeCache> | null = null;

async function loadKnowledgeData(): Promise<KnowledgeCache> {
  if (!knowledgeCachePromise) {
    knowledgeCachePromise = (async () => {
      const [blogMod, sarkariMod] = await Promise.all([
        import('../data/blogData'),
        import('../data/sarkari/sarkariCatalog')
      ]);
      const categoryTitles: Record<string, string> = {};
      for (const cat of blogMod.BLOG_CATEGORIES) {
        categoryTitles[cat.id] = cat.shortTitle || cat.title;
      }
      const seen = new Set<string>();
      const combined: BlogArticle[] = [];
      for (const art of [...blogMod.BLOG_ARTICLES, ...blogMod.SARKARI_ARTICLES]) {
        if (!seen.has(art.slug)) {
          seen.add(art.slug);
          combined.push(art);
        }
      }
      return {
        articles: combined,
        categoryTitles,
        pendingItems: sarkariMod.SARKARI_PENDING_ITEMS
      };
    })().catch((err) => {
      knowledgeCachePromise = null;
      throw err;
    });
  }
  return knowledgeCachePromise;
}

function normalizeQueryWithDigits(raw: string): string {
  const withAsciiDigits = raw.replace(/[०-९]/g, ch => HINDI_DIGIT_MAP[ch] || ch);
  return normalizeSearchText(withAsciiDigits);
}

function detectMarketplace(normalized: string): { market: string; cleaned: string } {
  for (const entry of MARKET_ALIASES) {
    for (const pat of entry.patterns) {
      const escaped = pat.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      const re = new RegExp(`(^|\\s)${escaped}(?=\\s|$)`, 'gi');
      if (re.test(normalized)) {
        const cleaned = normalized.replace(re, ' ').replace(/\s+/g, ' ').trim();
        return { market: entry.market, cleaned };
      }
    }
  }
  return { market: 'All', cleaned: normalized };
}

function detectSortOption(normalized: string): SortOption {
  if (/\b(cheapest|lowest\s+price|low\s+to\s+high|price\s+low|sabse\s+sast[aei]|sast[aei])\b|सबसे सस्त|सस्ता|सस्ते|कम कीमत/i.test(normalized)) {
    return 'price-low';
  }
  if (/\b(expensive|highest\s+price|high\s+to\s+low|price\s+high|meheng[aei]|premium)\b|महंगा|महंगे|ज्यादा कीमत/i.test(normalized)) {
    return 'price-high';
  }
  if (/\b(max\s+discount|highest\s+discount|best\s+discount|biggest\s+discount|zyada\s+off|jyada\s+off|discount|chhoot)\b|डिस्काउंट|छूट/i.test(normalized)) {
    return 'discount-high';
  }
  if (/\b(top\s+rated|best\s+rated|highest\s+rated|rating|stars?)\b|रेटिंग/i.test(normalized)) {
    return 'rating-high';
  }
  return 'smart';
}

function detectCompareCount(normalized: string): number {
  if (/\b(2|two|do)\b|दो/i.test(normalized)) return 2;
  return MAX_COMPARE_ITEMS;
}

function parsePriceBoundsForAssistant(normalized: string): {
  minPrice: number | null;
  maxPrice: number | null;
  cleanedText: string;
} {
  const baseParsed = parseSearchQuery(normalized);
  let minPrice = baseParsed.minPrice;
  let maxPrice = baseParsed.maxPrice;
  let cleaned = normalized.replace(/,/g, '');

  const unit = '(?:rupaye|rupaya|rupee|rupees|rs\\.?|inr|₹|रुपये|रुपए|रु\\.?)';

  // Range: "300 se 800 ke beech", "300 to 800"
  const rangeRe = new RegExp(
    `(?:between\\s+)?(\\d{2,7})\\s*${unit}?\\s*(?:se|to|-|and|से)\\s*(\\d{2,7})\\s*${unit}?(?:\\s*(?:ke\\s+)?(?:beech|bich|के\\s+बीच))?`,
    'i'
  );
  const rangeMatch = cleaned.match(rangeRe);
  if (rangeMatch && minPrice === null && maxPrice === null) {
    const a = Number(rangeMatch[1]);
    const b = Number(rangeMatch[2]);
    if (Number.isFinite(a) && Number.isFinite(b) && a > 0 && b > 0) {
      minPrice = Math.min(a, b);
      maxPrice = Math.max(a, b);
      cleaned = cleaned.replace(rangeMatch[0], ' ');
    }
  }

  // Max price: "500 rupaye se kam", "500 ke andar", "500 tak", "under 500"
  const maxSuffixRe = new RegExp(
    `(\\d{2,7})\\s*${unit}?\\s*(?:se|ke|से|के)?\\s*(?:kam|neeche|niche|andar|tak|less|below|under|कम|नीचे|अंदर|तक)(?=\\s|[?,!.।]|$)`,
    'i'
  );
  const maxSuffixMatch = cleaned.match(maxSuffixRe);
  if (maxSuffixMatch && maxPrice === null) {
    const val = Number(maxSuffixMatch[1]);
    if (Number.isFinite(val) && val > 0) {
      maxPrice = val;
      cleaned = cleaned.replace(maxSuffixMatch[0], ' ');
    }
  }

  // Min price: "1000 rupaye se upar", "1000 se zyada", "above 1000"
  const minSuffixRe = new RegExp(
    `(\\d{2,7})\\s*${unit}?\\s*(?:se|ke|से|के)?\\s*(?:upar|oopar|zyada|jyada|adhik|above|more|ऊपर|ज्यादा|अधिक)(?=\\s|[?,!.।]|$)`,
    'i'
  );
  const minSuffixMatch = cleaned.match(minSuffixRe);
  if (minSuffixMatch && minPrice === null) {
    const val = Number(minSuffixMatch[1]);
    if (Number.isFinite(val) && val > 0) {
      minPrice = val;
      cleaned = cleaned.replace(minSuffixMatch[0], ' ');
    }
  }

  // Prefix forms: "under 500", "below rs 500", "above 1000"
  const maxPrefixRe = new RegExp(
    `(?:under|below|upto|up\\s+to|max|maximum|less\\s+than)\\s*${unit}?\\s*(\\d{2,7})`,
    'i'
  );
  const maxPrefixMatch = cleaned.match(maxPrefixRe);
  if (maxPrefixMatch) {
    if (maxPrice === null) {
      const val = Number(maxPrefixMatch[1]);
      if (Number.isFinite(val) && val > 0) maxPrice = val;
    }
    cleaned = cleaned.replace(maxPrefixMatch[0], ' ');
  }

  const minPrefixRe = new RegExp(
    `(?:above|over|min|minimum|more\\s+than)\\s*${unit}?\\s*(\\d{2,7})`,
    'i'
  );
  const minPrefixMatch = cleaned.match(minPrefixRe);
  if (minPrefixMatch) {
    if (minPrice === null) {
      const val = Number(minPrefixMatch[1]);
      if (Number.isFinite(val) && val > 0) minPrice = val;
    }
    cleaned = cleaned.replace(minPrefixMatch[0], ' ');
  }

  return {
    minPrice,
    maxPrice,
    cleanedText: cleaned.replace(/\s+/g, ' ').trim()
  };
}

function buildPriceClause(minPrice: number | null, maxPrice: number | null): string {
  if (minPrice !== null && maxPrice !== null) {
    return ` between ₹${minPrice.toLocaleString('en-IN')} and ₹${maxPrice.toLocaleString('en-IN')}`;
  }
  if (maxPrice !== null) {
    return ` under ₹${maxPrice.toLocaleString('en-IN')}`;
  }
  if (minPrice !== null) {
    return ` above ₹${minPrice.toLocaleString('en-IN')}`;
  }
  return '';
}

function mapProductToItem(
  product: Product,
  productIndexMap: Map<Product, number>
): AssistantProductItem {
  const index = productIndexMap.get(product) ?? product._ROW ?? 0;
  const rating = getOptionalRating(product);
  const validLink = hasValidLink(product.LINK);
  return {
    id: getStableId(product, index),
    product,
    index,
    name: (product.NAME || 'Untitled Deal').trim(),
    market: normalizeMarket(product.MARKET),
    priceText: formatPrice(product),
    mrpText: formatMrp(product),
    discountPercent: getDiscountPercentage(product),
    ratingText: rating !== null ? rating.toFixed(1) : null,
    image: product.IMAGE && product.IMAGE.trim() ? product.IMAGE.trim() : null,
    link: validLink ? product.LINK!.trim() : null,
    isTop: isTopPick(product),
    categories: getCategories(product),
    productPath: getProductPath(product, index)
  };
}

function isDateStale(isoDate: string): boolean {
  const parsed = Date.parse(isoDate);
  if (Number.isNaN(parsed)) return false;
  const ageDays = (Date.now() - parsed) / (1000 * 60 * 60 * 24);
  return ageDays > STALE_DAYS_THRESHOLD;
}

function mapArticleToItem(
  article: BlogArticle,
  categoryTitles: Record<string, string>
): AssistantArticleItem {
  const isSarkari =
    article.categoryId === 'sarkari-kaam' ||
    article.categoryId === 'government-portals-services';
  const officialLinks: AssistantOfficialLink[] = (article.officialLinks || [])
    .slice(0, 3)
    .map(l => ({
      label: l.label,
      url: l.url,
      isGovernment: l.platformType === 'government',
      platformLabel:
        l.platformType === 'government'
          ? 'आधिकारिक सरकारी पोर्टल'
          : l.platformType === 'educational'
            ? 'Educational Portal'
            : l.platformType === 'affiliate'
              ? 'Affiliate Program'
              : 'Info Portal'
    }));

  const hasGovLink = officialLinks.some(l => l.isGovernment);
  const summaryRaw = article.seoDescription || article.introduction || '';
  const summary = summaryRaw.length > 160 ? `${summaryRaw.slice(0, 157).trim()}…` : summaryRaw;

  return {
    slug: article.slug,
    title: article.title,
    summary,
    categoryTitle: categoryTitles[article.categoryId] || 'Knowledge Guide',
    updatedAt: article.updatedAt || article.publishedAt || '',
    isStale: isDateStale(article.updatedAt || article.publishedAt || ''),
    isSarkari,
    trustKind: hasGovLink ? 'official-gov' : 'site-guide',
    feesAndDeadlines: article.feesAndDeadlines,
    officialLinks
  };
}

function classifyIntent(normalized: string, hasSelectedProduct: boolean): AssistantIntent {
  if (!normalized) return 'help';
  if (GREETING_RE.test(normalized) && normalized.split(/\s+/).length <= 3) return 'greeting';
  if (HELP_RE.test(normalized)) return 'help';
  if (CURRENT_PRODUCT_RE.test(normalized)) return 'current-product';
  if (COMPARE_RE.test(normalized)) return 'compare';

  const hasSarkari = SARKARI_KEYWORDS.some(kw => normalized.includes(kw));
  const hasBlogTech = BLOG_TECH_KEYWORDS.some(kw => normalized.includes(kw));
  const hasDeal = DEAL_KEYWORDS.some(kw => normalized.includes(kw)) || /\d{2,7}/.test(normalized);

  if (hasSarkari && !/\b(amazon|flipkart|meesho|ajio|shoes|kurti|saree)\b/i.test(normalized)) {
    return 'sarkari';
  }
  if (hasBlogTech && !hasDeal) {
    return 'blog-tech';
  }
  if (hasDeal || (hasSelectedProduct && /\b(price|rate|discount|rating|mrp)\b/i.test(normalized))) {
    return 'deals';
  }
  if (hasBlogTech) return 'blog-tech';
  if (hasSarkari) return 'sarkari';
  return 'unknown';
}

function stripNoiseForDeals(text: string): string {
  const tokens = text
    .replace(/[?,!.।]+/g, ' ')
    .split(/\s+/)
    .map(t => t.trim())
    .filter(t => t && !NOISE_WORDS.has(t));
  return tokens.join(' ');
}

function buildKnowledgeTokens(normalized: string): {
  exactTokens: string[];
  synonymTokens: string[];
} {
  const base = normalized
    .replace(/[?,!.।:;()[\]{}]+/g, ' ')
    .split(/\s+/)
    .map(t => t.trim())
    .filter(t => t.length >= 2 && !KNOWLEDGE_NOISE_WORDS.has(t));

  const exactSet = new Set<string>(base);
  const synSet = new Set<string>();
  for (const tok of base) {
    const syns = HINGLISH_QUERY_SYNONYMS[tok];
    if (syns) {
      for (const s of syns) {
        const lower = s.toLowerCase();
        if (!exactSet.has(lower)) {
          synSet.add(lower);
        }
      }
    }
  }
  return {
    exactTokens: Array.from(exactSet),
    synonymTokens: Array.from(synSet)
  };
}

function searchKnowledge(
  cache: KnowledgeCache,
  normalized: string
): { articles: AssistantArticleItem[]; pendingItems: AssistantPendingNotice[] } {
  const { exactTokens, synonymTokens } = buildKnowledgeTokens(normalized);
  const allTokens = [...exactTokens, ...synonymTokens];
  if (allTokens.length === 0) {
    return { articles: [], pendingItems: [] };
  }

  const scoreTokens = (
    tokens: string[],
    weight: number,
    titleLower: string,
    slugLower: string,
    keywordsLower: string,
    descLower: string,
    headingsLower: string,
    faqsLower: string
  ) => {
    let s = 0;
    for (const tok of tokens) {
      if (titleLower.includes(tok)) s += 30 * weight;
      if (slugLower.includes(tok)) s += 25 * weight;
      if (keywordsLower.includes(tok)) s += 20 * weight;
      if (descLower.includes(tok)) s += 10 * weight;
      if (headingsLower.includes(tok)) s += 8 * weight;
      if (faqsLower.includes(tok)) s += 6 * weight;
    }
    return s;
  };

  const scoredArticles = cache.articles
    .map((article) => {
      const titleLower = article.title.toLowerCase();
      const slugLower = article.slug.replace(/-/g, ' ').toLowerCase();
      const keywordsLower = (article.keywords || []).join(' ').toLowerCase();
      const descLower = `${article.seoDescription} ${article.introduction}`.toLowerCase();
      const headingsLower = (article.sections || []).map(s => s.heading).join(' ').toLowerCase();
      const faqsLower = (article.faqs || []).map(f => `${f.question} ${f.answer}`).join(' ').toLowerCase();

      const score =
        scoreTokens(exactTokens, 1.0, titleLower, slugLower, keywordsLower, descLower, headingsLower, faqsLower) +
        scoreTokens(synonymTokens, 0.35, titleLower, slugLower, keywordsLower, descLower, headingsLower, faqsLower);
      return { article, score };
    })
    .filter(item => item.score >= 16)
    .sort((a, b) => b.score - a.score)
    .slice(0, MAX_ARTICLES_PER_REPLY)
    .map(item => mapArticleToItem(item.article, cache.categoryTitles));

  const pendingItems: AssistantPendingNotice[] = cache.pendingItems
    .filter(item => {
      const hay = `${item.title} ${item.reason}`.toLowerCase();
      return allTokens.some(tok => tok.length >= 3 && hay.includes(tok));
    })
    .slice(0, 2)
    .map(item => ({ id: item.id, title: item.title, reason: item.reason }));

  return { articles: scoredArticles, pendingItems };
}

function makeAssistantMessage(
  partial: Omit<AssistantMessage, 'id' | 'role' | 'timestamp'>
): AssistantMessage {
  return {
    id: `asst_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
    role: 'assistant',
    timestamp: Date.now(),
    ...partial
  };
}

export function createWelcomeMessage(): AssistantMessage {
  return makeAssistantMessage({
    intent: 'greeting',
    text:
      'Namaste! Main SAINIWALAA AI hoon. Aap Hindi, Hinglish ya English mein deals, price comparison, Sarkari Kaam guides (DigiLocker, Aadhaar, PM-KISAN), ya online earning guides pooch sakte hain.',
    quickReplies: SUGGESTED_QUESTIONS.slice(0, 4)
  });
}

export interface ProcessQueryInput {
  rawQuery: string;
  products: Product[];
  productIndexMap: Map<Product, number>;
  selectedProduct: Product | null;
  selectedProductIndex: number;
}

export async function processAssistantQuery(
  input: ProcessQueryInput
): Promise<AssistantMessage> {
  const { rawQuery, products, productIndexMap, selectedProduct, selectedProductIndex } = input;
  const trimmed = rawQuery.trim();
  const normalized = normalizeQueryWithDigits(trimmed);
  const intent = classifyIntent(normalized, Boolean(selectedProduct));

  if (!trimmed) {
    return makeAssistantMessage({
      intent: 'help',
      text: 'Kripya apna sawal likhein — jaise "Amazon par shoes dikhao", "500 rupaye se kam ke deals", ya "DigiLocker kaise use karein?".',
      quickReplies: SUGGESTED_QUESTIONS.slice(0, 4)
    });
  }

  if (intent === 'greeting') {
    return createWelcomeMessage();
  }

  if (intent === 'help') {
    return makeAssistantMessage({
      intent: 'help',
      text:
        'Aap mujhse ye sab pooch sakte hain:\n' +
        '• Deals search: "Amazon par shoes dikhao", "Flipkart mobile deals"\n' +
        '• Price filter: "500 rupaye se kam ke deals", "Sabse saste available products"\n' +
        '• Compare: "Teen products compare karo"\n' +
        '• Current product: "Is product ka price kya hai?" (deal kholne ke baad)\n' +
        '• Guides: "Online earning kaise karein?", "DigiLocker kaise use karein?"\n\n' +
        'Privacy note: Kripya Aadhaar, PAN, OTP ya bank details yahan na likhein.',
      quickReplies: SUGGESTED_QUESTIONS.slice(0, 4)
    });
  }

  // 1. Current open product details
  if (intent === 'current-product') {
    if (!selectedProduct) {
      return makeAssistantMessage({
        intent: 'current-product',
        text: 'Abhi koi product khula hua nahi hai. Kisi bhi product card par click karke uska detail modal kholein, phir poochhein "Is product ka price kya hai?" — ya seedhe product ka naam likh kar search karein.',
        isEmptyResult: true,
        quickReplies: ['Sabse saste available products', 'Amazon par shoes dikhao']
      });
    }
    const item = mapProductToItem(selectedProduct, productIndexMap);
    const lines = [
      `${item.name} (${item.market}):`,
      `• Price: ${item.priceText}`,
      item.mrpText ? `• MRP: ${item.mrpText}` : '• MRP: Not listed',
      item.discountPercent > 0 ? `• Discount: ${item.discountPercent}% OFF` : '• Discount: Not listed',
      item.ratingText ? `• Rating: ${item.ratingText} / 5` : '• Rating: Not listed'
    ];
    return makeAssistantMessage({
      intent: 'current-product',
      text: lines.join('\n'),
      products: [
        {
          ...item,
          index: selectedProductIndex
        }
      ],
      disclaimer: DEAL_DISCLAIMER
    });
  }

  // 2. Compare up to 3 products
  if (intent === 'compare') {
    const compareCount = detectCompareCount(normalized);
    const visibleProducts = products.filter(isVisible);
    if (visibleProducts.length === 0) {
      return makeAssistantMessage({
        intent: 'compare',
        text: 'Compare karne ke liye abhi deals data loaded nahi hai. Kripya thodi der baad dobara try karein.',
        isEmptyResult: true
      });
    }

    const { market, cleaned } = detectMarketplace(normalized);
    const parsedBounds = parsePriceBoundsForAssistant(cleaned);
    const topicText = stripNoiseForDeals(parsedBounds.cleanedText)
      .split(/\s+/)
      .filter(t => t && !DEAL_STRIP_WORDS.has(t) && !/^\d+$/.test(t))
      .join(' ')
      .trim();

    const priceParts: string[] = [];
    if (parsedBounds.minPrice !== null) priceParts.push(`above ${parsedBounds.minPrice}`);
    if (parsedBounds.maxPrice !== null) priceParts.push(`under ${parsedBounds.maxPrice}`);
    const queryStr = [topicText, ...priceParts].filter(Boolean).join(' ');

    const ranked = filterAndRankProducts(
      products,
      queryStr,
      'All',
      market,
      detectSortOption(normalized),
      false
    );

    const picked: Product[] = [];
    if (selectedProduct && isVisible(selectedProduct)) {
      picked.push(selectedProduct);
    }
    for (const cand of ranked) {
      if (picked.length >= compareCount) break;
      if (!picked.includes(cand)) picked.push(cand);
    }

    if (picked.length < 2) {
      return makeAssistantMessage({
        intent: 'compare',
        text: 'Is query ke liye compare karne layak kam se kam 2 matching deals nahi mile. Thoda general keyword try karein, jaise "Teen products compare karo".',
        isEmptyResult: true,
        quickReplies: ['Teen products compare karo', 'Sabse saste available products']
      });
    }

    const comparisons = picked.map(p => mapProductToItem(p, productIndexMap));
    const lowestPriced = [...comparisons]
      .filter(c => getParsedPrice(c.product) !== null)
      .sort((a, b) => (getParsedPrice(a.product) ?? Infinity) - (getParsedPrice(b.product) ?? Infinity))[0];

    const summary = lowestPriced
      ? `Yahan ${comparisons.length} available deals ka comparison hai. Listed price ke hisaab se sabse kam price: ${lowestPriced.name} (${lowestPriced.priceText} on ${lowestPriced.market}).`
      : `Yahan ${comparisons.length} available deals ka comparison hai.`;

    return makeAssistantMessage({
      intent: 'compare',
      text: summary,
      comparisons,
      disclaimer: DEAL_DISCLAIMER
    });
  }

  // 3. Sarkari / Blog / Tech guide search (lazy-loads knowledge modules only when needed)
  if (intent === 'sarkari' || intent === 'blog-tech') {
    const cache = await loadKnowledgeData();
    const { articles, pendingItems } = searchKnowledge(cache, normalized);

    if (articles.length === 0 && pendingItems.length === 0) {
      return makeAssistantMessage({
        intent,
        text:
          intent === 'sarkari'
            ? 'Is topic par abhi koi published Sarkari Kaam guide nahi mili. Aap "DigiLocker", "Aadhaar", "PAN", "PM-KISAN" ya "Passport" try kar sakte hain.'
            : 'Is topic par abhi koi published guide nahi mili. Aap "Online earning kaise karein?" ya "DigiLocker kaise use karein?" pooch sakte hain.',
        isEmptyResult: true,
        quickReplies: ['DigiLocker kaise use karein?', 'Online earning kaise karein?']
      });
    }

    const hasGov = articles.some(a => a.trustKind === 'official-gov');
    const text =
      articles.length > 0
        ? `Mujhe ${articles.length} relevant site guide${articles.length > 1 ? 's' : ''} mili hain${hasGov ? ' (verified official portal links ke saath)' : ''}:`
        : 'Ye service abhi site par pending / unpublished list mein hai. Neeche status dekhein:';

    return makeAssistantMessage({
      intent,
      text,
      articles,
      pendingItems,
      disclaimer: intent === 'sarkari' || hasGov ? SARKARI_DISCLAIMER : undefined
    });
  }

  // 4. Deals search (reuses existing rankingService & searchUtils)
  if (intent === 'deals' || intent === 'unknown') {
    const { market, cleaned } = detectMarketplace(normalized);
    const sortOption = detectSortOption(normalized);
    const parsedBounds = parsePriceBoundsForAssistant(cleaned);
    const parsedForPrice = parseSearchQuery(parsedBounds.cleanedText);

    // Strip conversational Hindi/Hinglish, sort-trigger, and price filler tokens
    const cleanKeywords = parsedForPrice.textTokens
      .map(t => t.replace(/[?,!.।:;()[\]{}]+/g, '').trim())
      .filter(t => t && !NOISE_WORDS.has(t) && !DEAL_STRIP_WORDS.has(t) && !/^\d+$/.test(t));

    const rebuiltParts: string[] = [...cleanKeywords];
    if (parsedBounds.minPrice !== null) rebuiltParts.push(`above ${parsedBounds.minPrice}`);
    if (parsedBounds.maxPrice !== null) rebuiltParts.push(`under ${parsedBounds.maxPrice}`);
    const finalQuery = rebuiltParts.join(' ').trim();

    const ranked = filterAndRankProducts(
      products,
      finalQuery,
      'All',
      market,
      sortOption,
      false
    );

    if (ranked.length > 0 && intent === 'deals') {
      const topResults = ranked.slice(0, MAX_PRODUCTS_PER_REPLY).map(p => mapProductToItem(p, productIndexMap));
      const marketLabel = market !== 'All' ? ` ${market} par` : '';
      const priceLabel = buildPriceClause(parsedBounds.minPrice, parsedBounds.maxPrice);
      const sortLabel =
        sortOption === 'price-low'
          ? ' (lowest price first)'
          : sortOption === 'price-high'
            ? ' (highest price first)'
            : sortOption === 'discount-high'
              ? ' (highest discount first)'
              : sortOption === 'rating-high'
                ? ' (top rated first)'
                : '';

      const filterAction: AssistantDealFilterAction | undefined =
        market !== 'All' || cleanKeywords.length > 0 || sortOption !== 'smart' || parsedBounds.maxPrice !== null || parsedBounds.minPrice !== null
          ? {
              label: 'View all matching deals on page',
              searchQuery: finalQuery,
              market,
              category: 'All',
              sortOption
            }
          : undefined;

      return makeAssistantMessage({
        intent: 'deals',
        text: `${marketLabel ? `Loaded data mein${marketLabel}` : 'Loaded data mein'} ${ranked.length} matching deal${ranked.length > 1 ? 's' : ''}${priceLabel} mile${sortLabel}. Top ${topResults.length} dikha raha hoon:`,
        products: topResults,
        filterAction,
        disclaimer: DEAL_DISCLAIMER
      });
    }

    // Fallback: if unknown intent or 0 deals matched, check Blog/Sarkari guides too (lazy load)
    const cache = await loadKnowledgeData();
    const { articles, pendingItems } = searchKnowledge(cache, normalized);
    if (articles.length > 0 || pendingItems.length > 0) {
      return makeAssistantMessage({
        intent: articles.some(a => a.isSarkari) ? 'sarkari' : 'blog-tech',
        text:
          articles.length > 0
            ? 'Exact matching deals nahi mile, lekin ye relevant guides mili hain:'
            : 'Ye service abhi pending list mein hai:',
        articles,
        pendingItems,
        disclaimer: articles.some(a => a.trustKind === 'official-gov') ? SARKARI_DISCLAIMER : undefined
      });
    }

    if (ranked.length > 0) {
      const topResults = ranked.slice(0, MAX_PRODUCTS_PER_REPLY).map(p => mapProductToItem(p, productIndexMap));
      return makeAssistantMessage({
        intent: 'deals',
        text: `Loaded data mein ${ranked.length} matching deal${ranked.length > 1 ? 's' : ''} mile. Top ${topResults.length} yahan hain:`,
        products: topResults,
        disclaimer: DEAL_DISCLAIMER
      });
    }

    return makeAssistantMessage({
      intent: 'unknown',
      text:
        'Is query ke liye koi matching deal ya guide nahi mili. Thoda simple keyword try karein — jaise "Amazon par shoes dikhao", "500 rupaye se kam ke deals", ya "DigiLocker kaise use karein?".',
      isEmptyResult: true,
      quickReplies: SUGGESTED_QUESTIONS.slice(0, 4)
    });
  }

  return makeAssistantMessage({
    intent: 'unknown',
    text: 'Maaf kijiye, main samajh nahi paya. Neeche diye gaye options mein se chunein.',
    isEmptyResult: true,
    quickReplies: SUGGESTED_QUESTIONS.slice(0, 4)
  });
}
