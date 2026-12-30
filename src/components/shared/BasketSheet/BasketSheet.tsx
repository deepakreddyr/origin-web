import Image from 'next/image';
import { FC, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { useDispatch, useSelector } from 'react-redux';
import InfoOutlinedIcon from '@mui/icons-material/InfoOutlined';
import { AnimatePresence, motion } from 'framer-motion';
import WhiteBtn from '../AddItemBtn/WhiteBtn';
import { protectedUrl, unprotectedUrl } from '@/url';
import { getAddressAndStoreId, prepareCartItemsToApi } from '@/utilities/utils';
import { useSendDataToApi } from '@/utilities/hooks/useSendDataToApi';
import { useGetDataFromApi } from '@/utilities/hooks/useGetDataFromApi';
import { useCartSync } from '@/hooks/useCartSync';
import { setCartItems, upsertBasket } from '@/store/slice/CartSlice';
import { trackEvent } from '@/utilities/analytics';
import { AnalyticsEvents } from '@/utilities/analyticsEvents';
import {
  BasketItem,
  GIFT_TEXT_MAX_LENGTH,
  basketChildrenPrice,
  basketWeightGrams,
  capacityMessage,
  clampGiftText,
  formatKg,
  giftTextLength,
  isBasketUom,
  mergeBasketForEdit,
  sanitizeGiftText,
  stepBasketQty,
  stepChild,
  validateBasketForConfirm
} from '@/utilities/basket';

export interface BasketSheetProps {
  isOpen: boolean;
  onClose: () => void;
  /** Any product shape (listing, detail or cart line). Fresh detail is fetched on open. */
  product: any;
  variantId?: number;
}

const getUoms = (product: any): any[] => product?.multiple_uoms || product?.uoms || product?.uom || [];

const findBasketUom = (product: any, variantId?: number) => {
  const uoms = getUoms(product).filter(isBasketUom);
  return uoms.find((u: any) => String(u.variant_id) === String(variantId)) || uoms[0];
};

const GiftIcon = () => (
  <svg width="22" height="22" viewBox="0 0 24 24" fill="none" aria-hidden="true">
    <rect x="3" y="9" width="18" height="12" rx="1.5" fill="#F08A7E" />
    <rect x="2" y="6.5" width="20" height="4" rx="1" fill="#F4A79D" />
    <rect x="11" y="6.5" width="2" height="14.5" fill="#fff" />
    <path d="M12 6.5C10.5 3 7 3 7 5s3 1.5 5 1.5zM12 6.5c1.5-3.5 5-3.5 5-1.5s-3 1.5-5 1.5z" fill="#F08A7E" />
  </svg>
);

const PLACEHOLDER_IMAGE = '/assets/images/shop/sampleimg2.png';

const formatRupees = (amount: number) => amount.toLocaleString('en-IN', { maximumFractionDigits: 2 });

// Child images come from the API and may be missing or broken; fall back to the shop placeholder
const ItemThumb: FC<{ src?: string; alt: string }> = ({ src, alt }) => {
  const [failed, setFailed] = useState(false);
  return (
    <div className="w-12 h-12 rounded-xl bg-white flex items-center justify-center overflow-hidden flex-shrink-0">
      <Image
        src={!src || failed ? PLACEHOLDER_IMAGE : src}
        alt={alt}
        width={48}
        height={48}
        className="w-full h-full object-contain p-1"
        onError={() => setFailed(true)}
        unoptimized
      />
    </div>
  );
};

const BasketSheet: FC<BasketSheetProps> = ({ isOpen, onClose, product, variantId }) => {
  const dispatch = useDispatch();
  const cartItems = useSelector((state: any) => state.cart.items);
  const loginDetails = useSelector((state: any) => state.loginDetails);
  const sendDataToApi = useSendDataToApi();
  const getDataFromApi = useGetDataFromApi();
  const { fetchCartItemsFromApi } = useCartSync();

  const [mounted, setMounted] = useState(false);
  const [isTransitioning, setIsTransitioning] = useState(false);
  const [detail, setDetail] = useState<any>(null);
  const [hasFetched, setHasFetched] = useState(false);
  const [items, setItems] = useState<BasketItem[]>([]);
  const [basketQty, setBasketQty] = useState(1);
  const [giftDraft, setGiftDraft] = useState('');
  const [isGiftOpen, setIsGiftOpen] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const initialisedRef = useRef(false);
  const isLoading = isOpen && !hasFetched;

  const productId = product?.id || product?.product_id;

  // Source of truth for fillables: fresh product detail, falling back to whatever we were given.
  const sourceProduct = detail || product;
  const sourceUom = findBasketUom(sourceProduct, variantId) || findBasketUom(product, variantId);
  const activeVariantId = sourceUom?.variant_id ?? variantId;
  const capacity: number = sourceUom?.basket?.capacity ?? 0;
  const maxBaskets: number = sourceUom?.maximum_quantity || 99;

  const cartProduct = cartItems.find((item: any) => String(item.id) === String(productId));
  const cartUom = cartProduct?.multiple_uoms?.find(
    (u: any) => String(u.variant_id) === String(activeVariantId) && u.cart_quantity > 0
  );
  const isEditing = !!cartUom;

  const showToast = useCallback((message: string) => setToast(message), []);

  useEffect(() => setMounted(true), []);

  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(() => setToast(null), 3000);
    return () => clearTimeout(timer);
  }, [toast]);

  // Open / close animation, scroll lock and Esc to close
  useEffect(() => {
    if (!isOpen) {
      setIsTransitioning(false);
      setHasFetched(false);
      initialisedRef.current = false;
      return;
    }
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const timer = setTimeout(() => setIsTransitioning(true), 10);
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    return () => {
      clearTimeout(timer);
      window.removeEventListener('keydown', onKey);
      document.body.style.overflow = previousOverflow;
    };
  }, [isOpen, onClose]);

  // Fetch fresh detail so every fillable (not just the picked ones in the cart) and current stock are shown
  useEffect(() => {
    if (!isOpen || !productId) return;
    let cancelled = false;
    setHasFetched(false);
    setDetail(null);

    const token = typeof window !== 'undefined' ? localStorage.getItem('user_token') : null;
    const base = process.env.NEXT_PUBLIC_BACKEND_API_URL;
    const apiUrl =
      token && loginDetails?.isLogin
        ? `${base}${protectedUrl['searchForProduct']}/${productId}`
        : `${base}${unprotectedUrl['searchForProduct']}/${productId}`;
    const address = getAddressAndStoreId();
    const headers = address?.store_id ? { 'store-id': String(address.store_id) } : {};

    getDataFromApi(
      apiUrl,
      (data: any) => {
        if (cancelled) return;
        setDetail(data?.data?.item || null);
        setHasFetched(true);
      },
      () => {
        if (cancelled) return;
        setHasFetched(true);
      },
      headers
    );
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isOpen, productId]);

  // Build the draft once the fillables are known
  useEffect(() => {
    if (!isOpen || isLoading || initialisedRef.current || !sourceUom) return;
    initialisedRef.current = true;

    const { items: merged, stale } = mergeBasketForEdit(
      sourceUom.basket?.basket_items || [],
      cartUom?.basket?.basket_items || []
    );
    setItems(merged);
    setBasketQty(cartUom ? Math.min(cartUom.cart_quantity, maxBaskets) : 1);
    const savedGift = cartUom?.gift_text ?? cartProduct?.gift_text ?? '';
    setGiftDraft(savedGift || '');
    setIsGiftOpen(false);
    if (stale) showToast('This basket was updated. Please review your items.');
  }, [isOpen, isLoading, sourceUom, cartUom, cartProduct, maxBaskets, showToast]);

  const weight = useMemo(() => basketWeightGrams(items), [items]);
  const perBasketPrice = Number(sourceUom?.price || 0) + basketChildrenPrice(items);
  const total = basketQty * perBasketPrice;
  const savedGift = sanitizeGiftText(giftDraft);

  const handleChildStep = (id: number, dir: 'inc' | 'dec') => {
    const result = stepChild(items, id, dir, capacity);
    if (result.error === 'capacity') return showToast(capacityMessage(capacity));
    if (result.error === 'max') {
      const item = items.find((i) => i.id === id);
      return showToast(`Maximum quantity of ${item?.max_qty} reached for ${item?.name}`);
    }
    if (result.error === 'unavailable') return showToast('This item is currently unavailable');
    setItems(result.items);
  };

  const handleBasketStep = (dir: 'inc' | 'dec') => {
    if (dir === 'inc' && basketQty >= maxBaskets) return showToast(`Maximum quantity of ${maxBaskets} baskets reached`);
    setBasketQty(stepBasketQty(basketQty, dir, maxBaskets));
  };

  const handleConfirm = () => {
    if (isSubmitting || !sourceUom) return;
    const validation = validateBasketForConfirm(items, capacity);
    if (!validation.valid) return showToast(validation.message);

    const previousItems = JSON.parse(JSON.stringify(cartItems));
    dispatch(
      upsertBasket({
        product: sourceProduct,
        variantId: activeVariantId,
        qty: basketQty,
        basketItems: items,
        giftText: savedGift
      })
    );

    trackEvent(AnalyticsEvents.ADD_TO_CART, {
      item_code: sourceProduct?.item_code,
      item_name: sourceProduct?.name || sourceProduct?.item_name,
      prid: productId,
      category: sourceProduct?.category || '',
      uom: sourceUom?.unit || '',
      image: sourceProduct?.image || '',
      prqt: basketQty,
      selling_price: perBasketPrice,
      final_price: perBasketPrice,
      product_price: perBasketPrice,
      from_cart: isEditing
    });

    const token = localStorage.getItem('user_token');
    if (!token || !loginDetails?.user) {
      // Logged out: kept locally, pushed with its children by useCartSync after login
      onClose();
      return;
    }

    setIsSubmitting(true);
    const payload = prepareCartItemsToApi(JSON.parse(localStorage.getItem('cart_items') || '[]'));
    const address = getAddressAndStoreId();
    const headers = address?.store_id ? { 'store-id': address.store_id } : {};

    sendDataToApi(
      process.env.NEXT_PUBLIC_BACKEND_API_URL + protectedUrl['addToCart'],
      payload,
      'POST',
      () => {
        setIsSubmitting(false);
        fetchCartItemsFromApi();
        onClose();
      },
      (error: any) => {
        setIsSubmitting(false);
        // Server validated before touching the cart, so roll the local cart back too
        dispatch(setCartItems(previousItems));
        const serverMessage = error?.errors?.basket_items?.[0] || error?.message;
        showToast(serverMessage || 'Could not update your basket. Please try again.');
      },
      headers
    );
  };

  if (!mounted || !isOpen) return null;

  const name = sourceProduct?.name || sourceProduct?.item_name;
  const fillPercent = capacity > 0 ? Math.min(100, (weight / capacity) * 100) : 0;

  return createPortal(
    <div
      // Above the cart sidebar and its fixed checkout bar (z-[9999] on mobile)
      className="fixed inset-0 z-[10001] bg-black/50 flex items-end justify-center"
      // Portals bubble React events to their tree parents (e.g. a clickable product card), so stop here
      onClick={(e) => {
        e.stopPropagation();
        onClose();
      }}
      role="dialog"
      aria-modal="true"
      aria-label="Fill your basket"
    >
      <div
        className={`relative w-full max-w-md bg-white rounded-t-3xl shadow-2xl flex flex-col max-h-[90vh] transition-transform duration-300 ease-in-out [&_button:focus]:outline-none [&_button:focus-visible]:ring-2 [&_button:focus-visible]:ring-black/20 ${
          isTransitioning ? 'translate-y-0' : 'translate-y-full'
        }`}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex-shrink-0 flex items-center justify-between px-5 pt-5 pb-3">
          <p className="font-[SofiaPro] font-bold text-lg text-black">Fill your basket</p>
          <button
            type="button"
            aria-label="Close"
            onClick={onClose}
            className="p-1.5 -mr-1.5 rounded-full text-black hover:bg-gray-100 transition-colors"
          >
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        <div className="relative flex-1 min-h-0 flex flex-col">
          {/* Toast: anchored inside the sheet just above the footer so it stays on screen on desktop and mobile.
              Positioning lives on this plain wrapper; framer-motion's transform would override translate classes. */}
          <div className="pointer-events-none absolute inset-x-0 bottom-3 z-20 flex justify-center px-5">
            <AnimatePresence>
              {toast && (
                <motion.div
                  key={toast}
                  role="alert"
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: 8 }}
                  transition={{ duration: 0.18 }}
                  className="flex items-center gap-2 bg-black rounded-full shadow-xl px-4 py-2.5 max-w-full"
                >
                  <InfoOutlinedIcon sx={{ color: '#fac510', fontSize: '1.1rem', flexShrink: 0 }} />
                  <p className="font-[SofiaPro] text-[0.8rem] font-semibold text-white leading-tight">{toast}</p>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
          <div className="flex-1 overflow-y-auto overscroll-contain pb-16">
            {/* Capacity meter */}
            <div className="px-5 pb-4">
              <div className="flex items-center justify-between gap-3">
                <p className="font-[SofiaPro] text-xs text-black/60">*All baskets will have the same items</p>
                <p
                  className="font-[SofiaPro] text-xs font-semibold text-black whitespace-nowrap"
                  data-testid="basket-weight"
                >
                  {formatKg(weight)} out of {formatKg(capacity)}
                </p>
              </div>
              <div className="mt-2 h-1.5 w-full rounded-full bg-[#F2EEE4] overflow-hidden">
                <div
                  className={`h-full rounded-full transition-all duration-300 ${fillPercent >= 100 ? 'bg-primary' : 'bg-[#619269]'}`}
                  style={{ width: `${fillPercent}%` }}
                />
              </div>
            </div>

            {/* Basket count */}
            <div className="mx-5 flex items-center gap-3 border-y border-[#F2EEE4] py-4">
              <div className="flex-1 min-w-0">
                <p className="font-[SofiaPro] font-semibold text-base text-black truncate">{name}</p>
                <p className="font-[SofiaPro] text-[13px] text-black/50">{sourceUom?.unit}</p>
              </div>
              <div className="w-[104px] flex-shrink-0" data-testid="basket-qty-stepper">
                <WhiteBtn
                  isItemPresent
                  quantity={basketQty}
                  handleAddItem={() => {}}
                  handleIncrease={(e: any) => {
                    e?.stopPropagation?.();
                    handleBasketStep('inc');
                  }}
                  handleDecrease={(e: any) => {
                    e?.stopPropagation?.();
                    handleBasketStep('dec');
                  }}
                  increaseLabel="Increase baskets"
                  decreaseLabel="Decrease baskets"
                />
                <span className="sr-only" data-testid="basket-qty">
                  {basketQty}
                </span>
              </div>
            </div>

            {/* Gift message */}
            <div className="mx-5 border-b border-[#F2EEE4] py-4">
              <button
                type="button"
                onClick={() => setIsGiftOpen((open) => !open)}
                className="flex items-center gap-3 w-full text-left rounded-lg"
                aria-expanded={isGiftOpen}
              >
                <GiftIcon />
                <span className="font-[SofiaPro] text-[15px] text-black flex-1">Say something special</span>
                {!isGiftOpen && savedGift ? (
                  <span className="font-[SofiaPro] text-xs font-semibold text-[#25874D] bg-[#25874D]/10 rounded-full px-2.5 py-0.5">
                    Added
                  </span>
                ) : (
                  <svg
                    className={`w-4 h-4 text-black/50 transition-transform ${isGiftOpen ? 'rotate-180' : ''}`}
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth={2.5}
                    aria-hidden="true"
                  >
                    <polyline points="6 9 12 15 18 9" />
                  </svg>
                )}
              </button>

              {isGiftOpen && (
                <div className="mt-3">
                  <textarea
                    aria-label="Gift message"
                    value={giftDraft}
                    onChange={(e) => setGiftDraft(clampGiftText(e.target.value))}
                    rows={3}
                    className="w-full rounded-2xl border border-primary-200 bg-primary-100/60 px-4 py-3 font-[SofiaPro] text-[15px] outline-none focus:border-[#619269] focus:bg-white resize-none transition-colors"
                    placeholder="Write a note for the receiver"
                  />
                  <div className="flex items-center justify-between mt-2">
                    <p className="font-[SofiaPro] text-xs text-black/50">
                      {giftTextLength(giftDraft)}/{GIFT_TEXT_MAX_LENGTH}
                    </p>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => setGiftDraft('')}
                        className="font-[SofiaPro] text-sm font-semibold text-[#C00000] px-3 py-1.5 rounded-full hover:bg-red-50"
                      >
                        Clear
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setGiftDraft(savedGift || '');
                          setIsGiftOpen(false);
                        }}
                        className="font-[SofiaPro] text-sm font-semibold bg-primary rounded-full px-5 py-1.5 hover:bg-yellow-400"
                      >
                        Submit
                      </button>
                    </div>
                  </div>
                </div>
              )}
            </div>

            {/* Fillable items */}
            <div className="px-5 py-4 flex flex-col gap-2.5">
              {isLoading && items.length === 0 ? (
                Array.from({ length: 3 }).map((_, i) => (
                  <div key={i} className="h-[72px] rounded-2xl bg-primary-100 animate-pulse" />
                ))
              ) : items.length === 0 ? (
                <p className="font-[SofiaPro] text-sm text-black/50 text-center py-6">
                  No items are available for this basket right now.
                </p>
              ) : (
                items.map((item) => (
                  <div
                    key={item.id}
                    className="flex items-center gap-3 bg-primary-100 rounded-2xl p-3"
                    data-testid={`basket-item-${item.id}`}
                  >
                    <ItemThumb src={item.image} alt={item.name} />
                    <div className="flex-1 min-w-0">
                      <p className="font-[SofiaPro] text-[15px] font-medium text-black leading-snug line-clamp-2">
                        {item.name}
                      </p>
                      <p className="font-[SofiaPro] text-[13px] text-black/50 leading-snug">{item.uom}</p>
                      <p className="font-[SofiaPro] text-[13px] font-semibold text-black mt-0.5">
                        ₹{formatRupees(Number(item.price))}
                      </p>
                    </div>
                    <div className="w-[96px] flex-shrink-0">
                      <WhiteBtn
                        isItemPresent={item.cart_qty > 0}
                        quantity={item.cart_qty}
                        handleAddItem={(e: any) => {
                          e?.stopPropagation?.();
                          handleChildStep(item.id, 'inc');
                        }}
                        handleIncrease={(e: any) => {
                          e?.stopPropagation?.();
                          handleChildStep(item.id, 'inc');
                        }}
                        handleDecrease={(e: any) => {
                          e?.stopPropagation?.();
                          handleChildStep(item.id, 'dec');
                        }}
                        increaseLabel={`Increase ${item.name}`}
                        decreaseLabel={`Decrease ${item.name}`}
                      />
                      <span className="sr-only" data-testid={`basket-item-qty-${item.id}`}>
                        {item.cart_qty}
                      </span>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="flex-shrink-0 flex items-center justify-between gap-4 bg-white border-t border-[#F2EEE4] shadow-[0_-6px_16px_rgba(0,0,0,0.05)] px-5 py-4">
          <div>
            <p className="font-[SofiaPro] text-xs text-black/50">
              Total for {basketQty} {basketQty === 1 ? 'basket' : 'baskets'}
            </p>
            <p className="font-[SofiaPro] text-xl font-bold text-black" data-testid="basket-total">
              ₹{formatRupees(total)}
            </p>
          </div>
          <button
            type="button"
            onClick={handleConfirm}
            disabled={isSubmitting || isLoading || !sourceUom}
            className="bg-primary text-black font-[SofiaPro] font-bold text-base px-10 py-3 rounded-full hover:bg-yellow-400 transition-colors disabled:opacity-60"
          >
            {isSubmitting ? 'SAVING…' : 'CONFIRM'}
          </button>
        </div>
      </div>
    </div>,
    document.body
  );
};

export default BasketSheet;
