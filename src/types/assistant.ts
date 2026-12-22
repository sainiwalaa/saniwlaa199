import { Product, SortOption } from './deals';

export type AssistantIntent =
  | 'greeting'
  | 'current-product'
  | 'compare'
  | 'deals'
  | 'sarkari'
  | 'blog-tech'
  | 'help'
  | 'unknown';

export type AssistantTrustBadgeKind =
  | 'deal-listing'
  | 'official-gov'
  | 'site-guide'
  | 'pending';

export interface AssistantProductItem {
  id: string;
  product: Product;
  index: number;
  name: string;
  market: string;
  priceText: string;
  mrpText: string | null;
  discountPercent: number;
  ratingText: string | null;
  image: string | null;
  link: string | null;
  isTop: boolean;
  categories: string[];
  productPath: string;
}

export interface AssistantOfficialLink {
  label: string;
  url: string;
  isGovernment: boolean;
  platformLabel: string;
}

export interface AssistantArticleItem {
  slug: string;
  title: string;
  summary: string;
  categoryTitle: string;
  updatedAt: string;
  isStale: boolean;
  isSarkari: boolean;
  trustKind: AssistantTrustBadgeKind;
  feesAndDeadlines?: string;
  officialLinks: AssistantOfficialLink[];
}

export interface AssistantPendingNotice {
  id: string;
  title: string;
  reason: string;
}

export interface AssistantDealFilterAction {
  label: string;
  searchQuery?: string;
  market?: string;
  category?: string;
  sortOption?: SortOption;
}

export interface AssistantMessage {
  id: string;
  role: 'user' | 'assistant';
  text: string;
  timestamp: number;
  intent?: AssistantIntent;
  products?: AssistantProductItem[];
  comparisons?: AssistantProductItem[];
  articles?: AssistantArticleItem[];
  pendingItems?: AssistantPendingNotice[];
  disclaimer?: string;
  filterAction?: AssistantDealFilterAction;
  quickReplies?: string[];
  isEmptyResult?: boolean;
}

export interface AssistantContextData {
  products: Product[];
  productIndexMap: Map<Product, number>;
  selectedProduct: Product | null;
  selectedProductIndex: number;
  isDealsRoute: boolean;
  onOpenProduct: (product: Product, index: number) => void;
  onApplyDealsFilter?: (action: AssistantDealFilterAction) => void;
  onOpenArticle: (slug: string) => void;
  onOpenSarkariKaam: () => void;
  onOpenResources: () => void;
  onOpenCommunity: () => void;
}
