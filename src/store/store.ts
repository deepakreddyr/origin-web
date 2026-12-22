import { configureStore, ThunkAction, Action } from '@reduxjs/toolkit';
import { createWrapper } from 'next-redux-wrapper';
import { shopCategorySlice } from './slice/shopCategoriesSlice';
import { cartSlice } from './slice/CartSlice';
import { productsSlice } from './slice/productsSlice';
import { loginSlice } from './slice/loginSlice';
import { placeOrderDetailsSlice } from './slice/placeOrderDetails';
import { orderAndRefundSlice } from './slice/OrderAndRefundDetails';
import { subscriptionCartSlice } from './slice/SubscriptionCartSlice';
import { subscriptionBoxCartSlice } from './slice/SubscriptionBoxCartSlice';
import { mangoCartSlice } from './slice/MangoCartSlice';
import { latitudeSlice } from './slice/LatitudeSlice';

// Create the store
const makeStore = () =>
  configureStore({
    reducer: {
      [shopCategorySlice.name]: shopCategorySlice.reducer,
      [cartSlice.name]: cartSlice.reducer,
      [productsSlice.name]: productsSlice.reducer,
      [loginSlice.name]: loginSlice.reducer,
      [placeOrderDetailsSlice.name]: placeOrderDetailsSlice.reducer,
      [orderAndRefundSlice.name]: orderAndRefundSlice.reducer,
      subscriptionCart: subscriptionCartSlice.reducer,
      subscriptionBoxCart: subscriptionBoxCartSlice.reducer,
      [mangoCartSlice.name]: mangoCartSlice.reducer,
      [latitudeSlice.name]: latitudeSlice.reducer
    }
  });

// Types for the store and dispatch
export type AppStore = ReturnType<typeof makeStore>;
export type AppState = ReturnType<AppStore['getState']>;
export type AppDispatch = AppStore['dispatch'];

// Export the wrapper
export const wrapper = createWrapper<AppStore>(makeStore);
