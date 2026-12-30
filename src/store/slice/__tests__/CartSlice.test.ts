import { describe, it, expect } from 'vitest';
import reducer, {
  addItemToCart,
  increaseQuantity,
  decreaseQuantity,
  removeItemFromCart,
  setCartItems,
  setCouponDetails
} from '@/store/slice/CartSlice';
import { normalMultiUomProduct, ripenessProduct } from '@/__tests__/fixtures/cart';

const init = () => reducer(undefined, { type: '@@init' });
const withItems = (items: any[]) => reducer(init(), setCartItems(items));

describe('CartSlice — existing behaviour', () => {
  it('totals a multi-UOM product and counts each UOM as a line', () => {
    const s = withItems([normalMultiUomProduct()]);
    expect(s.totalPrice).toBe(2 * 120 + 220);
    expect(s.totalOriginalPrice).toBe(2 * 150 + 220);
    expect(s.totalQuantity).toBe(2);
    expect(s.amountToPay).toBe(460);
  });

  it('changing one UOM does not touch its sibling', () => {
    let s = withItems([normalMultiUomProduct()]);
    s = reducer(s, increaseQuantity({ varientId: 345, stepperQuantity: 1, selectedRipenessType: null }));
    expect(s.items[0].multiple_uoms.find((u) => u.variant_id === 345)!.cart_quantity).toBe(3);
    expect(s.items[0].multiple_uoms.find((u) => u.variant_id === 346)!.cart_quantity).toBe(1);
  });

  it('respects maximum_quantity on increase', () => {
    let s = withItems([normalMultiUomProduct()]);
    s = reducer(s, increaseQuantity({ varientId: 345, stepperQuantity: 9, selectedRipenessType: null }));
    expect(s.items[0].multiple_uoms[0].cart_quantity).toBe(2);
  });

  it('removes a UOM at zero and the product when empty', () => {
    let s = withItems([normalMultiUomProduct()]);
    s = reducer(s, decreaseQuantity({ varientId: 346, stepperQuantity: 1, selectedRipenessType: null }));
    expect(s.items[0].multiple_uoms).toHaveLength(1);
    s = reducer(s, removeItemFromCart({ varientId: 345, selectedRipenessType: null }));
    expect(s.items).toHaveLength(0);
  });

  it('keeps ripeness quantities and cart_quantity in sync', () => {
    let s = withItems([ripenessProduct()]);
    const uom = () => s.items[0].multiple_uoms[0];
    expect(uom().cart_ripeness).toHaveLength(2); // zero-qty "semi" cleaned
    expect(uom().cart_quantity).toBe(3);
    expect(s.totalQuantity).toBe(2); // one line per ripeness
    s = reducer(s, increaseQuantity({ varientId: 801, stepperQuantity: 1, selectedRipenessType: 'raw' }));
    expect(uom().cart_ripeness!.find((r) => r.ripeness_type === 'raw')!.qty).toBe('2');
    expect(uom().cart_quantity).toBe(4);
    s = reducer(s, removeItemFromCart({ varientId: 801, selectedRipenessType: 'ripe' }));
    expect(uom().cart_quantity).toBe(2);
    expect(s.totalPrice).toBe(200);
  });

  it('adds a new product and a new ripeness entry', () => {
    const p = ripenessProduct();
    let s = reducer(
      init(),
      addItemToCart({
        product: p,
        selectedUOM: { ...p.multiple_uoms[0], stepper_quantity: 1 },
        selectedRipenessType: 'ripe'
      })
    );
    s = reducer(
      s,
      addItemToCart({
        product: p,
        selectedUOM: { ...p.multiple_uoms[0], stepper_quantity: 1 },
        selectedRipenessType: 'raw'
      })
    );
    expect(s.items[0].multiple_uoms[0].cart_ripeness).toHaveLength(2);
    expect(s.items[0].multiple_uoms[0].cart_quantity).toBe(2);
  });

  it('applies coupon discount to amountToPay', () => {
    let s = withItems([normalMultiUomProduct()]);
    s = reducer(
      s,
      setCouponDetails({ id: 1, code: 'SAVE75', discount_type: 'fixed', discount: 75, min_cart_value: 100 })
    );
    expect(s.discountAmount).toBe(75);
    expect(s.amountToPay).toBe(385);
  });

  it('persists the cleaned cart to localStorage', () => {
    withItems([normalMultiUomProduct()]);
    expect(JSON.parse(localStorage.getItem('cart_items')!)[0].item_code).toBe('APPLE01');
  });
});

import { upsertBasket, setCartMinimum } from '@/store/slice/CartSlice';
import { basketInCart, basketProduct, screenshotPicks, freeProduct } from '@/__tests__/fixtures/cart';

const confirmBasket = (state: any, overrides: any = {}) =>
  reducer(
    state,
    upsertBasket({
      product: basketProduct(),
      variantId: 9001,
      qty: 2,
      basketItems: screenshotPicks(),
      giftText: 'this is a gift',
      ...overrides
    })
  );

describe('CartSlice — baskets', () => {
  it('upsertBasket adds a basket line with only the picked children', () => {
    const s = confirmBasket(init());
    const uom = s.items[0].multiple_uoms[0];
    expect(uom.cart_quantity).toBe(2);
    expect(uom.basket!.capacity).toBe(2000);
    expect(uom.basket!.basket_items.map((i) => i.id)).toEqual([12, 13, 14]);
    expect(uom.gift_text).toBe('this is a gift');
    expect(uom.cart_ripeness).toBeUndefined();
  });

  it('totals use (basket price + children) × basket count', () => {
    const s = confirmBasket(init());
    expect(s.totalPrice).toBe(2790);
    expect(s.totalOriginalPrice).toBe(2790);
    expect(s.amountToPay).toBe(2790);
    expect(s.totalQuantity).toBe(1);
  });

  it('editing replaces children, count and gift in place', () => {
    let s = confirmBasket(init());
    const picks = screenshotPicks().map((c) => (c.id === 12 ? { ...c, cart_qty: 3 } : c));
    s = confirmBasket(s, { basketItems: picks, giftText: null, qty: 2 });
    expect(s.items).toHaveLength(1);
    expect(s.items[0].multiple_uoms).toHaveLength(1);
    expect(s.totalPrice).toBe(3390);
    expect(s.items[0].multiple_uoms[0].gift_text).toBeNull();
  });

  it('qty 0 removes the basket; qty 0 on a new basket is a no-op', () => {
    let s = confirmBasket(init());
    s = confirmBasket(s, { qty: 0 });
    expect(s.items).toHaveLength(0);
    s = confirmBasket(init(), { qty: 0 });
    expect(s.items).toHaveLength(0);
  });

  it('leaves other products untouched', () => {
    let s = withItems([normalMultiUomProduct(), ripenessProduct()]);
    const before = JSON.stringify(s.items);
    s = confirmBasket(s);
    expect(JSON.stringify(s.items.slice(0, 2))).toBe(before);
    expect(s.totalPrice).toBe(460 + 300 + 2790);
  });

  it('basket count steppers keep children and gift text', () => {
    let s = confirmBasket(init());
    s = reducer(s, increaseQuantity({ varientId: 9001, stepperQuantity: 1, selectedRipenessType: null }));
    let uom = s.items[0].multiple_uoms[0];
    expect(uom.cart_quantity).toBe(3);
    expect(uom.basket!.basket_items).toHaveLength(3);
    expect(uom.gift_text).toBe('this is a gift');
    expect(s.totalPrice).toBe(3 * 1395);
    s = reducer(s, decreaseQuantity({ varientId: 9001, stepperQuantity: 1, selectedRipenessType: null }));
    uom = s.items[0].multiple_uoms[0];
    expect(uom.cart_quantity).toBe(2);
    expect(uom.basket!.basket_items).toHaveLength(3);
  });

  it('basket count respects maximum_quantity', () => {
    let s = confirmBasket(init(), { qty: 5 });
    s = reducer(s, increaseQuantity({ varientId: 9001, stepperQuantity: 1, selectedRipenessType: null }));
    expect(s.items[0].multiple_uoms[0].cart_quantity).toBe(5);
  });

  it('setCartItems keeps basket data and lifts item-level gift_text onto the uom', () => {
    const { gift_text, ...uomNoGift } = basketInCart().multiple_uoms[0] as any;
    const apiItem = { ...basketInCart(), gift_text: 'from api', multiple_uoms: [uomNoGift] };
    delete (apiItem as any).type; // cart API does not send type
    const s = withItems([apiItem]);
    const uom = s.items[0].multiple_uoms[0];
    expect(uom.basket!.basket_items).toHaveLength(3);
    expect(uom.gift_text).toBe('from api');
    expect(s.totalPrice).toBe(2790);
  });

  it('a ₹0 basket with paid children is not mistaken for a free item', () => {
    const s = withItems([basketInCart({ price: 0 })]);
    expect(s.items[0].isFreeItem).toBe(false);
    expect(s.totalPrice).toBe(2 * 1300);
  });

  it('real free items are still detected', () => {
    const s = withItems([freeProduct()]);
    expect(s.items[0].isFreeItem).toBe(true);
    expect(s.totalPrice).toBe(0);
  });

  it('a basket with no children disables checkout', () => {
    const s = withItems([basketInCart({ basket: { capacity: 2000, basket_items: [] } })]);
    expect(s.isProceedBtnEnabled).toBe(false);
    expect(confirmBasket(init()).isProceedBtnEnabled).toBe(true);
  });

  it('basket totals count toward cart_minimum', () => {
    let s = confirmBasket(init());
    s = reducer(s, setCartMinimum(2000));
    expect(s.isProceedBtnEnabled).toBe(true);
    s = reducer(s, setCartMinimum(3000));
    expect(s.isProceedBtnEnabled).toBe(false);
  });

  it('coupon discount applies on the basket-inclusive subtotal', () => {
    let s = confirmBasket(init());
    s = reducer(
      s,
      setCouponDetails({ id: 1, code: 'SAVE75', discount_type: 'fixed', discount: 75, min_cart_value: 2000 })
    );
    expect(s.amountToPay).toBe(2790 - 75);
  });

  it('round-trips basket fields through localStorage', () => {
    confirmBasket(init());
    const ls = JSON.parse(localStorage.getItem('cart_items')!);
    expect(ls[0].multiple_uoms[0].basket.basket_items).toHaveLength(3);
    expect(ls[0].multiple_uoms[0].gift_text).toBe('this is a gift');
    const s = withItems(ls);
    expect(s.totalPrice).toBe(2790);
  });

  it('dedupe on setCartItems does not drop basket children', () => {
    const s = withItems([basketInCart(), basketInCart({ cart_quantity: 0 })]);
    expect(s.items).toHaveLength(1);
    expect(s.items[0].multiple_uoms[0].basket!.basket_items).toHaveLength(3);
  });
});
