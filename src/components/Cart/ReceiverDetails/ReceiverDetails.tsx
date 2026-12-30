import React, { FC, useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import Image from 'next/image';
import { atom, useAtom, useAtomValue } from 'jotai';
import { useDispatch } from 'react-redux';
import { profileAtom } from '@/features/AccountPage/context/atoms';
import { addressAtom } from '@/features/Address/context/atoms';
import { TabTypeConstant } from '@/components/Login/constants/tabTypeContent';
import { useCartStore } from '@/hooks/useCartStore';
import { ADDRESS_ICON_MAP } from '@/utilities/maps';

export interface ReceiverDetailsValue {
  name: string;
  phone: string; // 10-digit Indian mobile number, without +91
}

/** Who the basket order is for. null = the logged-in user (server default). */
export const receiverDetailsAtom = atom<ReceiverDetailsValue | null>(null);

// Matches OrderStoreRequest receiver_phone on the backend
export const RECEIVER_PHONE_REGEX = /^\+?[0-9][0-9\s-]{6,19}$/;

/** "+91 63617-66274" / "916361766274" → "6361766274" */
export const toLocalPhone = (phone: string = ''): string => {
  const digits = phone.replace(/\D/g, '');
  return digits.length > 10 && digits.startsWith('91') ? digits.slice(-10) : digits.slice(0, 10);
};

export const validateReceiver = ({ name, phone }: ReceiverDetailsValue): { name?: string; phone?: string } | null => {
  const errors: { name?: string; phone?: string } = {};
  if (!name.trim()) errors.name = "Please enter the receiver's name";
  else if (name.trim().length > 255) errors.name = 'Name is too long';
  if (!/^[6-9]\d{9}$/.test(phone) || !RECEIVER_PHONE_REGEX.test(phone)) {
    errors.phone = 'Please enter a valid 10-digit mobile number';
  }
  return Object.keys(errors).length ? errors : null;
};

/** Extra order fields for basket orders, omitted when ordering for oneself. */
export const receiverOrderFields = (receiver: ReceiverDetailsValue | null) =>
  receiver ? { receiver_name: receiver.name.trim(), receiver_phone: receiver.phone.trim() } : {};

const ClearButton: FC<{ label: string; onClick: () => void }> = ({ label, onClick }) => (
  <button
    type="button"
    aria-label={label}
    onClick={onClick}
    className="p-1 rounded-full text-black/60 hover:text-black hover:bg-black/5 transition-colors"
  >
    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.4} d="M6 18L18 6M6 6l12 12" />
    </svg>
  </button>
);

export const GiftReceiverSheet: FC<{
  isOpen: boolean;
  onClose: () => void;
  initial: ReceiverDetailsValue;
  onSave: (value: ReceiverDetailsValue) => void;
  onChangeAddress: () => void;
}> = ({ isOpen, onClose, initial, onSave, onChangeAddress }) => {
  const address = useAtomValue(addressAtom);
  const [mounted, setMounted] = useState(false);
  const [isTransitioning, setIsTransitioning] = useState(false);
  const [draft, setDraft] = useState<ReceiverDetailsValue>(initial);
  const [errors, setErrors] = useState<{ name?: string; phone?: string } | null>(null);

  useEffect(() => setMounted(true), []);

  useEffect(() => {
    if (!isOpen) {
      setIsTransitioning(false);
      return;
    }
    setDraft(initial);
    setErrors(null);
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
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isOpen]);

  if (!mounted || !isOpen) return null;

  const defaultAddress: any = address?.defaultAddress;
  const addressIcon = defaultAddress
    ? ADDRESS_ICON_MAP[defaultAddress.address_name] || ADDRESS_ICON_MAP['Other']
    : null;

  const save = () => {
    const value = { name: draft.name.trim(), phone: draft.phone };
    const found = validateReceiver(value);
    setErrors(found);
    if (found) return;
    onSave(value);
  };

  return createPortal(
    <div
      // Above the cart sidebar and its fixed checkout bar (z-[9999] on mobile)
      className="fixed inset-0 z-[10001] bg-black/50 flex items-end justify-center"
      onClick={(e) => {
        e.stopPropagation();
        onClose();
      }}
      role="dialog"
      aria-modal="true"
      aria-label="Send it as a gift"
    >
      <div
        className={`w-full max-w-md bg-white rounded-t-3xl shadow-2xl flex flex-col max-h-[90vh] transition-transform duration-300 ease-in-out [&_button:focus]:outline-none [&_button:focus-visible]:ring-2 [&_button:focus-visible]:ring-black/20 ${
          isTransitioning ? 'translate-y-0' : 'translate-y-full'
        }`}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex-shrink-0 flex items-start justify-between gap-4 px-5 pt-5 pb-4 shadow-[0_6px_12px_-8px_rgba(0,0,0,0.15)]">
          <div>
            <p className="font-[SofiaPro] font-bold text-lg text-black">Send it as a gift</p>
            <p className="font-[SofiaPro] text-[13px] text-black/60 leading-snug mt-0.5">
              The contact details provided will be used for delivery coordination.
            </p>
          </div>
          <button
            type="button"
            aria-label="Close"
            onClick={onClose}
            className="p-1.5 -mr-1.5 rounded-full text-black hover:bg-gray-100 transition-colors flex-shrink-0"
          >
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        <div className="flex-1 overflow-y-auto overscroll-contain px-5 py-5 flex flex-col gap-4">
          {/* Delivery address — same selection flow as the cart checkout bar */}
          <div className="flex items-start justify-between gap-3 rounded-2xl border border-[#F2EEE4] bg-[#FCFBF8] p-4">
            <div className="flex items-start gap-3 min-w-0">
              {addressIcon && (
                <div className="w-6 h-6 relative flex-shrink-0 mt-0.5">
                  <Image src={addressIcon} fill className="object-contain" alt="" />
                </div>
              )}
              <div className="min-w-0">
                <p className="font-[SofiaPro] font-bold text-base text-black">
                  {defaultAddress?.address_name || 'Delivery address'}
                </p>
                <p className="font-[SofiaPro] text-[13px] text-black/70 leading-snug mt-0.5 line-clamp-2">
                  {defaultAddress?.address || 'Add the address this gift should be delivered to'}
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={onChangeAddress}
              className="font-[SofiaPro] text-sm font-medium text-black underline flex-shrink-0 rounded"
            >
              {defaultAddress ? 'Change' : 'Add'}
            </button>
          </div>

          {/* Receiver */}
          <div className="rounded-2xl border border-[#F2EEE4] bg-[#FCFBF8] p-4">
            <p className="font-[SofiaPro] font-bold text-base text-black">Receiver&apos;s Information</p>

            <label htmlFor="receiver-name" className="block font-[SofiaPro] text-sm font-semibold text-black mt-4">
              Receiver&apos;s Name
            </label>
            <div
              className={`mt-2 flex items-center gap-2 rounded-2xl bg-primary-100 px-4 h-12 border ${
                errors?.name ? 'border-[#C70000]' : 'border-transparent focus-within:border-[#619269]'
              }`}
            >
              <input
                id="receiver-name"
                aria-label="Receiver name"
                value={draft.name}
                maxLength={255}
                autoComplete="name"
                onChange={(e) => setDraft((d) => ({ ...d, name: e.target.value }))}
                placeholder="Enter name"
                className="flex-1 min-w-0 bg-transparent outline-none font-[SofiaPro] text-[15px] text-black placeholder:text-black/40"
              />
              {draft.name && <ClearButton label="Clear name" onClick={() => setDraft((d) => ({ ...d, name: '' }))} />}
            </div>
            {errors?.name && <p className="font-[SofiaPro] text-xs text-[#C70000] mt-1.5">{errors.name}</p>}

            <label htmlFor="receiver-phone" className="block font-[SofiaPro] text-sm font-semibold text-black mt-4">
              Receiver&apos;s Contact Number
            </label>
            <div
              className={`mt-2 flex items-center gap-3 rounded-2xl bg-primary-100 px-4 h-12 border ${
                errors?.phone ? 'border-[#C70000]' : 'border-transparent focus-within:border-[#619269]'
              }`}
            >
              <span className="font-[SofiaPro] text-[15px] text-black">+91</span>
              <input
                id="receiver-phone"
                aria-label="Receiver phone"
                value={draft.phone}
                inputMode="numeric"
                autoComplete="tel-national"
                maxLength={10}
                onChange={(e) => setDraft((d) => ({ ...d, phone: e.target.value.replace(/\D/g, '').slice(0, 10) }))}
                placeholder="10-digit mobile number"
                className="flex-1 min-w-0 bg-transparent outline-none font-[SofiaPro] text-[15px] text-black tracking-wide placeholder:text-black/40 placeholder:tracking-normal"
              />
              {draft.phone && (
                <ClearButton label="Clear phone" onClick={() => setDraft((d) => ({ ...d, phone: '' }))} />
              )}
            </div>
            {errors?.phone && (
              <p role="alert" className="font-[SofiaPro] text-xs text-[#C70000] mt-1.5">
                {errors.phone}
              </p>
            )}
          </div>
        </div>

        <div className="flex-shrink-0 bg-white px-5 pb-5 pt-2">
          <button
            type="button"
            onClick={save}
            className="w-full h-12 rounded-full bg-primary font-[SofiaPro] font-bold text-base text-black hover:bg-yellow-400 transition-colors"
          >
            Save
          </button>
        </div>
      </div>
    </div>,
    document.body
  );
};

/** Cart card for basket orders: "Order for <name>, <phone>  Change". */
const ReceiverDetails = () => {
  const [receiver, setReceiver] = useAtom(receiverDetailsAtom);
  const profile = useAtomValue(profileAtom);
  const dispatch = useDispatch();
  const { actions } = useCartStore();
  const [isSheetOpen, setIsSheetOpen] = useState(false);

  const self: ReceiverDetailsValue = {
    name: profile?.data?.name || '',
    phone: toLocalPhone(profile?.data?.phone || '')
  };
  const shown = receiver || self;

  const handleSave = (value: ReceiverDetailsValue) => {
    const isSelf = value.name === self.name && value.phone === self.phone;
    setReceiver(isSelf ? null : value);
    setIsSheetOpen(false);
  };

  const handleChangeAddress = () => {
    setIsSheetOpen(false);
    dispatch(actions.setCartTabType(TabTypeConstant.CART_ADDRESS_LIST));
  };

  return (
    <>
      <div className="mx-[1.1vw] mob:mx-[4.1vw] my-[.8vw] mob:my-[3vw] flex items-center justify-between gap-3 rounded-[1.1vw] mob:rounded-[4vw] border border-[#F2EEE4] bg-[#FCFBF8] px-[1.4vw] mob:px-[5vw] py-[1.1vw] mob:py-[4vw]">
        <p className="font-[SofiaPro] text-[.97vw] mob:text-[3.6vw] text-black min-w-0 truncate">
          Order for {shown.name || 'you'}
          {shown.phone ? `, ${shown.phone}` : ''}
        </p>
        <button
          type="button"
          onClick={() => setIsSheetOpen(true)}
          className="font-[SofiaPro] text-[.97vw] mob:text-[3.6vw] text-black underline flex-shrink-0"
        >
          Change
        </button>
      </div>

      <GiftReceiverSheet
        isOpen={isSheetOpen}
        onClose={() => setIsSheetOpen(false)}
        initial={shown}
        onSave={handleSave}
        onChangeAddress={handleChangeAddress}
      />
    </>
  );
};

export default ReceiverDetails;
