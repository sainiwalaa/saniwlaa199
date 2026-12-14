import { Product } from '../types/deals';
import {
  formatMrp,
  formatPrice,
  getCategories,
  getDiscountPercentage,
  getParsedMrp,
  getParsedPrice,
  normalizeMarket
} from '../utils/productUtils';
import { CURATED_PRODUCT_SEO_NAMES } from './dealsSeoProductNames';
import { getProductPath } from '../utils/urlUtils';

export const HOME_BASE_KEYWORDS: string[] = [
  'Online Shopping Deals India',
  'Best Shopping Deals in India',
  'Amazon Deals India',
  'Flipkart Deals Today',
  'Meesho Products Online',
  'AJIO Offers',
  'Trending Products Online India',
  'SAINIWALAA Deals'
];

export const HOME_SEO_DEFAULT = {
  title: 'SAINIWALAA Deals – Online Shopping Deals India | Amazon & Flipkart',
  description:
    'Discover verified shopping deals in India from Amazon, Flipkart, Meesho & AJIO. Browse trending offers, fashion, footwear & kitchen deals on SAINIWALAA.'
};

interface CategorySeoProfile {
  seoTitle: string;
  seoDescription: string;
  keywords: string[];
}

const CATEGORY_SEO_PROFILES: Record<string, CategorySeoProfile> = {
  'fashion & clothing': {
    seoTitle: "Fashion & Clothing Deals – Kurtis & Women's Wear | SAINIWALAA Deals",
    seoDescription:
      'Shop verified Fashion & Clothing deals on kurtis, tops, and ethnic wear from AJIO, Flipkart, Meesho & Amazon on SAINIWALAA.',
    keywords: [
      'Fashion & Clothing Deals India',
      "Women's Fashion Online",
      'Kurtis & Ethnic Wear Offers',
      'AJIO Fashion Deals',
      'Flipkart & Meesho Clothing Deals'
    ]
  },
  footwear: {
    seoTitle: 'Footwear Deals – Sneakers & Walking Shoes | SAINIWALAA Deals',
    seoDescription:
      'Compare footwear online shopping deals on sneakers, casual shoes, and walking shoes across AJIO, Flipkart & Amazon on SAINIWALAA Deals.',
    keywords: [
      'Footwear Online Shopping India',
      'Sneakers & Casual Shoes Deals',
      'Walking Shoes Online',
      'AJIO & Flipkart Footwear Offers'
    ]
  },
  shoes: {
    seoTitle: 'Shoes & Sneakers Offers – Budget Footwear Online | SAINIWALAA Deals',
    seoDescription:
      'Browse affordable men’s and everyday shoes, sneakers, and footwear offers from Meesho and partner marketplaces on SAINIWALAA Deals.',
    keywords: [
      'Footwear Online Shopping',
      'Men Shoes & Sneakers India',
      'Meesho Shoes Deals',
      'Budget Footwear Online'
    ]
  },
  'kitchen & appliances': {
    seoTitle: 'Kitchen & Appliances – Home & Kitchen Deals | SAINIWALAA Deals',
    seoDescription:
      'Discover home and kitchen products, organizers, storage containers & utility appliances from Amazon & Flipkart on SAINIWALAA.',
    keywords: [
      'Home and Kitchen Products India',
      'Kitchen Appliances Online',
      'Kitchen Storage Containers Deals',
      'Amazon & Flipkart Kitchen Offers'
    ]
  },
  'mobiles & accessories': {
    seoTitle: 'Mobiles & Accessories – Earbuds & Electronics Deals | SAINIWALAA Deals',
    seoDescription:
      'Compare electronics & mobile accessory deals on wireless earbuds, earphones & gadgets from Flipkart & Amazon on SAINIWALAA.',
    keywords: [
      'Mobiles & Accessories Deals India',
      'Electronics & Gadgets Deals',
      'Wireless Earbuds Offers',
      'Flipkart & Amazon Mobile Accessories'
    ]
  },
  mobiles: {
    seoTitle: 'Mobiles & Tech Deals – Featured Electronics | SAINIWALAA Deals',
    seoDescription:
      'Explore mobile-section gadgets and tech listings curated from partner online marketplaces on SAINIWALAA Deals.',
    keywords: [
      'Mobiles & Tech Deals India',
      'Electronics & Gadgets Deals',
      'Online Tech Shopping India'
    ]
  },
  'electronics & gadgets': {
    seoTitle: 'Electronics & Gadgets Deals – Home & Audio Tech | SAINIWALAA Deals',
    seoDescription:
      'Browse electronics & gadgets deals including home utility appliances and everyday devices from Flipkart & Amazon on SAINIWALAA Deals.',
    keywords: [
      'Electronics & Gadgets Deals',
      'Home Appliances Online India',
      'Flipkart & Amazon Electronics Offers'
    ]
  },
  'wall lamps': {
    seoTitle: 'Wall Lamps & Home Decor Products Online | SAINIWALAA Deals',
    seoDescription:
      'Shop decorative wall lamps and home decor products online from Amazon India with direct retailer links on SAINIWALAA Deals.',
    keywords: [
      'Wall Lamps Online India',
      'Home Decor Products Online',
      'Indoor Wall Lighting Deals',
      'Amazon Home Decor Offers'
    ]
  },
  'health & wellness': {
    seoTitle: 'Health & Wellness Products – Personal Care Deals | SAINIWALAA Deals',
    seoDescription:
      'Explore personal care and daily health & wellness products from Amazon India and partner stores on SAINIWALAA Deals.',
    keywords: [
      'Health & Wellness Products India',
      'Personal Care Deals Online',
      'Daily Wellness Essentials'
    ]
  },
  'grocery & daily needs': {
    seoTitle: 'Grocery & Daily Needs – Skincare & Essentials | SAINIWALAA Deals',
    seoDescription:
      'Find everyday personal care, face wash, and daily-use essentials with current deal prices on SAINIWALAA Deals.',
    keywords: [
      'Grocery & Daily Needs India',
      'Daily Essentials Online Deals',
      'Skincare & Face Wash Offers'
    ]
  },
  'toys & games': {
    seoTitle: 'Toys & Games Online – Kids Musical Toys Deals | SAINIWALAA Deals',
    seoDescription:
      'Browse interactive kids toys and play items curated from Amazon India on SAINIWALAA Deals.',
    keywords: [
      'Toys & Games Online India',
      'Kids Musical Toys Deals',
      'Amazon Toys Offers'
    ]
  },
  smartwatches: {
    seoTitle: 'Smartwatches & Watches Deals Online | SAINIWALAA Deals',
    seoDescription:
      'Discover wristwear and watch deals listed under Smartwatches from Flipkart and partner marketplaces on SAINIWALAA Deals.',
    keywords: [
      'Watches & Smartwatches Deals India',
      'Online Watch Offers Flipkart'
    ]
  }
};

export interface CategorySeoMetadata {
  title: string;
  description: string;
  keywords: string[];
}

export function getCategorySeoMetadata(
  category: string,
  filteredCount: number,
  isKnownCategory: boolean
): CategorySeoMetadata {
  const cleanCat = category.trim();
  const key = cleanCat.toLowerCase();
  const profile = CATEGORY_SEO_PROFILES[key];

  if (profile && isKnownCategory && filteredCount > 0) {
    const withCount = `${profile.seoDescription} (${filteredCount} active listing${filteredCount === 1 ? '' : 's'}).`;
    return {
      title: profile.seoTitle,
      description: withCount.length <= 160 ? withCount : trimMetaText(profile.seoDescription, 160),
      keywords: [...profile.keywords, 'Online Shopping Deals India', 'SAINIWALAA Deals']
    };
  }

  const fallbackTitle = `${cleanCat} Deals & Offers – SAINIWALAA Deals`;
  return {
    title:
      fallbackTitle.length <= 70
        ? fallbackTitle
        : `${cleanCat} Deals | SAINIWALAA`.slice(0, 70),
    description:
      filteredCount > 0
        ? trimMetaText(
            `Browse ${filteredCount} ${cleanCat} deals and offers from Amazon, Flipkart, Meesho & AJIO on SAINIWALAA Deals.`,
            160
          )
        : `Explore ${cleanCat} deals on SAINIWALAA Deals.`,
    keywords:
      filteredCount > 0 && isKnownCategory
        ? [`${cleanCat} Deals India`, `${cleanCat} Online Shopping`, 'SAINIWALAA Deals']
        : ['Online Shopping Deals India', 'SAINIWALAA Deals']
  };
}

export interface ProductSeoMetadata {
  title: string;
  description: string;
  keywords: string[];
  canonicalPath: string;
  cleanDescription: string;
  categories: string[];
  market: string;
  priceAmount: number | null;
  mrpAmount: number | null;
  discountPercent: number;
}

function trimMetaText(text: string, maxLen = 160): string {
  const clean = text.replace(/\s+/g, ' ').trim();
  if (clean.length <= maxLen) return clean;
  const sliced = clean.slice(0, maxLen - 1);
  const lastSpace = sliced.lastIndexOf(' ');
  return `${(lastSpace > 90 ? sliced.slice(0, lastSpace) : sliced).replace(/[.,;:\-–]+$/, '')}.`;
}

function trimTitleAtWordBoundary(text: string, maxLen: number): string {
  const clean = text.replace(/\s+/g, ' ').trim();
  if (clean.length <= maxLen) return clean;
  if (maxLen <= 1) return clean.slice(0, maxLen);
  const sliced = clean.slice(0, maxLen);
  const lastSpace = sliced.lastIndexOf(' ');
  const cut = lastSpace >= Math.floor(maxLen * 0.55) ? sliced.slice(0, lastSpace) : sliced;
  return cut.replace(/[.,;:\-–|(\s]+$/, '').trim();
}

function cleanFallbackProductTitleBase(prodName: string): string {
  const normalized = prodName.replace(/\s+/g, ' ').trim();
  const curated = CURATED_PRODUCT_SEO_NAMES[normalized.toLowerCase()];
  if (curated) return curated;
  return normalized
    .replace(/\((?:available|availble) in plus sizes?\)/gi, '')
    .replace(/\s*\|\s*(?:kurta sets for woman|festive & casual wear|flared casual ethnic wear)\s*$/gi, '')
    .replace(/\s+/g, ' ')
    .trim();
}

function formatProductSeoTitle(
  baseName: string,
  priceStr: string,
  marketLabel: string,
  duplicateSuffix: string
): string {
  const MAX_TITLE_LEN = 70;
  const parenTokens = [duplicateSuffix, priceStr].filter(Boolean);
  const parenPart = parenTokens.length > 0 ? ` (${parenTokens.join(', ')})` : '';
  const suffixOnly = duplicateSuffix ? ` (${duplicateSuffix})` : '';

  const candidates = [
    `${baseName}${parenPart} – ${marketLabel} Deal | SAINIWALAA Deals`,
    `${baseName}${parenPart} – ${marketLabel} | SAINIWALAA`,
    `${baseName}${parenPart} | SAINIWALAA`,
    `${baseName}${suffixOnly} | SAINIWALAA`
  ];

  for (const candidate of candidates) {
    if (candidate.length <= MAX_TITLE_LEN) {
      return candidate;
    }
  }

  const brandTail = `${suffixOnly} | SAINIWALAA`;
  const maxBaseLen = Math.max(12, MAX_TITLE_LEN - brandTail.length);
  const trimmedBase = trimTitleAtWordBoundary(baseName, maxBaseLen);
  return `${trimmedBase}${brandTail}`;
}

export function buildProductSeoMetadata(
  product: Product,
  index: number,
  allProducts?: Product[]
): ProductSeoMetadata {
  const prodName = (product.NAME || 'Untitled Product').trim();
  const market = normalizeMarket(product.MARKET);
  const priceAmount = getParsedPrice(product);
  const mrpAmount = getParsedMrp(product);
  const priceStr = priceAmount !== null ? formatPrice(product) : '';
  const mrpStr = mrpAmount !== null && priceAmount !== null && mrpAmount > priceAmount ? formatMrp(product) : '';
  const discountPercent = getDiscountPercentage(product);
  const rawDesc = (product.DESCRIPTION || '').replace(/\s+/g, ' ').trim();
  const isPlaceholderDesc =
    !rawDesc ||
    rawDesc === '...' ||
    /^(?:see more|view more|read more|na|n\/a)$/i.test(rawDesc) ||
    rawDesc.length < 30;
  const cleanDescription = isPlaceholderDesc ? '' : rawDesc;
  const categories = getCategories(product);
  const primaryCategory = categories[0] || '';
  const canonicalPath = getProductPath(product, index);

  const marketLabel = market && market !== 'Online' ? market : 'India Online Store';

  let duplicateSuffix = '';
  if (allProducts && allProducts.length > 1) {
    const buildCollisionKey = (item: Product) => {
      const n = (item.NAME || 'Untitled Product').trim().toLowerCase();
      const m = normalizeMarket(item.MARKET);
      const mLabel = m && m !== 'Online' ? m : 'India Online Store';
      const pAmt = getParsedPrice(item);
      const pStr = pAmt !== null ? formatPrice(item) : '';
      return `${n}||${pStr}||${mLabel}`;
    };
    const myKey = buildCollisionKey(product);
    const matchingPaths = allProducts
      .map((item, idx) => ({ item, idx, key: buildCollisionKey(item) }))
      .filter(entry => entry.key === myKey)
      .map(entry => getProductPath(entry.item, entry.idx));

    if (matchingPaths.length > 1) {
      const pos = matchingPaths.indexOf(canonicalPath);
      const seq = pos >= 0 ? pos + 1 : index + 1;
      duplicateSuffix = `Option #${seq}`;
    }
  }

  const seoBaseName = cleanFallbackProductTitleBase(prodName);
  const title = formatProductSeoTitle(seoBaseName, priceStr, marketLabel, duplicateSuffix);

  let description: string;
  if (cleanDescription) {
    const basePrefix = priceStr ? `${prodName} at ${priceStr} on ${marketLabel}` : `${prodName} on ${marketLabel}`;
    const prefix = duplicateSuffix ? `${basePrefix} (${duplicateSuffix}). ` : `${basePrefix}. `;
    const combined = `${prefix}${cleanDescription}`;
    description = trimMetaText(combined, 160);
    if (description.length < 110) {
      const padded = `${description.replace(/\.+$/, '')}. Verified deal on SAINIWALAA Deals.`;
      if (padded.length <= 160) description = padded;
    }
  } else {
    const parts: string[] = [`Buy ${prodName} on ${marketLabel}`];
    if (priceStr) parts.push(`at ${priceStr}`);
    if (mrpStr) parts.push(`(MRP ${mrpStr})`);
    if (discountPercent > 0) parts.push(`with ${discountPercent}% off`);
    if (primaryCategory) parts.push(`in ${primaryCategory}`);
    if (duplicateSuffix) parts.push(`(${duplicateSuffix})`);
    const baseSentence = `${parts.join(' ')}.`;
    const richCandidate = `${baseSentence} Check verified deal details & official store link on SAINIWALAA Deals.`;
    const standardCandidate = `${baseSentence} Verified deal listing on SAINIWALAA Deals.`;
    const shortCandidate = `${baseSentence} SAINIWALAA Deals.`;
    if (richCandidate.length <= 160) {
      description = richCandidate;
    } else if (standardCandidate.length <= 160) {
      description = standardCandidate;
    } else if (shortCandidate.length <= 160) {
      description = shortCandidate;
    } else {
      description = trimMetaText(`${parts.join(' ')} – SAINIWALAA Deals.`, 160);
    }
  }

  const keywordSet = new Set<string>([prodName]);
  if (market && market !== 'Online') {
    keywordSet.add(`${prodName} ${market}`);
    keywordSet.add(`${market} Deals India`);
  }
  categories.forEach(cat => {
    keywordSet.add(cat);
    keywordSet.add(`${cat} Deals India`);
  });
  keywordSet.add('Online Shopping Deals India');
  keywordSet.add('SAINIWALAA Deals');

  return {
    title,
    description,
    keywords: Array.from(keywordSet),
    canonicalPath,
    cleanDescription,
    categories,
    market,
    priceAmount: priceAmount !== null && priceAmount > 0 ? priceAmount : null,
    mrpAmount: mrpAmount !== null && mrpAmount > 0 ? mrpAmount : null,
    discountPercent
  };
}
