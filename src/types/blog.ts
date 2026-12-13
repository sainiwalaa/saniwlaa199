export type BlogCategoryId =
  | 'online-earning-affiliate'
  | 'jobs-and-career'
  | 'government-portals-services'
  | 'online-education-digital-skills'
  | 'sarkari-kaam';

export type BlogPlatformType =
  | 'government'
  | 'affiliate'
  | 'private'
  | 'educational';

export type SarkariSubGroupId =
  | 'A'
  | 'B'
  | 'C'
  | 'D'
  | 'E'
  | 'F'
  | 'G'
  | 'H'
  | 'I'
  | 'J'
  | 'K'
  | 'L';

export interface BlogCategory {
  id: BlogCategoryId;
  title: string;
  shortTitle: string;
  description: string;
  accentColor: string;
  bgTint: string;
  iconName: 'Wallet' | 'Briefcase' | 'Landmark' | 'GraduationCap' | 'Building2';
}

export interface BlogOfficialLink {
  label: string;
  url: string;
  platformType: BlogPlatformType;
  note?: string;
}

export interface BlogArticleSection {
  heading: string;
  subheadings?: {
    title: string;
    paragraphs: string[];
    bullets?: string[];
  }[];
  paragraphs: string[];
  steps?: string[];
  bullets?: string[];
}

export interface BlogFaqItem {
  question: string;
  answer: string;
}

export interface BlogArticle {
  slug: string;
  categoryId: BlogCategoryId;
  subGroupId?: SarkariSubGroupId;
  schemeScope?: 'central' | 'state' | 'mixed';
  popularSarkari?: boolean;
  title: string;
  seoTitle: string;
  seoDescription: string;
  keywords: string[];
  image: string;
  imageAlt: string;
  featured: boolean;
  publishedAt: string;
  updatedAt: string;
  publishedLabel: string;
  updatedLabel: string;
  readingTime: string;
  introduction: string;
  whatIsIt?: string;
  whoCanUse?: string[];
  eligibility?: string[];
  requiredDocuments?: string[];
  sections: BlogArticleSection[];
  statusCheckSteps?: string[];
  feesAndDeadlines?: string;
  tips: string[];
  faqs?: BlogFaqItem[];
  safetyPrecautions?: string[];
  hasAffiliateDisclosure?: boolean;
  officialLinks: BlogOfficialLink[];
  relatedSlugs: string[];
}

export interface SarkariSubGroup {
  id: SarkariSubGroupId;
  codeLabel: string;
  titleHi: string;
  titleEn: string;
  description: string;
  accentColor: string;
  bgTint: string;
}

export interface SarkariStatePortal {
  name: string;
  url: string;
  category: string;
}

export interface SarkariStateInfo {
  id: string;
  nameHi: string;
  nameEn: string;
  summary: string;
  verifiedPortals: SarkariStatePortal[];
  pendingServices: string[];
  relatedArticleSlugs: string[];
}

export interface SarkariPendingItem {
  id: string;
  subGroupId: SarkariSubGroupId;
  title: string;
  reason: string;
}
