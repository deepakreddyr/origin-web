import React from 'react';
import { render } from '@testing-library/react';
import { configureStore } from '@reduxjs/toolkit';
import { Provider } from 'react-redux';
import { cartSlice, setCartItems } from '@/store/slice/CartSlice';
import { mangoCartSlice } from '@/store/slice/MangoCartSlice';
import { subscriptionCartSlice } from '@/store/slice/SubscriptionCartSlice';
import { subscriptionBoxCartSlice } from '@/store/slice/SubscriptionBoxCartSlice';
import { productsSlice } from '@/store/slice/productsSlice';

export const makeTestStore = ({
  cartItems = [],
  loginDetails = {}
}: { cartItems?: any[]; loginDetails?: any } = {}) => {
  const store = configureStore({
    reducer: {
      cart: cartSlice.reducer,
      mangoCart: mangoCartSlice.reducer,
      subscriptionCart: subscriptionCartSlice.reducer,
      subscriptionBoxCart: subscriptionBoxCartSlice.reducer,
      products: productsSlice.reducer,
      loginDetails: (state = { isLogin: false, user: null, isSidebarOpen: false, ...loginDetails }) => state
    }
  });
  if (cartItems.length) store.dispatch(setCartItems(cartItems));
  return store;
};

export const renderWithStore = (ui: React.ReactElement, options: Parameters<typeof makeTestStore>[0] = {}) => {
  const store = makeTestStore(options);
  return { store, ...render(<Provider store={store}>{ui}</Provider>) };
};
