export type BlogCategoryId =
  | 'online-earning-affiliate'
  | 'jobs-and-career'
  | 'government-portals-services'
  | 'online-education-digital-skills';

export type BlogPlatformType =
  | 'government'
  | 'affiliate'
  | 'private'
  | 'educational';

export interface BlogCategory {
  id: BlogCategoryId;
  title: string;
  shortTitle: string;
  description: string;
  accentColor: string;
  bgTint: string;
  iconName: 'Wallet' | 'Briefcase' | 'Landmark' | 'GraduationCap';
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

export interface BlogArticle {
  slug: string;
  categoryId: BlogCategoryId;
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
  sections: BlogArticleSection[];
  tips: string[];
  hasAffiliateDisclosure?: boolean;
  officialLinks: BlogOfficialLink[];
  relatedSlugs: string[];
}
