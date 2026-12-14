import { CommunityPost, CommunityUserProfile } from '../types/community';
import { getPlainExcerpt } from '../utils/communitySafeUtils';
import { SITE_ORIGIN } from '../utils/urlUtils';
import {
  buildOrganizationJsonLd,
  buildWebSiteJsonLd,
  upsertCanonical,
  upsertJsonLd,
  upsertMeta
} from './dealsSeoService';

function fitTitle(raw: string, maxLen = 70): string {
  const clean = raw.replace(/\s+/g, ' ').trim();
  if (clean.length <= maxLen) return clean;
  return `${clean.slice(0, maxLen - 3).trim()}...`;
}

function fitDescription(raw: string, maxLen = 158): string {
  const clean = raw.replace(/\s+/g, ' ').trim();
  if (clean.length <= maxLen) return clean;
  return `${clean.slice(0, maxLen - 3).trim()}...`;
}

export function updateCommunityHubSeo(): void {
  document.documentElement.lang = 'hi';
  const canonicalUrl = `${SITE_ORIGIN}/community`;
  const title = 'SAINIWALAA Community – Deals, Sarkari Kaam & Tech Forum';
  const description =
    'Join SAINIWALAA Community to discuss verified shopping deals, Sarkari Kaam guides, tech tips & Q&A with Indian shoppers.';
  const ogImage = `${SITE_ORIGIN}/og-deals-banner.png`;
  const hasUrlQueryParams =
    typeof window !== 'undefined' && window.location.search.trim().length > 1;

  document.title = title;
  upsertCanonical(canonicalUrl);
  upsertMeta('name', 'description', description);
  upsertMeta(
    'name',
    'keywords',
    'SAINIWALAA Community, Indian Deals Discussion, Sarkari Naukri Forum, Gyan Tech Q&A'
  );
  upsertMeta('name', 'robots', hasUrlQueryParams ? 'noindex, follow' : 'index, follow');

  upsertMeta('property', 'og:site_name', 'SAINIWALAA Deals');
  upsertMeta('property', 'og:type', 'website');
  upsertMeta('property', 'og:title', title);
  upsertMeta('property', 'og:description', description);
  upsertMeta('property', 'og:url', canonicalUrl);
  upsertMeta('property', 'og:image', ogImage);
  upsertMeta('property', 'product:price:amount', null);
  upsertMeta('property', 'product:price:currency', null);
  upsertMeta('property', 'article:published_time', null);
  upsertMeta('property', 'article:modified_time', null);

  upsertMeta('name', 'twitter:card', 'summary_large_image');
  upsertMeta('name', 'twitter:title', title);
  upsertMeta('name', 'twitter:description', description);
  upsertMeta('name', 'twitter:image', ogImage);

  upsertJsonLd({
    '@context': 'https://schema.org',
    '@graph': [
      buildOrganizationJsonLd(),
      buildWebSiteJsonLd(),
      {
        '@type': 'CollectionPage',
        name: title,
        description,
        url: canonicalUrl,
        inLanguage: 'hi'
      },
      {
        '@type': 'BreadcrumbList',
        itemListElement: [
          {
            '@type': 'ListItem',
            position: 1,
            name: 'Home',
            item: `${SITE_ORIGIN}/`
          },
          {
            '@type': 'ListItem',
            position: 2,
            name: 'SAINIWALAA Community',
            item: canonicalUrl
          }
        ]
      }
    ]
  });
}

export function updateCommunityPostSeo(
  post: CommunityPost | null,
  isLoading = false,
  commentsCount = 0
): void {
  document.documentElement.lang = 'hi';
  const ogImage = `${SITE_ORIGIN}/og-deals-banner.png`;
  const currentPathname =
    typeof window !== 'undefined' && window.location.pathname
      ? window.location.pathname.replace(/\/+$/, '') || '/community'
      : '/community';

  // Preserve indexability and self-referencing canonical while Firestore loads
  // so search crawlers never observe a transient noindex during hydration/fetch.
  if (isLoading) {
    const title = 'Community Discussion – SAINIWALAA Community';
    const description =
      'Read verified shopping deals, Sarkari Kaam updates, and tech discussions on SAINIWALAA Community.';
    const selfUrl = `${SITE_ORIGIN}${currentPathname}`;
    document.title = title;
    upsertCanonical(selfUrl);
    upsertMeta('name', 'description', description);
    upsertMeta('name', 'robots', 'index, follow');
    upsertMeta('property', 'og:site_name', 'SAINIWALAA Deals');
    upsertMeta('property', 'og:type', 'article');
    upsertMeta('property', 'og:title', title);
    upsertMeta('property', 'og:description', description);
    upsertMeta('property', 'og:url', selfUrl);
    upsertMeta('property', 'og:image', ogImage);
    return;
  }

  if (!post || post.status !== 'approved') {
    const title = 'Discussion Unavailable – SAINIWALAA Community';
    const description = 'This community discussion is pending review or unavailable.';
    document.title = title;
    upsertCanonical(null);
    upsertMeta('name', 'description', description);
    upsertMeta('name', 'keywords', null);
    upsertMeta('name', 'robots', 'noindex, nofollow');
    upsertMeta('property', 'og:type', 'website');
    upsertMeta('property', 'og:title', title);
    upsertMeta('property', 'og:description', description);
    upsertMeta('property', 'og:url', null);
    upsertMeta('property', 'og:image', null);
    upsertMeta('property', 'article:published_time', null);
    upsertMeta('property', 'article:modified_time', null);
    upsertMeta('name', 'twitter:card', 'summary');
    upsertMeta('name', 'twitter:title', null);
    upsertMeta('name', 'twitter:description', null);
    upsertMeta('name', 'twitter:image', null);
    upsertJsonLd({
      '@context': 'https://schema.org',
      '@graph': [buildOrganizationJsonLd(), buildWebSiteJsonLd()]
    });
    return;
  }

  const canonicalUrl = `${SITE_ORIGIN}/community/post/${post.id}`;
  const title = fitTitle(`${post.title} – SAINIWALAA`, 70);
  const description = fitDescription(getPlainExcerpt(post.body, 155), 158);
  const publishedIso = new Date(post.createdAt).toISOString();
  const modifiedIso = new Date(post.updatedAt || post.createdAt).toISOString();
  const excerpt280 = getPlainExcerpt(post.body, 280);
  const authorNode = {
    '@type': 'Person',
    name: post.authorDisplayName,
    url: `${SITE_ORIGIN}/community/@${post.authorUsername}`
  };

  document.title = title;
  upsertCanonical(canonicalUrl);
  upsertMeta('name', 'description', description);
  upsertMeta('name', 'keywords', post.tags.length > 0 ? post.tags.join(', ') : null);
  upsertMeta('name', 'robots', 'index, follow');

  upsertMeta('property', 'og:site_name', 'SAINIWALAA Deals');
  upsertMeta('property', 'og:type', 'article');
  upsertMeta('property', 'og:title', title);
  upsertMeta('property', 'og:description', description);
  upsertMeta('property', 'og:url', canonicalUrl);
  upsertMeta('property', 'og:image', ogImage);
  upsertMeta('property', 'article:published_time', publishedIso);
  upsertMeta('property', 'article:modified_time', modifiedIso);

  upsertMeta('name', 'twitter:card', 'summary_large_image');
  upsertMeta('name', 'twitter:title', title);
  upsertMeta('name', 'twitter:description', description);
  upsertMeta('name', 'twitter:image', ogImage);

  const primaryPostSchema =
    post.category === 'questions-answers'
      ? {
          '@type': 'QAPage',
          url: canonicalUrl,
          mainEntity: {
            '@type': 'Question',
            name: post.title,
            text: excerpt280,
            datePublished: publishedIso,
            dateModified: modifiedIso,
            answerCount: Math.max(0, commentsCount),
            author: authorNode
          }
        }
      : {
          '@type': 'DiscussionForumPosting',
          headline: post.title,
          text: excerpt280,
          url: canonicalUrl,
          datePublished: publishedIso,
          dateModified: modifiedIso,
          interactionStatistic: {
            '@type': 'InteractionCounter',
            interactionType: 'https://schema.org/CommentAction',
            userInteractionCount: Math.max(0, commentsCount)
          },
          author: authorNode
        };

  upsertJsonLd({
    '@context': 'https://schema.org',
    '@graph': [
      buildOrganizationJsonLd(),
      buildWebSiteJsonLd(),
      primaryPostSchema,
      {
        '@type': 'BreadcrumbList',
        itemListElement: [
          {
            '@type': 'ListItem',
            position: 1,
            name: 'Home',
            item: `${SITE_ORIGIN}/`
          },
          {
            '@type': 'ListItem',
            position: 2,
            name: 'Community',
            item: `${SITE_ORIGIN}/community`
          },
          {
            '@type': 'ListItem',
            position: 3,
            name: post.title,
            item: canonicalUrl
          }
        ]
      }
    ]
  });
}

export function updateCommunityProfileSeo(
  profile: CommunityUserProfile | null,
  approvedPostsCount: number,
  isLoading = false
): void {
  document.documentElement.lang = 'hi';
  const ogImage = `${SITE_ORIGIN}/og-deals-banner.png`;
  const currentPathname =
    typeof window !== 'undefined' && window.location.pathname
      ? window.location.pathname.replace(/\/+$/, '') || '/community'
      : '/community';

  if (isLoading) {
    const title = 'Member Profile – SAINIWALAA Community';
    const description = 'View member profile and community contributions on SAINIWALAA Community.';
    const selfUrl = `${SITE_ORIGIN}${currentPathname}`;
    document.title = title;
    upsertCanonical(selfUrl);
    upsertMeta('name', 'description', description);
    upsertMeta('name', 'robots', 'index, follow');
    upsertMeta('property', 'og:site_name', 'SAINIWALAA Deals');
    upsertMeta('property', 'og:type', 'profile');
    upsertMeta('property', 'og:title', title);
    upsertMeta('property', 'og:description', description);
    upsertMeta('property', 'og:url', selfUrl);
    upsertMeta('property', 'og:image', ogImage);
    return;
  }

  if (!profile) {
    const title = 'Profile Not Found – SAINIWALAA Community';
    const description = 'Requested community member profile was not found.';
    document.title = title;
    upsertCanonical(null);
    upsertMeta('name', 'description', description);
    upsertMeta('name', 'keywords', null);
    upsertMeta('name', 'robots', 'noindex, nofollow');
    upsertMeta('property', 'og:type', 'website');
    upsertMeta('property', 'og:title', title);
    upsertMeta('property', 'og:description', description);
    upsertMeta('property', 'og:url', null);
    upsertMeta('property', 'og:image', null);
    upsertMeta('name', 'twitter:card', 'summary');
    upsertMeta('name', 'twitter:title', null);
    upsertMeta('name', 'twitter:description', null);
    upsertMeta('name', 'twitter:image', null);
    upsertJsonLd({
      '@context': 'https://schema.org',
      '@graph': [buildOrganizationJsonLd(), buildWebSiteJsonLd()]
    });
    return;
  }

  const canonicalUrl = `${SITE_ORIGIN}/community/@${profile.username}`;
  const isThinProfile = approvedPostsCount === 0 && !profile.bio.trim();
  const title = fitTitle(`${profile.displayName} (@${profile.username}) – SAINIWALAA`, 70);
  const description = fitDescription(
    profile.bio.trim() ||
      `${profile.displayName} (@${profile.username}) member profile and discussions on SAINIWALAA Community.`,
    158
  );
  const sameAs = [
    profile.socialLinks.instagram,
    profile.socialLinks.facebook,
    profile.socialLinks.youtube,
    profile.socialLinks.website
  ].filter(Boolean);

  document.title = title;
  upsertCanonical(canonicalUrl);
  upsertMeta('name', 'description', description);
  upsertMeta('name', 'keywords', null);
  upsertMeta('name', 'robots', isThinProfile ? 'noindex, follow' : 'index, follow');

  upsertMeta('property', 'og:site_name', 'SAINIWALAA Deals');
  upsertMeta('property', 'og:type', 'profile');
  upsertMeta('property', 'og:title', title);
  upsertMeta('property', 'og:description', description);
  upsertMeta('property', 'og:url', canonicalUrl);
  upsertMeta('property', 'og:image', profile.avatarUrl || ogImage);

  upsertMeta('name', 'twitter:card', 'summary');
  upsertMeta('name', 'twitter:title', title);
  upsertMeta('name', 'twitter:description', description);
  upsertMeta('name', 'twitter:image', profile.avatarUrl || ogImage);

  upsertJsonLd({
    '@context': 'https://schema.org',
    '@graph': [
      buildOrganizationJsonLd(),
      buildWebSiteJsonLd(),
      {
        '@type': 'ProfilePage',
        url: canonicalUrl,
        mainEntity: {
          '@type': 'Person',
          name: profile.displayName,
          alternateName: `@${profile.username}`,
          description,
          ...(sameAs.length > 0 ? { sameAs } : {})
        }
      },
      {
        '@type': 'BreadcrumbList',
        itemListElement: [
          {
            '@type': 'ListItem',
            position: 1,
            name: 'Home',
            item: `${SITE_ORIGIN}/`
          },
          {
            '@type': 'ListItem',
            position: 2,
            name: 'Community',
            item: `${SITE_ORIGIN}/community`
          },
          {
            '@type': 'ListItem',
            position: 3,
            name: `@${profile.username}`,
            item: canonicalUrl
          }
        ]
      }
    ]
  });
}
