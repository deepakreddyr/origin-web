// Shared cart fixtures. Shapes mirror the v5 cart / item-detail API responses.
import type { BasketItem } from '@/utilities/basket';

const baseUom = {
  market_price: 0,
  maximum_quantity: 10,
  minimum_quantity: 1,
  stepper_quantity: 1,
  uom_id: 1,
  conversion_text: '',
  is_available: true,
  is_default: true,
  is_visible: true,
  ripeness_types: null,
  cart_ripeness: undefined
};

export const basketChildren = (): BasketItem[] => [
  {
    id: 12,
    parent_id: 501,
    child_id: 77,
    name: 'Onion Indian',
    image: 'onion.png',
    uom: 'Pack (500g)',
    price: '300.00',
    min_qty: 1,
    max_qty: 3,
    uom_conversion_in_grams: 500,
    cart_qty: 0,
    is_available: true
  },
  {
    id: 13,
    parent_id: 501,
    child_id: 78,
    name: 'Kiwi Golden Zespri- New Zealand',
    image: 'kiwi.png',
    uom: 'Kg',
    price: '200.00',
    min_qty: 1,
    max_qty: 2,
    uom_conversion_in_grams: 200,
    cart_qty: 0,
    is_available: true
  },
  {
    id: 14,
    parent_id: 501,
    child_id: 79,
    name: 'Habanero Chilli',
    image: 'habanero.png',
    uom: '250g',
    price: '500.00',
    min_qty: 1,
    max_qty: 4,
    uom_conversion_in_grams: 250,
    cart_qty: 0,
    is_available: true
  },
  {
    id: 15,
    parent_id: 501,
    child_id: 80,
    name: 'Out of stock Mango',
    image: 'mango.png',
    uom: '1 piece',
    price: '150.00',
    min_qty: 1,
    max_qty: 0,
    uom_conversion_in_grams: 300,
    cart_qty: 0,
    is_available: false
  }
];

/** Picks used in the mobile screenshots: Onion ×2, Kiwi ×1, Habanero ×1 → 1.45Kg, ₹1395/basket. */
export const screenshotPicks = (): BasketItem[] =>
  basketChildren().map((c) => ({ ...c, cart_qty: ({ 12: 2, 13: 1, 14: 1 } as any)[c.id] || 0 }));

export const basketUom = (overrides: any = {}): any => ({
  ...baseUom,
  variant_id: 9001,
  cart_quantity: 0,
  price: 95,
  maximum_quantity: 5,
  unit: '1 piece',
  basket: { capacity: 2000, basket_items: basketChildren() },
  ...overrides
});

export const basketProduct = (uomOverrides: any = {}): any => ({
  id: 501,
  item_code: 'GRAPEFRUIT-BSK',
  name: 'Grapefruit',
  image: 'grapefruit.png',
  bg_color: '',
  is_available: true,
  is_greyed: false,
  is_orderable: true,
  navigation: { to: '' },
  tag_url: null,
  type: 'basket',
  multiple_uoms: [basketUom(uomOverrides)]
});

export const normalMultiUomProduct = () => ({
  id: 601,
  item_code: 'APPLE01',
  name: 'Apple',
  image: 'apple.png',
  bg_color: '',
  is_available: true,
  is_greyed: false,
  is_orderable: true,
  navigation: { to: '' },
  tag_url: null,
  multiple_uoms: [
    { ...baseUom, variant_id: 345, cart_quantity: 2, price: 120, market_price: 150, unit: '500g' },
    { ...baseUom, variant_id: 346, cart_quantity: 1, price: 220, unit: '1Kg', is_default: false }
  ]
});

export const ripenessProduct = () => ({
  id: 701,
  item_code: 'AVO01',
  name: 'Avocado',
  image: 'avo.png',
  bg_color: '',
  is_available: true,
  is_greyed: false,
  is_orderable: true,
  navigation: { to: '' },
  tag_url: null,
  multiple_uoms: [
    {
      ...baseUom,
      variant_id: 801,
      cart_quantity: 3,
      price: 100,
      unit: '1 piece',
      ripeness_types: ['ripe', 'raw'],
      cart_ripeness: [
        { ripeness_type: 'ripe', qty: '2' },
        { ripeness_type: 'raw', qty: '1' },
        { ripeness_type: 'semi', qty: '0' }
      ]
    }
  ]
});

export const freeProduct = () => ({
  id: 901,
  item_code: 'FREE01',
  name: 'Free Coriander',
  image: 'cor.png',
  bg_color: '',
  is_available: true,
  is_greyed: false,
  is_orderable: true,
  navigation: { to: '' },
  tag_url: null,
  isFreeItem: true,
  free: true,
  isFree: true,
  multiple_uoms: [{ ...baseUom, variant_id: 991, cart_quantity: 1, price: 0, unit: '1 bunch' }]
});

/** A basket line as it lives in the cart: 2 baskets with the screenshot picks and a gift message. */
export const basketInCart = (overrides: any = {}) =>
  basketProduct({
    cart_quantity: 2,
    gift_text: 'this is a gift',
    basket: { capacity: 2000, basket_items: screenshotPicks().filter((c) => c.cart_qty > 0) },
    ...overrides
  });
