import { describe, it, expect, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { configureStore } from '@reduxjs/toolkit';
import { Provider } from 'react-redux';
import { Provider as JotaiProvider, createStore } from 'jotai';
import ReceiverDetails, {
  receiverDetailsAtom,
  receiverOrderFields,
  toLocalPhone,
  validateReceiver
} from '@/components/Cart/ReceiverDetails/ReceiverDetails';
import { profileAtom } from '@/features/AccountPage/context/atoms';
import { addressAtom } from '@/features/Address/context/atoms';
import { cartSlice } from '@/store/slice/CartSlice';
import { mangoCartSlice } from '@/store/slice/MangoCartSlice';
import { subscriptionCartSlice } from '@/store/slice/SubscriptionCartSlice';
import { subscriptionBoxCartSlice } from '@/store/slice/SubscriptionBoxCartSlice';

vi.mock('next/router', () => ({ useRouter: () => ({ pathname: '/', asPath: '/', query: {}, push: vi.fn() }) }));
vi.mock('next/image', () => ({ default: (props: any) => <img alt={props.alt} /> }));

const setup = ({ address = true } = {}) => {
  const jotai = createStore();
  jotai.set(profileAtom, {
    loading: false,
    success: true,
    error: false,
    data: { name: 'Deepak', phone: '+916361766274' } as any
  });
  if (address) {
    jotai.set(addressAtom, {
      loading: false,
      success: true,
      error: false,
      address: null,
      defaultAddress: {
        address_name: 'Office',
        address: '0, Ganganagar, Dinnur, RT Nagar, Bengaluru, Karnataka 560032, India'
      } as any
    });
  }
  const store = configureStore({
    reducer: {
      cart: cartSlice.reducer,
      mangoCart: mangoCartSlice.reducer,
      subscriptionCart: subscriptionCartSlice.reducer,
      subscriptionBoxCart: subscriptionBoxCartSlice.reducer
    }
  });
  render(
    <Provider store={store}>
      <JotaiProvider store={jotai}>
        <ReceiverDetails />
      </JotaiProvider>
    </Provider>
  );
  return { jotai, store };
};

const openSheet = () => userEvent.click(screen.getByRole('button', { name: 'Change' }));

describe('receiver helpers', () => {
  it('normalises phones to 10 local digits', () => {
    expect(toLocalPhone('+916361766274')).toBe('6361766274');
    expect(toLocalPhone('+91 63617-66274')).toBe('6361766274');
    expect(toLocalPhone('6361766274')).toBe('6361766274');
  });

  it('validates name and Indian mobile numbers', () => {
    expect(validateReceiver({ name: 'Asha', phone: '9876543210' })).toBeNull();
    expect(validateReceiver({ name: '', phone: '9876543210' })?.name).toBeTruthy();
    expect(validateReceiver({ name: 'Asha', phone: '12345' })?.phone).toBeTruthy();
    expect(validateReceiver({ name: 'Asha', phone: '1234567890' })?.phone).toBeTruthy();
  });

  it('omits order fields when ordering for oneself', () => {
    expect(receiverOrderFields(null)).toEqual({});
    expect(receiverOrderFields({ name: ' Asha ', phone: '9876543210' })).toEqual({
      receiver_name: 'Asha',
      receiver_phone: '9876543210'
    });
  });
});

describe('ReceiverDetails + Send it as a gift sheet', () => {
  it('cart card defaults to the logged-in user', () => {
    setup();
    expect(screen.getByText('Order for Deepak, 6361766274')).toBeInTheDocument();
  });

  it('sheet shows the delivery address and prefilled receiver', async () => {
    setup();
    await openSheet();
    expect(screen.getByText('Send it as a gift')).toBeInTheDocument();
    expect(screen.getByText('Office')).toBeInTheDocument();
    expect(screen.getByText(/Ganganagar/)).toBeInTheDocument();
    expect(screen.getByRole('textbox', { name: 'Receiver name' })).toHaveValue('Deepak');
    expect(screen.getByRole('textbox', { name: 'Receiver phone' })).toHaveValue('6361766274');
    expect(screen.getByText('+91')).toBeInTheDocument();
  });

  it('clear buttons empty the fields and Save validates them', async () => {
    setup();
    await openSheet();
    await userEvent.click(screen.getByRole('button', { name: 'Clear name' }));
    await userEvent.click(screen.getByRole('button', { name: 'Clear phone' }));
    await userEvent.click(screen.getByRole('button', { name: 'Save' }));
    expect(screen.getByText("Please enter the receiver's name")).toBeInTheDocument();
    expect(screen.getByRole('alert')).toHaveTextContent('valid 10-digit');
  });

  it('phone input keeps digits only, max 10', async () => {
    setup();
    await openSheet();
    const phone = screen.getByRole('textbox', { name: 'Receiver phone' });
    await userEvent.clear(phone);
    await userEvent.type(phone, '98a76-54321099');
    expect(phone).toHaveValue('9876543210');
  });

  it('saving another receiver updates the card and the atom', async () => {
    const { jotai } = setup();
    await openSheet();
    const name = screen.getByRole('textbox', { name: 'Receiver name' });
    await userEvent.clear(name);
    await userEvent.type(name, 'Asha');
    const phone = screen.getByRole('textbox', { name: 'Receiver phone' });
    await userEvent.clear(phone);
    await userEvent.type(phone, '9876543210');
    await userEvent.click(screen.getByRole('button', { name: 'Save' }));
    expect(screen.queryByText('Send it as a gift')).not.toBeInTheDocument();
    expect(screen.getByText('Order for Asha, 9876543210')).toBeInTheDocument();
    expect(jotai.get(receiverDetailsAtom)).toEqual({ name: 'Asha', phone: '9876543210' });
  });

  it('saving your own details keeps the order "for myself"', async () => {
    const { jotai } = setup();
    await openSheet();
    await userEvent.click(screen.getByRole('button', { name: 'Save' }));
    expect(jotai.get(receiverDetailsAtom)).toBeNull();
  });

  it('Change address uses the cart address-list flow, like the checkout bar', async () => {
    const { store } = setup();
    await openSheet();
    await userEvent.click(screen.getAllByRole('button', { name: 'Change' }).at(-1)!);
    expect(store.getState().cart.cartTabType).toBe('CART_ADDRESS_LIST');
    expect(screen.queryByText('Send it as a gift')).not.toBeInTheDocument();
  });

  it('asks to add an address when none is selected', async () => {
    setup({ address: false });
    await openSheet();
    expect(screen.getByText('Add the address this gift should be delivered to')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Add' })).toBeInTheDocument();
  });
});
