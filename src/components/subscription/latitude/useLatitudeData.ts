import { useEffect, useMemo } from 'react';
import { useDispatch, useSelector, useStore } from 'react-redux';
import { useGetDataFromApi } from '@/utilities/hooks/useGetDataFromApi';
import { protectedUrl, unprotectedUrl } from '@/url';
import { cleanImageUrl, getAddressAndStoreId } from '@/utilities/utils';
import {
  latitudeFailed,
  latitudeLoaded,
  latitudeLoading,
  LatitudeSelection,
  LatitudeState
} from '@/store/slice/LatitudeSlice';
import { SubscriptionUOM } from '../pdp/mockSubscriptionData';
import { Continent, LatitudeBasket } from './types';
import { resolveBasketType } from './latitudeData';
import { getPlanPricing } from './pricing';

const normaliseUom = (uom: any): SubscriptionUOM => ({
  variant_id: uom.variant_id,
  uom_id: uom.uom_id,
  unit: uom.unit || '',
  weight: uom.weight || uom.conversion_text || '',
  minimum_quantity: uom.minimum_quantity ?? 1,
  maximum_quantity: uom.maximum_quantity ?? 10,
  stepper_quantity: uom.stepper_quantity ?? 1,
  is_visible: uom.is_visible ?? true,
  is_available: uom.is_available ?? true,
  is_default: uom.is_default ?? false,
  single_price: uom.single_price || uom.price || 0,
  price: uom.price || 0,
  per_delivery: uom.per_delivery || Math.round((uom.price || 0) / 4),
  formatted_price: uom.formatted_price || `₹${Number(uom.price || 0).toLocaleString()}`,
  cart_quantity: uom.cart_quantity || 0,
  conversion_text: uom.conversion_text || null,
  ripeness_types: uom.ripeness_types || null,
  cart_ripeness: uom.cart_ripeness || [],
  market_price: uom.market_price || 0,
  original_price: uom.original_price || uom.market_price || 0,
  harvest_items: Array.isArray(uom.harvest_items) ? uom.harvest_items : []
});

const normaliseBasket = (apiItem: any): LatitudeBasket => {
  const name = apiItem.display_title || apiItem.name || 'Subscription Box';
  return {
    ...apiItem,
    name: apiItem.name || name,
    display_title: name,
    item_description: apiItem.item_description || apiItem.description || '',
    image: cleanImageUrl(apiItem.image || apiItem.website_image) || '/onam.png',
    multiple_images: Array.isArray(apiItem.multiple_images) ? apiItem.multiple_images.map(cleanImageUrl) : [],
    tags: Array.isArray(apiItem.tags) ? apiItem.tags : [],
    basket_type: resolveBasketType(apiItem.basket_type, name),
    multiple_uoms: (Array.isArray(apiItem.multiple_uoms) ? apiItem.multiple_uoms : [])
      .map(normaliseUom)
      .filter((uom: SubscriptionUOM) => uom.is_visible)
  };
};

// Selections survive a page refresh within the tab (validated against fresh data by the slice)
const selectionKey = (itemId: number) => `latitude_selection_${itemId}`;

const readSavedSelection = (itemId: number): LatitudeSelection | null => {
  try {
    const saved = sessionStorage.getItem(selectionKey(itemId));
    return saved ? JSON.parse(saved) : null;
  } catch {
    return null;
  }
};

export const useSaveLatitudeSelection = () => {
  const { selection, status, itemId } = useSelector((state: { latitude: LatitudeState }) => state.latitude);
  useEffect(() => {
    // wait for the data: before that the selection is still the empty initial one
    if (status !== 'ready' || itemId === null) return;
    try {
      sessionStorage.setItem(selectionKey(itemId), JSON.stringify(selection));
    } catch {
      // storage unavailable (private mode): selections just won't survive a refresh
    }
  }, [selection, status, itemId]);
};

/**
 * Loads one basket for the plan page: the subscription item detail, which also carries the
 * continents. One request per basket; Plan <-> Latitude and remounts reuse what is in Redux.
 */
export const useLatitudeData = (itemId: number | null) => {
  const dispatch = useDispatch();
  const getDataFromApi = useGetDataFromApi();
  const store = useStore<{ latitude: LatitudeState }>();

  useEffect(() => {
    if (!itemId) return;
    // read the live store (not a render snapshot) so a second mount never starts a duplicate request
    const { status, storeId, itemId: loadedItemId } = store.getState().latitude;
    const token = localStorage.getItem('user_token');
    const addressFromLs = getAddressAndStoreId();
    const currentStoreId = addressFromLs?.store_id ? String(addressFromLs.store_id) : null;

    const sameRequest = loadedItemId === itemId && storeId === currentStoreId;
    if (sameRequest && (status === 'loading' || status === 'ready')) {
      return;
    }

    const urls = token && addressFromLs ? protectedUrl : unprotectedUrl;
    const headers = currentStoreId ? { 'store-id': currentStoreId } : {};

    dispatch(latitudeLoading({ itemId, storeId: currentStoreId }));
    getDataFromApi(
      `${process.env.NEXT_PUBLIC_BACKEND_API_URL}${urls['searchForProduct']}/${itemId}`,
      (body: any) => {
        const apiItem = body?.data?.item || body?.data;
        if (!apiItem?.is_subscription) {
          dispatch(latitudeFailed());
          return;
        }
        dispatch(
          latitudeLoaded({
            item: normaliseBasket(apiItem),
            continents: Array.isArray(apiItem.continents) ? apiItem.continents : [],
            savedSelection: readSavedSelection(itemId)
          })
        );
      },
      () => dispatch(latitudeFailed()),
      headers
    );
  }, [itemId, dispatch, getDataFromApi, store]);
};

// Current selections resolved against the stored item
export const useLatitudeSelection = () => {
  const { item, continents, status, selection } = useSelector((state: { latitude: LatitudeState }) => state.latitude);

  return useMemo(() => {
    const uom: SubscriptionUOM | null =
      item?.multiple_uoms.find((option) => option.variant_id === selection.variantId && option.is_available) || null;
    const continent: Continent | null = continents.find((option) => option.slug === selection.continentSlug) || null;
    const pricing = uom ? getPlanPricing(uom, selection.plan) : null;
    return { basket: item, continents, status, uom, continent, plan: selection.plan, pricing };
  }, [item, continents, status, selection]);
};
