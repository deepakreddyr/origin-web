// Mock of the Latitude Series endpoints (same response shapes as the Laravel resources),
// for testing the subscription box flow without subscription data in the backend:
//   /subscriptionbox            -> GET .../categories/20/sub-categories/103   (baskets)
//   /subscriptionbox/build?basket=<id> -> GET .../items/<id>                  (detail + continents)
// Basket ids: 901 (fruit), 902 (vegetable), 903 (mixed).
//
// usage: PORT=8020 node scripts/latitude/mock-api.js
// then run the app with NEXT_PUBLIC_BACKEND_API_URL=http://127.0.0.1:8020
// Every GET is logged with a running count, so you can see exactly how many API calls a visit makes.
const http = require('http');

const img = (id) => `https://images.unsplash.com/${id}?auto=format&fit=crop&w=900&q=80`;

const uom = (variant, unit, weight, price, single, harvest, isDefault = false) => ({
  variant_id: variant,
  uom_id: variant,
  unit,
  weight,
  minimum_quantity: 1,
  maximum_quantity: 10,
  stepper_quantity: 1,
  is_visible: true,
  is_available: true,
  is_default: isDefault,
  single_price: single,
  price,
  original_price: Math.round(price * 1.15),
  per_delivery: Math.round(price / 4),
  formatted_price: `₹${price}`,
  cart_quantity: 0,
  conversion_text: null,
  ripeness_types: null,
  cart_ripeness: [],
  market_price: Math.round(price * 1.15),
  harvest_items: harvest
});

// same fields as the admin harvest manifest: produce name, weight, varieties, tag, included, swappable
const h = (title, weight, description = '', tag = null, isSwappable = false) => ({
  title,
  weight,
  icon: null,
  description,
  tag,
  isAlwaysIncluded: !isSwappable,
  isSwappable
});

const baskets = {
  901: {
    name: 'Orchard Fruit Basket',
    basket_type: 'fruit',
    image: img('photo-1610832958506-aa56368176cf'),
    desc: 'Juicy seasonal fruit for snacking, smoothies and lunchboxes.',
    harvest: [
      h('Shimla Apples', '1kg'),
      h('Nagpur Oranges', '1kg'),
      h('Robusta Bananas', '6 pcs'),
      h('Pomegranate', '500g'),
      h('Guava', '500g')
    ]
  },
  902: {
    name: 'Heritage Vegetable Basket',
    basket_type: 'vegetable',
    image: img('photo-1540420773420-3366772f4999'),
    desc: 'Staple greens, roots and aromatics for a week of home cooking.',
    harvest: [
      h('Heritage Greens', '800g'),
      h('Pahari Potato', '1kg'),
      h('Vine Tomatoes', '500g'),
      h('Red Onion', '1kg'),
      h('Carrots', '500g')
    ]
  },
  903: {
    name: 'Curated Mixed Basket',
    basket_type: 'mixed',
    image: img('photo-1542838132-92c53300491e'),
    desc: 'The best of both: cook with it and snack on it.',
    harvest: [
      h('Heritage Greens & Roots', '800g', 'Palak, Methi, Beetroot', 'Daily Staple'),
      h('Vine Tomatoes', '500g', 'Desi and cherry'),
      h('Shimla Apples', '500g', 'Royal Delicious'),
      h('Robusta Bananas', '4 pcs', 'Naturally ripened', 'Swap for papaya', true),
      h('Aromatics', '250g', 'Ginger, garlic, curry leaves')
    ]
  }
};

const item = (id) => {
  const b = baskets[id];
  const base = id * 10;
  return {
    id,
    item_code: `SUB${id}`,
    name: b.name,
    display_title: b.name,
    basket_type: b.basket_type,
    item_description: b.desc,
    image: b.image,
    website_image: null,
    multiple_images: [b.image],
    tag_url: null,
    tags: ['LATITUDE SERIES'],
    bg_color: '#F9F0DA',
    is_collaborate_item: false,
    title: "THIS WEEK'S SELECTION:",
    description: b.desc,
    provider_id: null,
    navigation: { to: `/api/v5/public/skip-login/items/${id}` },
    is_greyed: false,
    is_available: true,
    is_orderable: true,
    is_subscription: true,
    subscription_details: { title: 'Monthly Crate', description: '4 Sunday Deliveries', discount_label: 'SAVE 15%' },
    single_trail: { title: 'Single Trial', description: 'One-off Sunday' },
    ratings: { review_count: 318, average_ratings: 4.9 },
    multiple_uoms: [
      uom(base + 1, 'Family 2', '4kg', 1599, 449, b.harvest, true),
      uom(base + 2, 'Family 3', '6kg', 2199, 619, b.harvest),
      uom(base + 3, 'Family 4', '8kg', 2799, 789, b.harvest)
    ],
    // served with the item detail: the plan page needs no other call
    continents
  };
};

const teaser = (title, origin_country, partner_brand, image, is_mystery = false) => ({
  title,
  origin_country,
  partner_brand,
  image: image ? img(image) : null,
  is_mystery
});

const continents = [
  {
    id: 1,
    name: 'Asia',
    slug: 'asia',
    tagline: 'Tropical sweetness from the East',
    description: 'Fragrant fruit and pantry finds from across the continent.',
    image: null,
    accent_color: '#C25E2E',
    teasers: [
      teaser('Thai Mangosteen', 'Thailand', null, 'photo-1591073113125-e46713c829ed'),
      teaser('Japanese Yuzu', 'Japan', null, null, true),
      teaser('Gochujang', 'South Korea', 'Seoul Pantry', null)
    ]
  },
  {
    id: 2,
    name: 'Europe',
    slug: 'europe',
    tagline: 'Orchard classics and artisan pantry',
    description: 'Crisp orchard fruit, aged cheese and slow-baked bread.',
    image: null,
    accent_color: '#619269',
    teasers: [
      teaser('Aged Gouda', 'Netherlands', 'Kaasmakers', 'photo-1486297678162-eb2a19b0a32d'),
      teaser('Mystery pick', 'Italy', null, 'photo-1528825871115-3581a5387919', true),
      teaser('Sourdough Boule', 'France', 'Maison Pain', 'photo-1509440159596-0249088772ff')
    ]
  },
  {
    id: 3,
    name: 'North America',
    slug: 'north-america',
    tagline: 'Crisp, bold and sun-ripened',
    description: 'Washington apples, Californian citrus and smoky sauces.',
    image: null,
    accent_color: '#1F5F8B',
    teasers: [
      teaser('Washington Red Apples', 'USA', null, 'photo-1560806887-1e4cd0b6cbd6'),
      teaser('Smoky BBQ Sauce', 'USA', 'Lone Pine', null, true)
    ]
  },
  {
    id: 4,
    name: 'South America',
    slug: 'south-america',
    tagline: 'Andean heights to Amazon warmth',
    description: 'Avocados, dragon fruit and Andean grains.',
    image: null,
    accent_color: '#F5A623',
    teasers: []
  }
];

const routes = {
  // the /subscriptionbox listing: every basket in the subscription category
  '/api/v5/public/skip-login/categories/20/sub-categories/103': () => ({
    items: Object.keys(baskets).map((id) => {
      const { continents: _continents, ...listed } = item(Number(id));
      return { ...listed, item_name: listed.display_title };
    })
  }),
  // kept for the mobile app; the website does not call it
  '/api/v5/public/skip-login/subscription/continents': () => ({ data: continents })
};
let hits = 0;

http
  .createServer((req, res) => {
    res.setHeader('Access-Control-Allow-Origin', '*');
    res.setHeader('Access-Control-Allow-Headers', '*');
    if (req.method === 'OPTIONS') return res.end();
    const path = req.url.split('?')[0];
    if (req.method === 'GET') console.log(`#${++hits} ${path}`);
    const itemMatch = path.match(/^\/api\/v5\/public\/skip-login\/items\/(\d+)$/);
    const body = routes[path]
      ? routes[path]()
      : itemMatch && baskets[itemMatch[1]]
        ? { data: item(Number(itemMatch[1])) }
        : null;
    res.setHeader('Content-Type', 'application/json');
    res.statusCode = body ? 200 : 404;
    res.end(JSON.stringify(body || { message: 'not mocked' }));
  })
  .listen(Number(process.env.PORT || 8020), () => console.log(`mock api on ${process.env.PORT || 8020}`));
