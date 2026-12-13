import { BlogArticle } from '../types/blog';
import { BLOG_ARTICLES, getBlogCategoryById, SARKARI_ARTICLES } from '../data/blogData';
import {
  getDynamicArticleKeywords,
  getDynamicBlogIndexSeo,
  getDynamicSarkariHubSeo
} from '../data/seoKeywordMap';
import {
  getBlogArticlePath,
  getResourcesPath,
  getSarkariKaamPath,
  SITE_ORIGIN
} from '../utils/urlUtils';
import { upsertCanonical, upsertJsonLd, upsertMeta } from './dealsSeoService';

export { updateDocumentSeo } from './dealsSeoService';

export function updateBlogIndexSeo(): void {
  document.documentElement.lang = 'hi';

  const blogIndexSeo = getDynamicBlogIndexSeo(BLOG_ARTICLES);
  const canonicalUrl = `${SITE_ORIGIN}${getResourcesPath()}`;
  const title = blogIndexSeo.title;
  const description = blogIndexSeo.description;
  const ogImage = `${SITE_ORIGIN}/blog/rajasthan-sso-id.svg`;
  const hasUrlQueryParams =
    typeof window !== 'undefined' && window.location.search.trim().length > 1;

  document.title = title;
  upsertCanonical(canonicalUrl);
  upsertMeta('name', 'description', description);
  upsertMeta('name', 'keywords', blogIndexSeo.keywords.join(', '));
  upsertMeta('name', 'robots', hasUrlQueryParams ? 'noindex, follow' : 'index, follow');

  upsertMeta('property', 'og:site_name', 'SAINIWALAA Deals');
  upsertMeta('property', 'og:type', 'website');
  upsertMeta('property', 'og:title', title);
  upsertMeta('property', 'og:description', description);
  upsertMeta('property', 'og:url', canonicalUrl);
  upsertMeta('property', 'og:image', ogImage);
  upsertMeta('property', 'product:price:amount', null);
  upsertMeta('property', 'product:price:currency', null);

  upsertMeta('name', 'twitter:card', 'summary_large_image');
  upsertMeta('name', 'twitter:title', title);
  upsertMeta('name', 'twitter:description', description);
  upsertMeta('name', 'twitter:image', ogImage);

  upsertMeta('property', 'article:published_time', null);
  upsertMeta('property', 'article:modified_time', null);

  upsertJsonLd({
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'Organization',
        name: 'SAINIWALAA Deals',
        url: `${SITE_ORIGIN}/`,
        logo: `${SITE_ORIGIN}/favicon.svg`
      },
      {
        '@type': 'WebSite',
        name: 'SAINIWALAA Deals',
        url: `${SITE_ORIGIN}/`
      },
      {
        '@type': 'Blog',
        name: 'SAINIWALAA हिंदी ज्ञान ब्लॉग और उपयोगी वेबसाइट्स',
        description,
        url: canonicalUrl,
        inLanguage: 'hi',
        keywords: blogIndexSeo.keywords
      },
      {
        '@type': 'ItemList',
        name: 'SAINIWALAA Hindi Knowledge Guides',
        itemListElement: BLOG_ARTICLES.map((article, idx) => ({
          '@type': 'ListItem',
          position: idx + 1,
          name: article.title,
          url: `${SITE_ORIGIN}${getBlogArticlePath(article.slug)}`
        }))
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
            name: 'Blog & Useful Websites',
            item: canonicalUrl
          }
        ]
      }
    ]
  });
}

export function updateSarkariKaamHubSeo(): void {
  document.documentElement.lang = 'hi';

  const sarkariHubSeo = getDynamicSarkariHubSeo(SARKARI_ARTICLES);
  const canonicalUrl = `${SITE_ORIGIN}${getSarkariKaamPath()}`;
  const title = sarkariHubSeo.title;
  const description = sarkariHubSeo.description;
  const ogImage = `${SITE_ORIGIN}/blog/sarkari-kaam-hub.svg`;
  const hasUrlQueryParams =
    typeof window !== 'undefined' && window.location.search.trim().length > 1;

  document.title = title;
  upsertCanonical(canonicalUrl);
  upsertMeta('name', 'description', description);
  upsertMeta('name', 'keywords', sarkariHubSeo.keywords.join(', '));
  upsertMeta('name', 'robots', hasUrlQueryParams ? 'noindex, follow' : 'index, follow');

  upsertMeta('property', 'og:site_name', 'SAINIWALAA Deals');
  upsertMeta('property', 'og:type', 'website');
  upsertMeta('property', 'og:title', title);
  upsertMeta('property', 'og:description', description);
  upsertMeta('property', 'og:url', canonicalUrl);
  upsertMeta('property', 'og:image', ogImage);
  upsertMeta('property', 'product:price:amount', null);
  upsertMeta('property', 'product:price:currency', null);

  upsertMeta('name', 'twitter:card', 'summary_large_image');
  upsertMeta('name', 'twitter:title', title);
  upsertMeta('name', 'twitter:description', description);
  upsertMeta('name', 'twitter:image', ogImage);

  upsertMeta('property', 'article:published_time', null);
  upsertMeta('property', 'article:modified_time', null);

  upsertJsonLd({
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'Organization',
        name: 'SAINIWALAA Deals',
        url: `${SITE_ORIGIN}/`,
        logo: `${SITE_ORIGIN}/favicon.svg`
      },
      {
        '@type': 'WebSite',
        name: 'SAINIWALAA Deals',
        url: `${SITE_ORIGIN}/`
      },
      {
        '@type': 'CollectionPage',
        name: 'Sarkari Kaam – सरकारी काम और Online Citizen Services',
        description,
        url: canonicalUrl,
        inLanguage: 'hi',
        keywords: sarkariHubSeo.keywords
      },
      {
        '@type': 'ItemList',
        name: 'Verified Government Citizen Services Guides',
        itemListElement: SARKARI_ARTICLES.map((article, idx) => ({
          '@type': 'ListItem',
          position: idx + 1,
          name: article.title,
          url: `${SITE_ORIGIN}${getBlogArticlePath(article.slug)}`
        }))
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
            name: 'Blog & Useful Websites',
            item: `${SITE_ORIGIN}${getResourcesPath()}`
          },
          {
            '@type': 'ListItem',
            position: 3,
            name: 'Sarkari Kaam',
            item: canonicalUrl
          }
        ]
      }
    ]
  });
}

export function updateBlogArticleSeo(article: BlogArticle | undefined | null): void {
  document.documentElement.lang = 'hi';

  if (!article) {
    const fallbackUrl = `${SITE_ORIGIN}${getResourcesPath()}`;
    const title = 'लेख नहीं मिला – SAINIWALAA ज्ञान ब्लॉग';
    const description = 'यह ब्लॉग लेख उपलब्ध नहीं है। SAINIWALAA ज्ञान ब्लॉग पर अन्य उपयोगी हिंदी गाइड पढ़ें।';

    document.title = title;
    upsertCanonical(fallbackUrl);
    upsertMeta('name', 'description', description);
    upsertMeta('name', 'keywords', null);
    upsertMeta('name', 'robots', 'noindex, follow');
    upsertMeta('property', 'og:type', 'website');
    upsertMeta('property', 'og:title', title);
    upsertMeta('property', 'og:description', description);
    upsertMeta('property', 'og:url', fallbackUrl);
    upsertMeta('property', 'og:image', null);
    upsertMeta('property', 'product:price:amount', null);
    upsertMeta('property', 'product:price:currency', null);
    upsertMeta('name', 'twitter:card', 'summary');
    upsertMeta('name', 'twitter:title', title);
    upsertMeta('name', 'twitter:description', description);
    upsertMeta('name', 'twitter:image', null);
    upsertJsonLd({
      '@context': 'https://schema.org',
      '@graph': [
        {
          '@type': 'Organization',
          name: 'SAINIWALAA Deals',
          url: `${SITE_ORIGIN}/`,
          logo: `${SITE_ORIGIN}/favicon.svg`
        },
        {
          '@type': 'WebSite',
          name: 'SAINIWALAA Deals',
          url: `${SITE_ORIGIN}/`
        }
      ]
    });
    return;
  }

  const canonicalUrl = `${SITE_ORIGIN}${getBlogArticlePath(article.slug)}`;
  const imageUrl = article.image.startsWith('http') ? article.image : `${SITE_ORIGIN}${article.image}`;
  const dynamicKeywords = getDynamicArticleKeywords(article);
  const categoryMeta = getBlogCategoryById(article.categoryId);
  const hasUrlQueryParams =
    typeof window !== 'undefined' && window.location.search.trim().length > 1;

  document.title = article.seoTitle;
  upsertCanonical(canonicalUrl);
  upsertMeta('name', 'description', article.seoDescription);
  upsertMeta('name', 'keywords', dynamicKeywords.join(', '));
  upsertMeta('name', 'robots', hasUrlQueryParams ? 'noindex, follow' : 'index, follow');

  upsertMeta('property', 'og:site_name', 'SAINIWALAA Deals');
  upsertMeta('property', 'og:type', 'article');
  upsertMeta('property', 'og:title', article.seoTitle);
  upsertMeta('property', 'og:description', article.seoDescription);
  upsertMeta('property', 'og:url', canonicalUrl);
  upsertMeta('property', 'og:image', imageUrl);
  upsertMeta('property', 'article:published_time', article.publishedAt);
  upsertMeta('property', 'article:modified_time', article.updatedAt);
  upsertMeta('property', 'product:price:amount', null);
  upsertMeta('property', 'product:price:currency', null);

  upsertMeta('name', 'twitter:card', 'summary_large_image');
  upsertMeta('name', 'twitter:title', article.seoTitle);
  upsertMeta('name', 'twitter:description', article.seoDescription);
  upsertMeta('name', 'twitter:image', imageUrl);

  const breadcrumbElements: Record<string, unknown>[] = [
    {
      '@type': 'ListItem',
      position: 1,
      name: 'Home',
      item: `${SITE_ORIGIN}/`
    },
    {
      '@type': 'ListItem',
      position: 2,
      name: 'Blog & Useful Websites',
      item: `${SITE_ORIGIN}${getResourcesPath()}`
    }
  ];

  if (article.categoryId === 'sarkari-kaam') {
    breadcrumbElements.push({
      '@type': 'ListItem',
      position: 3,
      name: 'Sarkari Kaam',
      item: `${SITE_ORIGIN}${getSarkariKaamPath()}`
    });
    breadcrumbElements.push({
      '@type': 'ListItem',
      position: 4,
      name: article.title,
      item: canonicalUrl
    });
  } else {
    breadcrumbElements.push({
      '@type': 'ListItem',
      position: 3,
      name: article.title,
      item: canonicalUrl
    });
  }

  const graphNodes: Record<string, unknown>[] = [
    {
      '@type': 'Organization',
      name: 'SAINIWALAA Deals',
      url: `${SITE_ORIGIN}/`,
      logo: `${SITE_ORIGIN}/favicon.svg`
    },
    {
      '@type': 'Article',
      headline: article.title,
      description: article.seoDescription,
      articleSection: categoryMeta ? categoryMeta.title : article.categoryId,
      keywords: dynamicKeywords.join(', '),
      image: [imageUrl],
      datePublished: article.publishedAt,
      dateModified: article.updatedAt,
      inLanguage: 'hi',
      mainEntityOfPage: {
        '@type': 'WebPage',
        '@id': canonicalUrl
      },
      author: {
        '@type': 'Organization',
        name: 'SAINIWALAA Deals Editorial'
      },
      publisher: {
        '@type': 'Organization',
        name: 'SAINIWALAA Deals',
        logo: {
          '@type': 'ImageObject',
          url: `${SITE_ORIGIN}/favicon.svg`
        }
      }
    },
    {
      '@type': 'BreadcrumbList',
      itemListElement: breadcrumbElements
    }
  ];

  if (article.faqs && article.faqs.length > 0) {
    graphNodes.push({
      '@type': 'FAQPage',
      mainEntity: article.faqs.map(faq => ({
        '@type': 'Question',
        name: faq.question,
        acceptedAnswer: {
          '@type': 'Answer',
          text: faq.answer
        }
      }))
    });
  }

  upsertJsonLd({
    '@context': 'https://schema.org',
    '@graph': graphNodes
  });
}
