import { createSlice, PayloadAction } from '@reduxjs/toolkit';
import type { Continent, LatitudeBasket, PlanType } from '@/components/subscription/latitude/types';

export interface LatitudeSelection {
  variantId: number | null;
  plan: PlanType;
  continentSlug: string | null;
}

export interface LatitudeState {
  // the basket being configured and the continents served with it (one item-detail call)
  item: LatitudeBasket | null;
  continents: Continent[];
  itemId: number | null;
  status: 'idle' | 'loading' | 'ready' | 'error';
  // store the item was fetched for; a new delivery store means a refetch
  storeId: string | null;
  selection: LatitudeSelection;
}

const emptySelection: LatitudeSelection = { variantId: null, plan: 'monthly', continentSlug: null };

const initialState: LatitudeState = {
  item: null,
  continents: [],
  itemId: null,
  status: 'idle',
  storeId: null,
  selection: emptySelection
};

const defaultVariantId = (item: LatitudeBasket | null) => {
  const uoms = item?.multiple_uoms || [];
  return (
    (uoms.find((uom) => uom.is_default && uom.is_available) || uoms.find((uom) => uom.is_available))?.variant_id ?? null
  );
};

export const latitudeSlice = createSlice({
  name: 'latitude',
  initialState,
  reducers: {
    latitudeLoading: (state, action: PayloadAction<{ itemId: number; storeId: string | null }>) => {
      // a different basket starts with a fresh selection
      if (state.itemId !== action.payload.itemId) {
        state.selection = { ...emptySelection };
        state.item = null;
      }
      state.status = 'loading';
      state.itemId = action.payload.itemId;
      state.storeId = action.payload.storeId;
    },
    latitudeLoaded: (
      state,
      action: PayloadAction<{
        item: LatitudeBasket;
        continents: Continent[];
        savedSelection?: LatitudeSelection | null;
      }>
    ) => {
      state.item = action.payload.item;
      state.continents = action.payload.continents;
      state.status = 'ready';
      if (action.payload.savedSelection && state.selection.variantId === null) {
        state.selection = action.payload.savedSelection;
      }
      // drop selections that don't exist for this item / store
      if (!state.item.multiple_uoms.some((uom) => uom.variant_id === state.selection.variantId && uom.is_available)) {
        state.selection.variantId = defaultVariantId(state.item);
      }
      if (!state.continents.some((continent) => continent.slug === state.selection.continentSlug)) {
        state.selection.continentSlug = null;
      }
    },
    latitudeFailed: (state) => {
      state.status = 'error';
    },
    selectVariant: (state, action: PayloadAction<number>) => {
      state.selection.variantId = action.payload;
    },
    selectPlan: (state, action: PayloadAction<PlanType>) => {
      state.selection.plan = action.payload;
    },
    selectContinent: (state, action: PayloadAction<string>) => {
      state.selection.continentSlug = action.payload;
    }
  }
});

export const { latitudeLoading, latitudeLoaded, latitudeFailed, selectVariant, selectPlan, selectContinent } =
  latitudeSlice.actions;

export default latitudeSlice.reducer;
