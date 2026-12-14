import { InfoPageSlug } from '../utils/urlUtils';

export interface InfoPageLink {
  label: string;
  href: string;
}

export interface InfoPageSection {
  heading: string;
  paragraphs: string[];
  bullets?: string[];
  links?: InfoPageLink[];
  notice?: string;
}

export interface InfoPageMeta {
  slug: InfoPageSlug;
  navLabel: string;
  title: string;
  seoTitle: string;
  seoDescription: string;
  schemaType: 'AboutPage' | 'ContactPage' | 'WebPage';
}

export const INFO_PAGES_META: Record<InfoPageSlug, InfoPageMeta> = {
  'about-us': {
    slug: 'about-us',
    navLabel: 'About Us',
    title: 'About SAINIWALAA Deals',
    seoTitle: 'About Us – SAINIWALAA Deals',
    seoDescription:
      'Learn what SAINIWALAA Deals offers, how visitors discover products across Amazon, Flipkart, Meesho and AJIO, and how to browse deals.',
    schemaType: 'AboutPage'
  },
  'contact-us': {
    slug: 'contact-us',
    navLabel: 'Contact Us',
    title: 'Contact Us',
    seoTitle: 'Contact Us – SAINIWALAA Deals',
    seoDescription:
      'How to reach SAINIWALAA Deals for website feedback, broken links, or general inquiries, and where to get marketplace order support.',
    schemaType: 'ContactPage'
  },
  'privacy-policy': {
    slug: 'privacy-policy',
    navLabel: 'Privacy Policy',
    title: 'Privacy Policy',
    seoTitle: 'Privacy Policy – SAINIWALAA Deals',
    seoDescription:
      'Read how SAINIWALAA Deals handles browser local storage, third-party data requests, and external marketplace links.',
    schemaType: 'WebPage'
  },
  'affiliate-disclosure': {
    slug: 'affiliate-disclosure',
    navLabel: 'Affiliate Disclosure',
    title: 'Affiliate Disclosure',
    seoTitle: 'Affiliate Disclosure – SAINIWALAA Deals',
    seoDescription:
      'Understand how affiliate links work on SAINIWALAA Deals, third-party seller pricing, and our editorial independence.',
    schemaType: 'WebPage'
  },
  'terms-and-conditions': {
    slug: 'terms-and-conditions',
    navLabel: 'Terms & Conditions',
    title: 'Terms and Conditions',
    seoTitle: 'Terms and Conditions – SAINIWALAA Deals',
    seoDescription:
      'Review the terms for using product listings, pricing information, and external marketplace links on SAINIWALAA Deals.',
    schemaType: 'WebPage'
  }
};

export function getInfoPageSections(
  slug: InfoPageSlug,
  liveCategories: string[],
  liveMarkets: string[]
): InfoPageSection[] {
  const categoryListText =
    liveCategories.length > 0
      ? liveCategories.join(', ')
      : 'clothing, footwear, kitchen appliances, electronics, and daily-need products';

  const marketListText =
    liveMarkets.length > 0 ? liveMarkets.join(', ') : 'Amazon, Flipkart, Meesho, and AJIO';

  switch (slug) {
    case 'about-us':
      return [
        {
          heading: 'What SAINIWALAA Deals Offers',
          paragraphs: [
            'SAINIWALAA Deals is an online product discovery and deals portal built to help Indian shoppers browse curated offers from multiple shopping platforms in one organized place. Instead of switching across separate store apps to compare listings, visitors can explore featured products, price drops, and category shelves from a single clean interface.',
            `Our active catalog currently organizes product listings across ${marketListText}, bringing together everyday essentials, fashion, footwear, home and kitchen products, electronics, and mobile accessories.`
          ]
        },
        {
          heading: 'How Visitors Discover Products and Deals',
          paragraphs: [
            'Every listing displayed on SAINIWALAA Deals includes the product title, listed price, MRP and percentage discount where available, marketplace label, and a direct link to view or purchase the item on the source marketplace.',
            'Visitors can narrow down listings in multiple ways:'
          ],
          bullets: [
            `Category browsing across live categories including ${categoryListText}.`,
            'Marketplace filters to focus on Amazon, Flipkart, Meesho, or AJIO listings.',
            'Smart search supporting English keywords, common spelling variations, Hindi and Hinglish terms, and budget queries such as "under 500" or price ranges like "300-600".',
            'Local wishlist saving so you can bookmark deals in your browser and revisit them later.'
          ]
        },
        {
          heading: 'How We Help Shoppers Before Buying',
          paragraphs: [
            'SAINIWALAA Deals acts as a discovery and comparison starting point rather than a direct seller or checkout store. Selecting any product card opens a detailed view displaying available item notes, estimated savings against MRP, and a verified outbound link to the merchant listing.',
            'Before completing any order, we encourage visitors to check the live price, size or variant options, seller ratings, delivery timelines, and return terms directly on the destination marketplace.'
          ]
        },
        {
          heading: 'Get in Touch',
          paragraphs: [
            'If you have questions about how the website works, spot an outdated link, or want to share general feedback about SAINIWALAA Deals, please visit our Contact Us page for guidance.'
          ]
        }
      ];

    case 'contact-us':
      return [
        {
          heading: 'Website Inquiries, Feedback & Broken Deal Reports',
          paragraphs: [
            'For general questions, suggestions, website feedback, or reporting an expired offer or broken deal link, please reach out to us on our official social media channels:',
            'When reporting an incorrect price or broken link, please share the product name or page URL so we can review and update the listing.'
          ],
          links: [
            {
              label: 'Instagram (@sainiwalaa.in)',
              href: 'https://www.instagram.com/sainiwalaa.in/'
            },
            {
              label: 'YouTube (@SAINIWALAA)',
              href: 'https://www.youtube.com/@SAINIWALAA'
            }
          ]
        },
        {
          heading: 'Orders, Delivery & Return Support',
          paragraphs: [
            'SAINIWALAA Deals does not process payments, ship orders, or manage customer returns. All purchases take place directly on third-party marketplaces such as Amazon, Flipkart, Meesho, or AJIO.',
            'If you need assistance with an order, payment status, warranty claim, cancellation, or refund, please contact the customer support team of the specific marketplace or seller where you completed your purchase.'
          ]
        }
      ];

    case 'privacy-policy':
      return [
        {
          heading: 'Overview',
          paragraphs: [
            'This Privacy Policy explains accurately how SAINIWALAA Deals operates and what technical data is stored or transmitted when you browse https://sainiwalaa-deals-27762.web.app/.'
          ]
        },
        {
          heading: 'Browser Local Storage We Actually Use',
          paragraphs: [
            'SAINIWALAA Deals does not require account creation, user login, or personal profile submission. To make browsing fast and keep your saved items available across refreshes, the application uses your browser’s localStorage on your own device for two purposes only:'
          ],
          bullets: [
            'Deal Feed Cache (sainiwalaa_deals_cache_v1): Stores the latest product, category, and banner catalog data locally for up to 15 minutes (with offline fallback) to reduce repeat network requests.',
            'Local Wishlist (sainiwalaa_wishlist_ids_v1): Stores the IDs of products you mark with the heart icon directly inside your browser so your saved list persists on your device.'
          ]
        },
        {
          heading: 'Cookies, Analytics & Advertising Status',
          paragraphs: [
            'At this time, SAINIWALAA Deals does not set custom application cookies, does not run Google Analytics or Firebase Analytics tracking scripts, and does not serve Google AdSense or third-party display advertising scripts.',
            'If analytics or advertising services are introduced in the future, this Privacy Policy will be updated accordingly before or at the time those services become active.'
          ]
        },
        {
          heading: 'External Requests & Third-Party Marketplaces',
          paragraphs: [
            'While loading pages, your browser fetches live product catalog data from our Google Apps Script feed, web fonts from Google Fonts, and product images hosted on third-party marketplace CDNs. Standard technical request information (such as your IP address and browser user-agent) may be processed by those hosting and CDN providers to deliver content.',
            'When you click "Buy Now" or any external product link, you leave SAINIWALAA Deals and visit an independent third-party marketplace (such as Amazon, Flipkart, Meesho, or AJIO). Those external websites operate under their own privacy policies, cookie practices, and terms of service, which SAINIWALAA Deals does not control.'
          ]
        },
        {
          heading: 'Managing Your Local Data',
          paragraphs: [
            'Because saved wishlist items and cached catalog data live solely inside your own browser storage, you can clear them at any time through your browser settings (Clear Site Data / Local Storage) or by removing items from your wishlist.'
          ]
        }
      ];

    case 'affiliate-disclosure':
      return [
        {
          heading: 'Use of Affiliate Links',
          paragraphs: [
            'SAINIWALAA Deals may include affiliate links on selected product listings, deal cards, and promotional banners. When you click an outbound store link and complete a qualifying purchase on a partner or third-party marketplace, SAINIWALAA Deals may earn a commission.',
            'Where applicable under the respective marketplace affiliate program terms, clicking an affiliate link does not add an extra fee to the buyer compared to visiting the seller directly.'
          ]
        },
        {
          heading: 'Third-Party Fulfillment & Pricing Control',
          paragraphs: [
            'All transactions, checkouts, shipping, customer support, and returns take place solely on the third-party marketplace or seller website. SAINIWALAA Deals does not sell inventory directly, handle payments, or fulfill deliveries.',
            'Product prices, discounts, coupon availability, stock status, and delivery terms are controlled entirely by the respective marketplace and seller and may change at any time after a listing is updated here.'
          ]
        },
        {
          heading: 'No Price or Ranking Guarantee',
          paragraphs: [
            'Listing a product or using an affiliate link does not constitute a guarantee that the item is the lowest-priced option available anywhere online or the best fit for your specific needs. Shoppers should verify live prices, specifications, seller ratings, and recent buyer reviews on the destination store prior to ordering.'
          ]
        }
      ];

    case 'terms-and-conditions':
      return [
        {
          heading: '1. Acceptance and Use of Information',
          paragraphs: [
            'By accessing and using SAINIWALAA Deals, you agree to use the website solely for lawful personal shopping research and deal discovery. Automated scraping, abusive traffic, or attempts to disrupt website availability are prohibited.'
          ]
        },
        {
          heading: '2. Product Information, Pricing & Availability',
          paragraphs: [
            'Product titles, prices, MRP figures, discount calculations, ratings, images, and descriptions shown on SAINIWALAA Deals are compiled from our catalog feed for informational convenience.',
            'Because third-party marketplaces update prices, promotions, and stock continuously, discrepancies may occur between the information shown here and the live merchant page. The final price, availability, and product specifications displayed on the merchant’s checkout page always govern your purchase.'
          ]
        },
        {
          heading: '3. Third-Party Links & External Seller Policies',
          paragraphs: [
            'SAINIWALAA Deals links to external shopping platforms such as Amazon, Flipkart, Meesho, and AJIO. We do not own, operate, or control those external websites and are not responsible for their content, payment processing, shipping speed, product quality, warranty coverage, or return policies.'
          ]
        },
        {
          heading: '4. Content & Intellectual Property',
          paragraphs: [
            'The SAINIWALAA Deals layout, original editorial copy, and site compilation are provided for visitor browsing. Third-party product names, brand trademarks, logos, and product images remain the property of their respective owners and marketplaces.'
          ]
        },
        {
          heading: '5. Limitation of Responsibility',
          paragraphs: [
            'SAINIWALAA Deals is provided on an "as-is" and "as-available" basis without warranties of any kind regarding uninterrupted availability or real-time pricing accuracy. To the extent permitted by applicable law, SAINIWALAA Deals shall not be liable for indirect or consequential losses arising from reliance on listed deal information or transactions conducted on third-party marketplaces.'
          ]
        }
      ];
  }
}
