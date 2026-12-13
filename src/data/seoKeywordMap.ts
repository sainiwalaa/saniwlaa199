import { BlogArticle, BlogCategoryId } from '../types/blog';
import { BLOG_ARTICLES, SARKARI_ARTICLES } from './blogData';
export {
  buildProductSeoMetadata,
  getCategorySeoMetadata,
  HOME_BASE_KEYWORDS,
  HOME_SEO_DEFAULT,
  type CategorySeoMetadata,
  type ProductSeoMetadata
} from './dealsSeoMap';

export type BlogKeywordGroupId =
  | 'sarkari-kaam'
  | 'government-schemes'
  | 'documents-citizen-services'
  | 'scholarship-education'
  | 'farmer-services'
  | 'other-blog-categories';

export interface BlogKeywordGroup {
  id: BlogKeywordGroupId;
  label: string;
  keywords: string[];
  matchesArticle: (article: BlogArticle) => boolean;
}

export const BLOG_KEYWORD_GROUPS: BlogKeywordGroup[] = [
  {
    id: 'sarkari-kaam',
    label: 'Sarkari Kaam',
    keywords: [
      'Sarkari Kaam',
      'Sarkari Kam',
      'सरकारी काम',
      'Online Sarkari Services',
      'Government Online Services',
      'सरकारी ऑनलाइन सेवाएं'
    ],
    matchesArticle: (article) =>
      article.categoryId === 'sarkari-kaam' || article.categoryId === 'government-portals-services'
  },
  {
    id: 'government-schemes',
    label: 'Government Schemes',
    keywords: [
      'Sarkari Yojana',
      'सरकारी योजना',
      'Government Schemes',
      'Online Yojana Apply',
      'Central Government Schemes',
      'Rajasthan Government Schemes'
    ],
    matchesArticle: (article) =>
      (article.categoryId === 'sarkari-kaam' &&
        ['C', 'E', 'F', 'G', 'K', 'L'].includes(article.subGroupId || '')) ||
      article.slug === 'jan-aadhaar-emitra-umang-portal-guide'
  },
  {
    id: 'documents-citizen-services',
    label: 'Documents and Citizen Services',
    keywords: [
      'Aadhaar Card Services',
      'PAN Card Online Services',
      'Ration Card Download',
      'Voter ID Services',
      'Birth Certificate Online',
      'Driving Licence Online',
      'सरकारी दस्तावेज'
    ],
    matchesArticle: (article) =>
      (article.categoryId === 'sarkari-kaam' &&
        ['A', 'B', 'H', 'I', 'K'].includes(article.subGroupId || '')) ||
      article.categoryId === 'government-portals-services'
  },
  {
    id: 'scholarship-education',
    label: 'Scholarship and Education',
    keywords: [
      'Scholarship 2026',
      'Scholarship Status Check',
      'NSP Scholarship',
      'Student Scholarship',
      'Government Scholarship',
      'Education Loan Scheme'
    ],
    matchesArticle: (article) =>
      (article.categoryId === 'sarkari-kaam' && article.subGroupId === 'D') ||
      article.slug === 'apaar-id-card-abc-id-kaise-banaye'
  },
  {
    id: 'farmer-services',
    label: 'Farmer Services',
    keywords: [
      'PM Kisan',
      'Farmer Registry',
      'Kisan Online Services',
      'Agriculture Subsidy',
      'Farmer Government Schemes'
    ],
    matchesArticle: (article) =>
      (article.categoryId === 'sarkari-kaam' && article.subGroupId === 'C') ||
      article.slug === 'bhulekh-apna-khata-land-records-india'
  },
  {
    id: 'other-blog-categories',
    label: 'Other Blog Categories',
    keywords: [
      'Government Jobs',
      'Online Results',
      'Admit Card',
      'Answer Key',
      'Pension Services'
    ],
    matchesArticle: (article) =>
      article.categoryId === 'jobs-and-career' ||
      article.slug === 'epfo-pf-balance-uan-pension-nps-nsap'
  }
];

function dedupeKeywords(candidates: string[], maxCount?: number): string[] {
  const seen = new Set<string>();
  const result: string[] = [];
  for (const raw of candidates) {
    const clean = String(raw || '').replace(/\s+/g, ' ').trim();
    if (!clean) continue;
    const key = clean.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    result.push(clean);
    if (maxCount && result.length >= maxCount) break;
  }
  return result;
}

const SPECIFIC_SLUG_KEYWORDS: Record<string, string[]> = {
  'aadhaar-card-online-services-update-download': ['Aadhaar Card Services', 'सरकारी दस्तावेज'],
  'pan-card-apply-correction-instant-epan': ['PAN Card Online Services', 'सरकारी दस्तावेज'],
  'passport-online-apply-status-check': ['सरकारी दस्तावेज'],
  'birth-certificate-online-apply-crs-portal': ['Birth Certificate Online', 'सरकारी दस्तावेज'],
  'voter-id-card-apply-download-epic': ['Voter ID Services', 'सरकारी दस्तावेज'],
  'apaar-id-card-abc-id-kaise-banaye': ['Student Scholarship', 'सरकारी दस्तावेज'],
  'abha-health-id-card-kaise-banaye': ['सरकारी दस्तावेज'],
  'aadhaar-bank-linking-npci-status-check': ['Aadhaar Card Services', 'सरकारी दस्तावेज'],
  'ration-card-download-nfsa-mera-ration': ['Ration Card Download', 'सरकारी दस्तावेज'],
  'farmer-registry-agristack-farmer-id': [
    'Farmer Registry',
    'Kisan Online Services',
    'Farmer Government Schemes'
  ],
  'pm-kisan-samman-nidhi-status-ekyc': [
    'PM Kisan',
    'Kisan Online Services',
    'Farmer Government Schemes',
    'Sarkari Yojana'
  ],
  'pm-fasal-bima-krishi-yantra-subsidy': [
    'Agriculture Subsidy',
    'Kisan Online Services',
    'Farmer Government Schemes',
    'Sarkari Yojana'
  ],
  'nsp-scholarship-otr-registration-status': [
    'Scholarship 2026',
    'Scholarship Status Check',
    'NSP Scholarship',
    'Student Scholarship',
    'Government Scholarship'
  ],
  'aicte-saraswati-pm-vidya-lakshmi-inspire': [
    'Scholarship 2026',
    'Student Scholarship',
    'Government Scholarship',
    'Education Loan Scheme'
  ],
  'parivahan-driving-licence-rc-echallan': ['Driving Licence Online', 'सरकारी दस्तावेज'],
  'epfo-pf-balance-uan-pension-nps-nsap': ['Pension Services'],
  'bhulekh-apna-khata-land-records-india': [
    'Rajasthan Government Schemes',
    'Kisan Online Services',
    'सरकारी दस्तावेज'
  ],
  'rajasthan-government-jobs-websites': [
    'Government Jobs',
    'Online Results',
    'Admit Card',
    'Answer Key'
  ],
  'national-career-service-aur-private-jobs': ['Government Jobs'],
  'rajasthan-sso-id-registration': [
    'Rajasthan Government Schemes',
    'Online Sarkari Services',
    'सरकारी ऑनलाइन सेवाएं',
    'सरकारी दस्तावेज'
  ],
  'jan-aadhaar-emitra-umang-portal-guide': [
    'Rajasthan Government Schemes',
    'Sarkari Yojana',
    'Online Sarkari Services',
    'सरकारी ऑनलाइन सेवाएं',
    'सरकारी दस्तावेज'
  ],
  'digilocker-se-document-download': [
    'Aadhaar Card Services',
    'PAN Card Online Services',
    'Driving Licence Online',
    'सरकारी दस्तावेज',
    'Online Sarkari Services'
  ]
};

export function getDynamicArticleKeywords(article: BlogArticle): string[] {
  const candidates: string[] = [...(article.keywords || [])];
  const slugSpecific = SPECIFIC_SLUG_KEYWORDS[article.slug] || [];
  candidates.push(...slugSpecific);

  if (article.categoryId === 'sarkari-kaam') {
    if (article.subGroupId && ['E', 'F', 'G', 'K', 'L'].includes(article.subGroupId)) {
      candidates.push(
        'Sarkari Yojana',
        'सरकारी योजना',
        'Government Schemes',
        'Online Yojana Apply',
        'Central Government Schemes'
      );
      if (article.schemeScope === 'state' || article.schemeScope === 'mixed') {
        candidates.push('Rajasthan Government Schemes');
      }
    }
    candidates.push('Sarkari Kaam', 'सरकारी काम', 'Online Sarkari Services', 'Government Online Services');
  } else if (article.categoryId === 'government-portals-services') {
    candidates.push('Sarkari Kaam', 'Online Sarkari Services', 'Government Online Services', 'सरकारी दस्तावेज');
  } else if (article.categoryId === 'jobs-and-career') {
    candidates.push('Government Jobs', 'Online Sarkari Services');
  } else if (article.categoryId === 'online-education-digital-skills') {
    candidates.push('Government Online Services', 'Student Scholarship');
  } else if (article.categoryId === 'online-earning-affiliate') {
    candidates.push('Online Paise Kaise Kamaye', 'Affiliate Marketing in Hindi');
  }

  return dedupeKeywords(candidates, 14);
}

function getActiveClusterKeywords(articles: BlogArticle[]): string[] {
  const collected: string[] = [];
  for (const group of BLOG_KEYWORD_GROUPS) {
    if (articles.some(group.matchesArticle)) {
      collected.push(...group.keywords);
    }
  }
  return collected;
}

const CATEGORY_INDEX_CORE_KEYWORDS: Partial<Record<BlogCategoryId, string[]>> = {
  'online-earning-affiliate': [
    'Affiliate Marketing Kya Hai',
    'Amazon Affiliate Account Kaise Banaye',
    'Meesho Creator Program',
    'Online Paise Kaise Kamaye'
  ],
  'jobs-and-career': [
    'Rajasthan Government Jobs',
    'RPSC RSSB Recruitment',
    'National Career Service Registration'
  ],
  'government-portals-services': [
    'Rajasthan SSO ID Kaise Banaye',
    'Jan Aadhaar Card Online',
    'DigiLocker Se Documents Download Kaise Kare',
    'e-Mitra UMANG Services'
  ],
  'online-education-digital-skills': [
    'Free Online Courses in India',
    'SWAYAM Online Courses',
    'Skill India Digital Hub'
  ]
};

export function getDynamicBlogIndexSeo(articles: BlogArticle[] = BLOG_ARTICLES) {
  const activeCategoryIds = new Set(articles.map(a => a.categoryId));
  const categoryCore: string[] = [];
  for (const catId of activeCategoryIds) {
    const terms = CATEGORY_INDEX_CORE_KEYWORDS[catId];
    if (terms) categoryCore.push(...terms);
  }

  const featuredArticleTerms = articles
    .filter(a => a.featured)
    .flatMap(a => a.keywords.slice(0, 2));

  const keywords = dedupeKeywords(
    [
      'SAINIWALAA हिंदी ज्ञान ब्लॉग',
      ...getActiveClusterKeywords(articles),
      ...categoryCore,
      ...featuredArticleTerms
    ],
    44
  );

  return {
    title:
      'हिंदी ज्ञान ब्लॉग – Sarkari Kaam, Sarkari Yojana, सरकारी नौकरी, Scholarship & Affiliate Guide | SAINIWALAA',
    description:
      `SAINIWALAA हिंदी ज्ञान ब्लॉग (${articles.length} गाइड): Sarkari Kaam, सरकारी योजना, आधार/पैन/राशन/वोटर/ड्राइविंग लाइसेंस सेवाएँ, NSP Scholarship, PM-KISAN, सरकारी नौकरी (Admit Card/Result), EPFO पेंशन, Affiliate व Free Online Courses।`,
    keywords
  };
}

export function getDynamicSarkariHubSeo(articles: BlogArticle[] = SARKARI_ARTICLES) {
  const sarkariArticles = articles.filter(a => a.categoryId === 'sarkari-kaam');
  const popularTerms = sarkariArticles
    .filter(a => a.popularSarkari)
    .flatMap(a => a.keywords.slice(0, 2));

  const keywords = dedupeKeywords(
    [
      ...getActiveClusterKeywords(sarkariArticles),
      ...popularTerms,
      'Bhulekh Apna Khata Land Records',
      'Ayushman Bharat e-Shram Card',
      'SAINIWALAA Deals Sarkari Kaam'
    ],
    40
  );

  return {
    title:
      'Sarkari Kaam – सरकारी काम, Sarkari Yojana & Online Citizen Services (Aadhaar, PAN, PM-KISAN, NSP) | SAINIWALAA',
    description:
      `SAINIWALAA Sarkari Kaam Hub (${sarkariArticles.length} सत्यापित गाइड): आधार, पैन, राशन कार्ड, वोटर आईडी, जन्म प्रमाण-पत्र, ड्राइविंग लाइसेंस, NSP Scholarship 2026, PM-KISAN व Farmer Registry, पेंशन, भूलेख (10 राज्य) व सरकारी योजना .gov.in पोर्टल्स।`,
    keywords
  };
}

export function getKeywordGroupCoverageSummary(articles: BlogArticle[] = BLOG_ARTICLES) {
  return BLOG_KEYWORD_GROUPS.map(group => {
    const matchedArticles = articles.filter(group.matchesArticle);
    return {
      id: group.id,
      label: group.label,
      keywords: group.keywords,
      matchedArticleCount: matchedArticles.length,
      sampleSlugs: matchedArticles.slice(0, 4).map(a => a.slug)
    };
  });
}

export const BLOG_INDEX_SEO = getDynamicBlogIndexSeo(BLOG_ARTICLES);

export const SARKARI_KAAM_HUB_SEO = getDynamicSarkariHubSeo(SARKARI_ARTICLES);
