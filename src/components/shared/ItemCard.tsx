import Image from 'next/image';
import { Box, useMediaQuery } from '@mui/material';
import React, { useState, useEffect, useRef, FC } from 'react';
import AddItemBtn from './AddItemBtn/AddItemBtn';
import { useRouter } from 'next/router';
import sampleimg from '/public/assets/images/shop/sampleimg2.png';
import { useSelector } from 'react-redux';
import InfoOutlinedIcon from '@mui/icons-material/InfoOutlined';
import NotificationsIcon from '@mui/icons-material/Notifications';
import NotificationsActiveIcon from '@mui/icons-material/NotificationsActive';
import KeyboardArrowDownIcon from '@mui/icons-material/KeyboardArrowDown';
import { useSendDataToApi } from '@/utilities/hooks/useSendDataToApi';
import { getAddressAndStoreId, cleanImageUrl } from '@/utilities/utils';
import { protectedUrl } from '@/url';
import { useDispatch } from 'react-redux';
import { addNotifiedItem } from '@/store/slice/productsSlice';
import { motion, AnimatePresence } from 'framer-motion';
// --- SVG IMPORTS ---
import ripeSvg from '/public/assets/svg/ripe.svg';
import semiRipeSvg from '/public/assets/svg/semiripe.svg';
import rawSvg from '/public/assets/svg/raw.svg';
import infoicon1 from '/public/assets/svg/infoicon1.svg';
import infoicon2 from '/public/assets/svg/infoicon2.svg';
import itemRipenessSvg from '/public/assets/svg/itemRipeness.svg';
import { useCartStore } from '@/hooks/useCartStore';
import WhiteBtn from './AddItemBtn/WhiteBtn';
import WaitlistButton from './WaitlistButton';

import { UOMPopup, MaxQuantityToast, Product, UOM, NotifyToast } from './UOMPopup';
import ItemCardMedia from './ItemCardMedia';
import BasketSheet from './BasketSheet/BasketSheet';
import BasketViewButton from './BasketSheet/BasketViewButton';
import { isBasketProduct } from '@/utilities/basket';

// Remove local interfaces as they are now imported

// Local definitions of MaxQuantityToast and UOMPopup removed

// --------------------------------------------------------
// ITEM CARD COMPONENT
// --------------------------------------------------------
// Card sizes, split into desktop and mobile halves so a card can be compact on one and regular on the other.
// compact: smaller card for narrow rails (cart upsell, product page "Forgot to add?"), with the old price
// stacked above the price like the app, and the add button centred against that two-line price (bottom
// aligned, it would sit beside the old price and leave the price hanging below it). The add button and
// stepper have fixed sizes, so compact scales them down with `zoom`.
type CardSizeClasses = Record<
  'wrapper' | 'media' | 'nameBox' | 'name' | 'unit' | 'marketPrice' | 'price' | 'priceRow' | 'priceArea' | 'action',
  string
>;

const DESKTOP_SIZES: Record<'regular' | 'compact', CardSizeClasses> = {
  regular: {
    wrapper: 'md:max-w-[16.67vw]',
    media: 'w-[16.67vw] h-[14.5vw] rounded-[1.67vw]',
    nameBox: 'h-[3.5vw] mt-[1.1vw] mb-[.4vw]',
    name: 'text-[1.25vw] leading-snug',
    unit: 'text-[.97vw]',
    marketPrice: 'text-[0.8vw]',
    price: 'text-[1.25vw]',
    priceRow: 'flex-col items-start pt-[.4vw]',
    priceArea: 'items-center',
    action: ''
  },
  compact: {
    wrapper: 'md:max-w-[9vw]',
    media: 'w-[9vw] h-[8.5vw] rounded-[1.1vw]',
    nameBox: 'h-[2.5vw] mt-[.6vw] mb-[.3vw]',
    name: 'text-[.97vw] leading-tight',
    unit: 'text-[.78vw]',
    marketPrice: 'text-[.7vw]',
    price: 'text-[.97vw]',
    priceRow: 'flex-col items-start pt-[.2vw]',
    priceArea: 'items-center',
    action: '[zoom:0.8]'
  }
};

const MOBILE_SIZES: Record<'regular' | 'compact', CardSizeClasses> = {
  // same text, stacked price and button as compact; only the card is wider (2 per row in grids)
  regular: {
    wrapper: 'mob:max-w-[40vw]',
    media: 'mob:w-[40vw] mob:h-[38vw] mob:rounded-[4.1vw]',
    nameBox: 'mob:h-[8.6vw] mob:mt-[2vw] mob:mb-[1vw]',
    name: 'mob:text-[3.4vw] mob:leading-tight',
    unit: 'mob:text-[2.8vw]',
    marketPrice: 'mob:text-[2.4vw]',
    price: 'mob:text-[3.2vw]',
    priceRow: 'mob:flex-col mob:items-start mob:gap-0 mob:pt-[.5vw]',
    priceArea: 'mob:items-center',
    action: 'mob:[zoom:0.85]'
  },
  compact: {
    wrapper: 'mob:max-w-[30vw]',
    media: 'mob:w-[30vw] mob:h-[30vw] mob:rounded-[3.6vw]',
    nameBox: 'mob:h-[8.6vw] mob:mt-[2vw] mob:mb-[1vw]',
    name: 'mob:text-[3.4vw] mob:leading-tight',
    unit: 'mob:text-[2.8vw]',
    marketPrice: 'mob:text-[2.4vw]',
    price: 'mob:text-[3.2vw]',
    priceRow: 'mob:flex-col mob:items-start mob:gap-0 mob:pt-[.5vw]',
    priceArea: 'mob:items-center',
    action: 'mob:mb-0 mob:[zoom:0.85]'
  }
};

export type ItemCardSize = 'regular' | 'compact' | 'mobileCompact';

const cardSizeClasses = (size: ItemCardSize): CardSizeClasses => {
  const desktop = DESKTOP_SIZES[size === 'compact' ? 'compact' : 'regular'];
  const mobile = MOBILE_SIZES[size === 'regular' ? 'regular' : 'compact'];
  return Object.fromEntries(
    (Object.keys(desktop) as (keyof CardSizeClasses)[]).map((key) => [key, `${desktop[key]} ${mobile[key]}`])
  ) as CardSizeClasses;
};

const ItemCard = ({
  itemDetails,
  size = 'regular',
  onNavigate
}: {
  itemDetails: Product;
  size?: ItemCardSize; // mobileCompact: compact on mobile only (e.g. the product page rail)
  onNavigate?: () => void; // runs before opening the product page, e.g. to close the cart sidebar
}) => {
  const sizes = cardSizeClasses(size);
  const router = useRouter();
  const { cart, isMangoPage } = useCartStore();
  const cartItems = cart.items;

  const defaultUOM = itemDetails?.multiple_uoms?.find((uom: any) => uom?.is_default) || itemDetails?.multiple_uoms?.[0];

  const initialRipeness = defaultUOM ? defaultUOM.ripeness_types?.[0] || null : null;

  const [selectedUOM, setSelectedUOM] = useState(defaultUOM);
  const [selectedRipeness, setSelectedRipeness] = useState<string | null>(initialRipeness);
  const [isPopupOpen, setIsPopupOpen] = useState(false);
  const [quantityDir, setQuantityDir] = useState<1 | -1>(1);
  const [isBasketSheetOpen, setIsBasketSheetOpen] = useState(false);

  const [showMaxQuantityToast, setShowMaxQuantityToast] = useState(false);
  const [toastMaxQuantity, setToastMaxQuantity] = useState<number | null>(null);

  // --- NOTIFY ME STATE ---
  const [showNotifyToast, setShowNotifyToast] = useState(false);
  const [notifyMsg, setNotifyMsg] = useState('');
  const [notifyType, setNotifyType] = useState<'success' | 'error'>('success');

  const notifiedItems = useSelector((state: any) => state.products.notifiedItems);
  const isNotified = notifiedItems.includes(itemDetails.id);

  const dispatch = useDispatch();
  const sendDataToApi = useSendDataToApi();
  const isMobile = useMediaQuery('(max-width:600px)');
  // -----------------------

  const handleMaxQuantityExceeded = (maxQty: number) => {
    setToastMaxQuantity(maxQty);
    setShowMaxQuantityToast(true);
  };

  const handleNotifyMe = async () => {
    const apiUrl = process.env.NEXT_PUBLIC_BACKEND_API_URL + protectedUrl['notifyMe'];
    const addressFromLs = getAddressAndStoreId();
    const additionalHeaders = addressFromLs ? { 'store-id': addressFromLs.store_id } : {};

    const payload = {
      item_id: itemDetails.id
    };

    const successHandler = (data: any) => {
      setNotifyMsg(data?.message || 'Successfully subscribed to notifications');
      setNotifyType('success');
      setShowNotifyToast(true);
      dispatch(addNotifiedItem(itemDetails.id));
    };

    const failureHandler = (error: any) => {
      setNotifyMsg(error?.message || 'Not successful. Please try again later.');
      setNotifyType('error');
      setShowNotifyToast(true);
    };

    await sendDataToApi(apiUrl, payload, 'POST', successHandler, failureHandler, additionalHeaders);
  };

  if (!defaultUOM) return null;

  // Check if this is a basket item
  const isBasketItem = isBasketProduct(itemDetails);

  // Waitlisted items are not sold yet, so they read "Coming soon" rather than "Out of stock"
  const isComingSoon = !!itemDetails?.show_waitlist_button;
  const availableUOMs = itemDetails?.multiple_uoms?.filter((uom: any) => uom?.is_available) || [];

  const hasMultipleUOMs = availableUOMs.length > 1;
  const hasRipenessOptions = availableUOMs.some((uom) => uom.ripeness_types && uom.ripeness_types.length > 0);
  const requiresSelection = hasMultipleUOMs || hasRipenessOptions;

  const handleSelectionMade = (uom: UOM, ripeness: string | null) => {
    setSelectedUOM(uom);
    setSelectedRipeness(ripeness);
  };

  const handleAddItemClick = (e: React.MouseEvent) => {
    e.stopPropagation();

    if (requiresSelection) {
      e.preventDefault();
      setIsPopupOpen(true);
    }
  };

  const handleNavigation = () => {
    const slug = encodeURIComponent(itemDetails.name.replace(/ /g, '-').toLowerCase());
    onNavigate?.();
    router.push(`/${slug}/${itemDetails.id}`);
  };

  // Handle basket view button click: baskets are filled in the basket sheet, not added directly
  const handleBasketViewClick = (e: React.MouseEvent) => {
    e.stopPropagation();
    e.preventDefault();
    setIsBasketSheetOpen(true);
  };

  // Calculate total quantity across all UOMs/ripeness
  const currentCartProduct = cartItems.find((item: any) => item.id === itemDetails.id);

  let totalQuantityAcrossProduct = 0;

  if (currentCartProduct && currentCartProduct.multiple_uoms) {
    currentCartProduct.multiple_uoms.forEach((cartUOM: any) => {
      if (cartUOM.cart_ripeness && Array.isArray(cartUOM.cart_ripeness)) {
        cartUOM.cart_ripeness.forEach((r: any) => {
          totalQuantityAcrossProduct += Number(r.qty) || 0;
        });
      } else {
        totalQuantityAcrossProduct += Number(cartUOM.cart_quantity) || 0;
      }
    });
  }

  const totalOptionsCount = availableUOMs.reduce((acc, uom) => {
    return acc + (uom.ripeness_types?.length || 1);
  }, 0);

  return (
    <>
      <MaxQuantityToast
        maxQuantity={toastMaxQuantity}
        isVisible={showMaxQuantityToast}
        onClose={() => setShowMaxQuantityToast(false)}
        itemName={itemDetails.name}
      />

      <div className={`w-full ${sizes.wrapper} text-start relative mx-auto`}>
        {/* a div, not a button: it holds the media swipe controls and the add/notify buttons */}
        <div
          role="link"
          tabIndex={0}
          onClick={handleNavigation}
          onKeyDown={(event) => {
            if (event.target === event.currentTarget && event.key === 'Enter') handleNavigation();
          }}
          className="cursor-pointer w-full text-start group"
        >
          {/* Image Container */}
          <div className={`relative bg-primary-100 flex items-center justify-center ${sizes.media} overflow-hidden`}>
            <div className={`relative w-full h-full ${!selectedUOM.is_available && !isComingSoon ? 'grayscale' : ''}`}>
              {/* the item's media (videos and images), swipeable when there is more than one */}
              <ItemCardMedia item={itemDetails} />
            </div>

            {defaultUOM.conversion_text && (
              <div className="absolute top-2 right-2 bg-[#008145] flex items-center justify-center text-white text-center text-[0.7vw] mob:text-[2.5vw] font-bold px-2 py-0.5 rounded-md font-[SofiaPro]">
                {defaultUOM.conversion_text}
              </div>
            )}

            {hasRipenessOptions && (
              <div className="absolute bottom-2 right-2 p-1 bg-white rounded-full shadow-lg border border-[#EDE6CC]/80">
                <Image src={itemRipenessSvg} alt="Multiple Ripeness Options" width={35} height={35} />
              </div>
            )}

            {isComingSoon ? (
              <div className="bg-[#146321] absolute top-0 w-full px-[1.1vw] mob:px-[4.1vw] py-[.7vw] mob:py-[2vw] rounded-t-[1.1vw] mob:rounded-t-[4.1vw] flex justify-center">
                <p className="text-[.78vw] mob:text-[3vw] font-[SofiaPro] font-semibold text-white">COMING SOON</p>
              </div>
            ) : (
              !selectedUOM.is_available && (
                <div className="bg-black-op-50 absolute top-0 w-full px-[1.1vw] mob:px-[4.1vw] py-[.7vw] mob:py-[2vw] rounded-t-[1.1vw] mob:rounded-t-[4.1vw] flex justify-center">
                  <p className="text-[.78vw] mob:text-[3vw] font-[SofiaPro] font-semibold text-white">OUT OF STOCK</p>
                </div>
              )
            )}
          </div>

          {/* Name Area */}
          {/* two lines tall with the name centred in it, so short names don't leave a gap above the pack size */}
          <div className={`${sizes.nameBox} flex items-center overflow-hidden`}>
            <p className={`font-[SofiaPro] font-semibold ${sizes.name} line-clamp-2`}>{itemDetails.name}</p>
          </div>

          {/* Pack size: its own row under the fixed-height name, so it lines up on every card in a row
              whatever the name length or whether there is a struck-out price */}
          <div className="truncate">
            <p className={`font-[SofiaPro] ${sizes.unit} text-black-op-50 truncate`}>{selectedUOM.unit || '\u00A0'}</p>
          </div>

          {/* Price and Action Area */}
          <div className={`flex justify-between gap-1 ${sizes.priceArea}`}>
            <div>
              <div className={`flex ${sizes.priceRow}`}>
                {selectedUOM.market_price > 0 && selectedUOM.market_price > selectedUOM.price && (
                  <p className={`text-gray-400 line-through ${sizes.marketPrice} font-[SofiaPro]`}>
                    ₹{selectedUOM.market_price}
                  </p>
                )}
                <p className={`font-[SofiaPro] font-medium ${sizes.price} text-black`}>₹{selectedUOM.price}</p>
              </div>
            </div>

            <div className={`flex-shrink-0 ${sizes.action}`}>
              {itemDetails.show_waitlist_button ? (
                <WaitlistButton itemId={itemDetails.id} isWaitlist={itemDetails.is_waitlist} />
              ) : !selectedUOM.is_available ? (
                <button
                  type="button"
                  disabled={isNotified}
                  onClick={(e) => {
                    e.stopPropagation();
                    if (!isNotified) handleNotifyMe();
                  }}
                  className={`flex items-center justify-center border-[1.5px] font-[SofiaPro] font-bold h-[2.5vw] mob:h-[8.5vw] px-[1.5vw] mob:px-[3vw] rounded-full transition-colors whitespace-nowrap gap-2 border-[#146321] text-[#146321] ${
                    isNotified ? 'cursor-default' : 'hover:bg-green-50'
                  }`}
                >
                  {!isNotified && <span className="text-[.97vw] mob:text-[3.2vw]">Notify</span>}
                  {isNotified ? (
                    <NotificationsActiveIcon sx={{ fontSize: isMobile ? '4vw' : '1.2vw' }} />
                  ) : (
                    <NotificationsIcon sx={{ fontSize: isMobile ? '4vw' : '1.2vw' }} />
                  )}
                </button>
              ) : isBasketItem ? (
                <BasketViewButton onClick={handleBasketViewClick} />
              ) : requiresSelection ? (
                <div className="w-full flex justify-center">
                  <WhiteBtn
                    isItemPresent={totalQuantityAcrossProduct > 0}
                    quantity={totalQuantityAcrossProduct}
                    isMangoPage={isMangoPage}
                    hasRipeness={hasRipenessOptions}
                    hasOptions={requiresSelection}
                    handleAddItem={(e: any) => {
                      e.stopPropagation();
                      e.preventDefault();
                      setQuantityDir(1);
                      setIsPopupOpen(true);
                    }}
                    handleIncrease={(e: any) => {
                      e.stopPropagation();
                      e.preventDefault();
                      setQuantityDir(1);
                      setIsPopupOpen(true);
                    }}
                    handleDecrease={(e: any) => {
                      e.stopPropagation();
                      e.preventDefault();
                      setQuantityDir(-1);
                      setIsPopupOpen(true);
                    }}
                  />
                </div>
              ) : (
                <div className="w-[80px] mob:w-auto flex justify-end">
                  <AddItemBtn
                    product={itemDetails}
                    varientId={selectedUOM.variant_id}
                    varientPrice={selectedUOM.price}
                    stepperQuantity={selectedUOM.stepper_quantity}
                    minimumQuantity={selectedUOM.minimum_quantity}
                    buttonType="white"
                    selectedRipenessType={selectedRipeness}
                    onMaxQuantityExceeded={handleMaxQuantityExceeded}
                  />
                </div>
              )}
            </div>
          </div>
        </div>

        {isBasketItem && (
          <BasketSheet
            isOpen={isBasketSheetOpen}
            onClose={() => setIsBasketSheetOpen(false)}
            product={itemDetails}
            variantId={selectedUOM?.variant_id}
          />
        )}

        {requiresSelection && !isBasketItem && (
          <UOMPopup
            product={itemDetails}
            isOpen={isPopupOpen}
            onClose={() => setIsPopupOpen(false)}
            onSelectionMade={handleSelectionMade}
          />
        )}

        <NotifyToast
          isVisible={showNotifyToast}
          message={notifyMsg}
          type={notifyType}
          onClose={() => setShowNotifyToast(false)}
        />
      </div>
    </>
  );
};

export default ItemCard;
