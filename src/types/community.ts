export type CommunityCategoryId =
  | 'sarkari-naukri'
  | 'shopping-deals'
  | 'gyan-tech'
  | 'questions-answers'
  | 'general';

export type CommunityTextColor =
  | 'default'
  | 'navy'
  | 'amber'
  | 'emerald'
  | 'rose'
  | 'indigo';

export type CommunityPostStatus = 'pending' | 'approved' | 'rejected';

export type CommunityFeedTab =
  | 'all'
  | 'following'
  | 'sarkari-naukri'
  | 'shopping-deals'
  | 'gyan-tech'
  | 'questions-answers'
  | 'general'
  | 'members'
  | 'contributors'
  | 'my-posts'
  | 'admin';

export type SocialPlatformId =
  | 'instagram'
  | 'facebook'
  | 'youtube'
  | 'x'
  | 'telegram'
  | 'whatsapp'
  | 'linkedin'
  | 'pinterest'
  | 'github'
  | 'snapchat'
  | 'threads'
  | 'website';

export type SocialDiscoveryStatus =
  | 'idle'
  | 'checking'
  | 'format-valid'
  | 'url-generated'
  | 'verified'
  | 'not-found'
  | 'rate-limited'
  | 'unavailable'
  | 'invalid';

export interface SocialAccountEntry {
  id: string;
  platform: SocialPlatformId;
  username: string;
  profileUrl: string;
  displayName?: string;
  avatarUrl?: string;
  discoveryStatus: SocialDiscoveryStatus;
  discoverySource?: string;
  discoveryNote?: string;
  followersCount?: number;
  publicReposCount?: number;
  whatsappPhoneConsent?: boolean;
  isLegacySynced?: boolean;
  createdAt?: number;
  updatedAt: number;
}

export interface SocialLinks {
  instagram: string;
  facebook: string;
  youtube: string;
  website: string;
}

export interface CommunityUserProfile {
  uid: string;
  username: string;
  displayName: string;
  bio: string;
  city: string;
  avatarUrl: string;
  socialLinks: SocialLinks;
  socialAccounts?: SocialAccountEntry[];
  createdAt: number;
  updatedAt: number;
}

export interface CommunityPost {
  id: string;
  authorUid: string;
  authorUsername: string;
  authorDisplayName: string;
  authorAvatarUrl: string;
  title: string;
  body: string;
  category: CommunityCategoryId;
  rating: number | null;
  textColor: CommunityTextColor;
  externalLink: string;
  externalLinkLabel: string;
  imageUrls?: string[];
  tags: string[];
  likesCount?: number;
  status: CommunityPostStatus;
  moderatedBy?: string;
  moderatedAt?: number | null;
  moderationNote?: string;
  createdAt: number;
  updatedAt: number;
}

export interface CommunityComment {
  id: string;
  postId: string;
  parentId: string | null;
  authorUid: string;
  authorUsername: string;
  authorDisplayName: string;
  authorAvatarUrl: string;
  body: string;
  textColor: CommunityTextColor;
  externalLink: string;
  rating: number | null;
  createdAt: number;
  updatedAt: number;
}

export interface CommunityFollow {
  id: string;
  followerUid: string;
  followerUsername: string;
  followerDisplayName: string;
  targetUid: string;
  targetUsername: string;
  targetDisplayName: string;
  createdAt: number;
}

export interface CommunityReport {
  id: string;
  targetType: 'post' | 'comment' | 'user';
  targetId: string;
  reporterUid: string;
  reason: string;
  status: 'open' | 'resolved';
  createdAt: number;
}

export interface CommunityPostStats {
  likesCount: number;
  commentsCount: number;
  isLikedByMe: boolean;
}

export interface CommunityUserFollowStats {
  followersCount: number;
  followingCount: number;
  isFollowing: boolean;
  requiresAuth?: boolean;
}

export interface CommunityFollowListResult {
  items: CommunityFollow[];
  requiresAuth: boolean;
  error?: string;
}

export type CommunitySubRoute =
  | { kind: 'hub' }
  | { kind: 'profile'; username: string }
  | { kind: 'post'; postId: string }
  | { kind: 'invalid' };
