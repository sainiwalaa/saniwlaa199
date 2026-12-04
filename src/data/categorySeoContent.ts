import { Product } from '../types/deals';
import { normalizeMarket } from '../utils/productUtils';

export interface CategorySeoIntro {
  heading: string;
  summary: string;
  browsingTip: string;
}

const CATEGORY_COPY_BY_KEY: Record<string, { summary: string; browsingTip: string }> = {
  'fashion & clothing': {
    summary:
      'Browse everyday apparel, kurtis, shirts, tops, ethnic sets, and wardrobe essentials curated across online fashion marketplaces.',
    browsingTip:
      'Use the marketplace pills above to focus on Amazon, Flipkart, Meesho, or AJIO, or sort by Highest Discount and Price to compare apparel deals quickly.'
  },
  footwear: {
    summary:
      'Explore casual sneakers, lace-up walking shoes, juttis, and everyday footwear deals gathered from major Indian shopping stores.',
    browsingTip:
      'Open any listing to check available store details before choosing your preferred size and color on the seller website.'
  },
  shoes: {
    summary:
      'Discover men’s and everyday shoes, sneakers, and footwear offers listed with current deal prices and MRP comparisons.',
    browsingTip:
      'Sort by Price: Low to High or type a budget query such as "under 500" in the search bar to narrow down shoe options.'
  },
  'kitchen & appliances': {
    summary:
      'Find practical kitchen organizers, storage racks, table accessories, and home utility appliances compiled in one view.',
    browsingTip:
      'Click any product card to view its listed item details and visit the partner marketplace for full dimensions and seller policies.'
  },
  'mobiles & accessories': {
    summary:
      'Compare true wireless earbuds, audio gear, charging essentials, and mobile accessory listings from online electronics sellers.',
    browsingTip:
      'Use price sorting or search by brand or model keyword to quickly locate compatible accessories within your budget.'
  },
  mobiles: {
    summary:
      'View mobile-section gadgets and featured electronics deals currently tagged under the Mobiles category.',
    browsingTip:
      'Check the full product modal and destination store page to confirm specifications and live availability before ordering.'
  },
  'electronics & gadgets': {
    summary:
      'Browse useful home electronics, utility devices, and everyday tech offers curated from verified marketplace listings.',
    browsingTip:
      'Verify voltage, capacity, and warranty details directly on the merchant product page linked from each card.'
  },
  'health & wellness': {
    summary:
      'Explore personal care and daily wellness products collected from partner marketplaces with transparent price and discount highlights.',
    browsingTip:
      'Always review pack size, ingredients, and seller authenticity details on the destination marketplace before checkout.'
  },
  'grocery & daily needs': {
    summary:
      'Check everyday skincare, household care, and daily-use essentials offered at discounted deal prices.',
    browsingTip:
      'Compare net quantity and current MRP savings shown on each card before proceeding to the seller listing.'
  },
  'wall lamps': {
    summary:
      'Explore decorative and functional wall lighting options suited for living rooms, bedrooms, and indoor corners.',
    browsingTip:
      'Open the product link on the store page to verify bulb compatibility, mounting type, and shade material.'
  },
  smartwatches: {
    summary:
      'Browse watches and wristwear listings featured under the Smartwatches and timepiece section.',
    browsingTip:
      'Review strap style, display details, and seller warranty terms on the merchant listing prior to purchase.'
  },
  'toys & games': {
    summary:
      'Discover interactive toys and play items curated for gifting and kids’ entertainment from partner stores.',
    browsingTip:
      'Check recommended age guidance and battery or safety notes directly on the source marketplace page.'
  }
};

export function getCategorySeoIntro(category: string, categoryProducts: Product[]): CategorySeoIntro {
  const cleanCat = category.trim();
  const key = cleanCat.toLowerCase();
  const known = CATEGORY_COPY_BY_KEY[key];

  const markets = Array.from(
    new Set(
      categoryProducts
        .map(p => normalizeMarket(p.MARKET))
        .filter(m => m && m !== 'Online')
    )
  );
  const marketText =
    markets.length > 0 ? ` across ${markets.join(', ')}` : ' from partner marketplaces';

  if (known) {
    return {
      heading: `${cleanCat} Deals & Offers`,
      summary: known.summary,
      browsingTip:
        categoryProducts.length > 0
          ? `Showing ${categoryProducts.length} listing${categoryProducts.length === 1 ? '' : 's'}${marketText}. ${known.browsingTip}`
          : known.browsingTip
    };
  }

  return {
    heading: `${cleanCat} Deals & Offers`,
    summary: `Explore curated ${cleanCat} product listings${marketText}, organized with deal prices, MRP savings where available, and direct marketplace links.`,
    browsingTip:
      'Use the sort menu or marketplace filter pills to compare offers, and confirm live price and seller terms on the destination store before purchasing.'
  };
}
