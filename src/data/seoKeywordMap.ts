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
  title: 'SAINIWALAA Deals – Online Shopping Deals India | Amazon, Flipkart, Meesho & AJIO',
  description:
    'Discover the best shopping deals in India across Amazon, Flipkart, Meesho & AJIO. Browse trending products, daily price drops, fashion, footwear, kitchen & electronics offers on SAINIWALAA Deals.'
};

interface CategorySeoProfile {
  seoTitle: string;
  seoDescription: string;
  keywords: string[];
}

const CATEGORY_SEO_PROFILES: Record<string, CategorySeoProfile> = {
  'fashion & clothing': {
    seoTitle: "Fashion & Clothing Deals – Women's Fashion, Kurtis & Apparel | SAINIWALAA Deals",
    seoDescription:
      "Shop verified Fashion & Clothing deals on kurtis, kurti sets, shirts, tops, and women's fashion from AJIO, Flipkart, Meesho & Amazon on SAINIWALAA Deals.",
    keywords: [
      'Fashion & Clothing Deals India',
      "Women's Fashion Online",
      'Kurtis & Ethnic Wear Offers',
      'AJIO Fashion Deals',
      'Flipkart & Meesho Clothing Deals'
    ]
  },
  footwear: {
    seoTitle: 'Footwear Online Shopping – Sneakers & Walking Shoes Deals | SAINIWALAA Deals',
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
    seoTitle: 'Kitchen & Appliances – Home and Kitchen Products Deals | SAINIWALAA Deals',
    seoDescription:
      'Discover home and kitchen products, kitchen organizers, storage containers, and utility appliances from Amazon & Flipkart on SAINIWALAA Deals.',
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
      'Compare electronics & gadgets deals on true wireless earbuds, earphones, and mobile accessories from Flipkart & Amazon on SAINIWALAA Deals.',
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
    seoTitle: 'Electronics & Gadgets Deals – Home Tech & Appliances | SAINIWALAA Deals',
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
    seoTitle: 'Grocery & Daily Needs – Skincare & Everyday Essentials | SAINIWALAA Deals',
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

  // Only emit rich category keywords when this category exists and actually has deals
  if (profile && isKnownCategory && filteredCount > 0) {
    return {
      title: profile.seoTitle,
      description: `${profile.seoDescription} (${filteredCount} active listing${filteredCount === 1 ? '' : 's'}).`,
      keywords: [...profile.keywords, 'Online Shopping Deals India', 'SAINIWALAA Deals']
    };
  }

  return {
    title: `${cleanCat} Deals & Offers – SAINIWALAA Deals`,
    description:
      filteredCount > 0
        ? `Browse ${filteredCount} ${cleanCat} deals and offers from Amazon, Flipkart, Meesho & AJIO on SAINIWALAA Deals.`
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
  const rawDesc = (product.DESCRIPTION || '').trim();
  const cleanDescription = rawDesc && rawDesc !== '...' ? rawDesc : '';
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

  const title = priceStr
    ? duplicateSuffix
      ? `${prodName} (${duplicateSuffix}, ${priceStr}) – ${marketLabel} Deal | SAINIWALAA Deals`
      : `${prodName} (${priceStr}) – ${marketLabel} Deal | SAINIWALAA Deals`
    : duplicateSuffix
      ? `${prodName} (${duplicateSuffix}) – ${marketLabel} Deal | SAINIWALAA Deals`
      : `${prodName} – ${marketLabel} Deal | SAINIWALAA Deals`;

  let description: string;
  if (cleanDescription) {
    const basePrefix = priceStr ? `${prodName} at ${priceStr} on ${marketLabel}` : `${prodName} on ${marketLabel}`;
    const prefix = duplicateSuffix ? `${basePrefix} (${duplicateSuffix}). ` : `${basePrefix}. `;
    description = trimMetaText(`${prefix}${cleanDescription}`, 160);
  } else {
    const parts: string[] = [`Buy ${prodName} on ${marketLabel}`];
    if (priceStr) parts.push(`at ${priceStr}`);
    if (mrpStr) parts.push(`(MRP ${mrpStr})`);
    if (discountPercent > 0) parts.push(`with ${discountPercent}% off`);
    if (primaryCategory) parts.push(`in ${primaryCategory}`);
    if (duplicateSuffix) parts.push(`(${duplicateSuffix})`);
    const baseSentence = `${parts.join(' ')}.`;
    const withBrand = `${baseSentence} Verified deal on SAINIWALAA Deals.`;
    description = withBrand.length <= 160 ? withBrand : trimMetaText(`${parts.join(' ')} – SAINIWALAA Deals.`, 160);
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

export const BLOG_INDEX_SEO = {
  title: 'हिंदी ज्ञान ब्लॉग – Affiliate Marketing, सरकारी नौकरी, SSO ID, DigiLocker & Free Courses | SAINIWALAA',
  description:
    'ऑनलाइन कमाई और Amazon Affiliate Account, Meesho Creator Program, Rajasthan Government Jobs (RPSC/RSSB), Rajasthan SSO ID, Jan Aadhaar, DigiLocker, e-Mitra, UMANG और SWAYAM/Skill India Free Online Courses की सरल हिंदी गाइड।',
  keywords: [
    'SAINIWALAA हिंदी ज्ञान ब्लॉग',
    'Affiliate Marketing Kya Hai',
    'Amazon Affiliate Account Kaise Banaye',
    'Amazon Associates India Registration',
    'Meesho Creator Program',
    'Online Paise Kaise Kamaye',
    'Rajasthan Government Jobs',
    'Rajasthan Sarkari Naukri',
    'Rajasthan Recruitment Portal',
    'RPSC Official Website',
    'RSSB Recruitment',
    'National Career Service Registration',
    'Rajasthan SSO ID Kaise Banaye',
    'SSO ID Login Rajasthan',
    'Jan Aadhaar Card Online',
    'DigiLocker Se Documents Download Kaise Kare',
    'e-Mitra Rajasthan Services',
    'UMANG App Services',
    'Free Online Courses in India',
    'SWAYAM Online Courses',
    'Skill India Digital Hub',
    'Digital Marketing Course in Hindi'
  ]
};

export const SARKARI_KAAM_HUB_SEO = {
  title: 'Sarkari Kaam – सरकारी काम और Online Citizen Services (Aadhaar, PAN, PM-KISAN, Bhulekh) | SAINIWALAA',
  description:
    'SAINIWALAA Deals पर Sarkari Kaam गाइड: आधार, पैन, पासपोर्ट, वोटर आईडी, किसान सम्मान निधि, NSP छात्रवृत्ति, PM आवास, सूर्य घर, वाहन, EPFO, भूलेख (10 राज्य) व आयुष्मान कार्ड के सत्यापित आधिकारिक .gov.in पोर्टल्स की हिंदी जानकारी।',
  keywords: [
    'Sarkari Kaam Online Services',
    'सरकारी काम और ऑनलाइन नागरिक सेवाएँ',
    'Aadhaar PAN Passport Online Guide',
    'PM Kisan Farmer Registry Status',
    'PM Surya Ghar PMAY Yojana',
    'Sanchar Saathi Parivahan EPFO',
    'Bhulekh Apna Khata Land Records',
    'Ayushman Bharat e-Shram Card',
    'SAINIWALAA Deals Sarkari Kaam'
  ]
};
