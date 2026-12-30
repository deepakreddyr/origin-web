import { describe, it, expect } from 'vitest';
import { prepareCartItemsToApi } from '@/utilities/utils';
import { freeProduct, normalMultiUomProduct, ripenessProduct } from '@/__tests__/fixtures/cart';

// Regression coverage for non-basket lines. These expectations were captured
// against the implementation before the basket feature landed.
describe('prepareCartItemsToApi — existing behaviour', () => {
  it('emits one uom entry per in-cart variant of a multi-UOM product', () => {
    expect(prepareCartItemsToApi([normalMultiUomProduct()])).toEqual({
      items: [
        {
          item_code: 'APPLE01',
          uom: [
            { id: 345, qty: 2 },
            { id: 346, qty: 1 }
          ]
        }
      ]
    });
  });

  it('skips variants with zero quantity and products with no variants in cart', () => {
    const p = normalMultiUomProduct();
    p.multiple_uoms[1].cart_quantity = 0;
    const empty = normalMultiUomProduct();
    empty.item_code = 'EMPTY';
    empty.multiple_uoms.forEach((u) => (u.cart_quantity = 0));
    expect(prepareCartItemsToApi([p, empty]).items).toEqual([{ item_code: 'APPLE01', uom: [{ id: 345, qty: 2 }] }]);
  });

  it('explodes ripeness into separate entries and drops zero-qty ripeness', () => {
    expect(prepareCartItemsToApi([ripenessProduct()]).items).toEqual([
      {
        item_code: 'AVO01',
        uom: [
          { id: 801, qty: 2, ripeness_type: 'ripe' },
          { id: 801, qty: 1, ripeness_type: 'raw' }
        ]
      }
    ]);
  });

  it('excludes free items unless includeFreeItems is set', () => {
    expect(prepareCartItemsToApi([freeProduct()]).items).toEqual([]);
    expect(prepareCartItemsToApi([freeProduct()], true).items).toEqual([
      { item_code: 'FREE01', uom: [{ id: 991, qty: 1 }] }
    ]);
  });

  it('skips malformed entries', () => {
    expect(prepareCartItemsToApi([{ item_code: null }, { item_code: 'X' }]).items).toEqual([]);
  });
});

import { basketInCart } from '@/__tests__/fixtures/cart';

describe('prepareCartItemsToApi — baskets', () => {
  it('serializes picked children, ripeness_type null and item-level gift_text', () => {
    expect(prepareCartItemsToApi([basketInCart()]).items).toEqual([
      {
        item_code: 'GRAPEFRUIT-BSK',
        gift_text: 'this is a gift',
        uom: [
          {
            id: 9001,
            qty: 2,
            ripeness_type: null,
            basket_items: [
              { id: 12, cart_qty: 2 },
              { id: 13, cart_qty: 1 },
              { id: 14, cart_qty: 1 }
            ]
          }
        ]
      }
    ]);
  });

  it('omits gift_text when blank and drops zero-qty children', () => {
    const p = basketInCart({ gift_text: '   ' });
    p.multiple_uoms[0].basket.basket_items[0].cart_qty = 0;
    const [entry] = prepareCartItemsToApi([p]).items;
    expect(entry).not.toHaveProperty('gift_text');
    expect(entry.uom[0].basket_items).toEqual([
      { id: 13, cart_qty: 1 },
      { id: 14, cart_qty: 1 }
    ]);
  });

  it('falls back to product-level gift_text from the cart API', () => {
    const p: any = basketInCart({ gift_text: undefined });
    p.gift_text = 'api gift';
    expect(prepareCartItemsToApi([p]).items[0].gift_text).toBe('api gift');
  });

  it('full mixed cart: basket, ripeness, multi-UOM and normal lines all survive together', () => {
    const items = prepareCartItemsToApi([normalMultiUomProduct(), ripenessProduct(), basketInCart()]).items;
    expect(items.map((i: any) => i.item_code)).toEqual(['APPLE01', 'AVO01', 'GRAPEFRUIT-BSK']);
    expect(items[0]).toEqual({
      item_code: 'APPLE01',
      uom: [
        { id: 345, qty: 2 },
        { id: 346, qty: 1 }
      ]
    });
    expect(items[1].uom).toHaveLength(2);
    expect(items[0]).not.toHaveProperty('gift_text');
    expect(items[0].uom[0]).not.toHaveProperty('basket_items');
    expect(items[2].uom[0].basket_items).toHaveLength(3);
  });
});
