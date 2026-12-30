import '../styles/globals.css';
import type { AppProps } from 'next/app';
import { LocalizationProvider } from '@mui/x-date-pickers';
import { AdapterLuxon } from '@mui/x-date-pickers/AdapterLuxon';
import Script from 'next/script';
import NextNProgress from 'nextjs-progressbar';
import { useAtom } from 'jotai';
import { isGMapLoadedAtom } from '@/context/global';
import { Provider } from 'react-redux';
import { wrapper } from '@/store/store';
import { useEffect, useState } from 'react';
import { useRouter } from 'next/router';
import Head from 'next/head';
import GlobalLaunchListener from '@/components/GlobalLaunchListener';
import * as gtag from '@/utilities/gtag';
import { initAnalytics, trackEvent } from '@/utilities/analytics';
import { AnalyticsEvents } from '@/utilities/analyticsEvents';
const APP_VERSION = '1.1.6';

// --- Cache Clearing / Version Check ---
const clearCacheAndReload = async () => {
  if (typeof window === 'undefined') return;

  const currentVersion = localStorage.getItem('appVersion');
  // console.log("Current app version in storage:", currentVersion);
  // console.log("Latest APP_VERSION:", APP_VERSION);

  // First visit (and crawlers): nothing stale to clear, so just record the version instead of wiping storage and reloading.
  if (currentVersion === null) {
    localStorage.setItem('appVersion', APP_VERSION);
    return;
  }

  if (currentVersion !== APP_VERSION) {
    try {
      // Clear all caches
      if ('caches' in window) {
        const cacheNames = await caches.keys();
        await Promise.all(cacheNames.map((cacheName) => caches.delete(cacheName)));
        // console.log('All caches cleared');
      }

      // Clear storage
      sessionStorage.clear();
      localStorage.clear();

      // Set new version
      localStorage.setItem('appVersion', APP_VERSION);
      // console.log('Storage cleared and version updated');

      // Force reload with cache bypass
      window.location.reload();
    } catch (error) {
      console.error('Error clearing cache:', error);
      window.location.reload();
    }
  } else {
    // console.log("App version matches, no cache clear needed.");
  }
};

// --- Invoice Deep Link Handler ---
const handleInvoiceDeepLink = (router: any) => {
  if (typeof window === 'undefined') return;

  const urlParams = new URLSearchParams(window.location.search);
  const invoiceId = urlParams.get('i');
  const forceWeb = urlParams.has('web');

  if (invoiceId || forceWeb) {
    // console.log('Invoice deep link detected, blocking app redirects');

    // Override app redirects
    const originalReplace = window.location.replace;
    const originalAssign = window.location.assign;
    const originalOpen = window.open;

    window.location.replace = function (url: string | URL) {
      if (typeof url === 'string' && /app-store|play-store|intent:\/\/|originfresh:\/\//.test(url)) return;
      return originalReplace.call(window.location, url);
    };

    window.location.assign = function (url: string | URL) {
      if (typeof url === 'string' && /app-store|play-store|intent:\/\/|originfresh:\/\//.test(url)) return;
      return originalAssign.call(window.location, url);
    };

    window.open = function (url?: string | URL, target?: string, features?: string) {
      if (typeof url === 'string' && /intent:\/\/|originfresh:\/\/|app-store|play-store/.test(url)) return null;
      return originalOpen.call(window, url, target, features);
    };

    // Prevent app banners
    const preventAppBanner = () => {
      document.querySelector('meta[name="apple-itunes-app"]')?.remove();
      document.querySelector('meta[name="google-play-app"]')?.remove();

      const appleMetaTag = document.createElement('meta');
      appleMetaTag.name = 'apple-itunes-app';
      appleMetaTag.content = '';
      document.head.appendChild(appleMetaTag);

      const googleMetaTag = document.createElement('meta');
      googleMetaTag.name = 'google-play-app';
      googleMetaTag.content = '';
      document.head.appendChild(googleMetaTag);
    };
    preventAppBanner();

    // Store preference in session
    sessionStorage.setItem('forceWebView', 'true');
    sessionStorage.setItem('invoiceView', 'true');

    // Redirect to invoice page
    if (invoiceId && router.pathname === '/') {
      const cleanUrl = new URL(window.location.href);
      cleanUrl.searchParams.delete('i');
      cleanUrl.searchParams.delete('web');
      window.history.replaceState({}, '', cleanUrl.pathname);
      router.push(`/invoice/${invoiceId}`);
    }
  }
};

// --- Viewport ---
const DEFAULT_VIEWPORT = 'width=device-width, initial-scale=1';
// iOS Safari zooms into any focused field whose text is under 16px (address search, phone number, ...).
// maximum-scale=1 stops that, and iOS still allows pinch-zoom with it, so it is applied on iOS only:
// Android does not zoom on focus, and there the same setting would block pinch-zoom.
const IOS_VIEWPORT = `${DEFAULT_VIEWPORT}, maximum-scale=1`;

const isIOSDevice = () =>
  /iPad|iPhone|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);

// --- Main App ---
export default function App({ Component, pageProps, ...rest }: AppProps) {
  const { store } = wrapper.useWrappedStore(rest);
  const [isGMapLoaded, setIsGMapLoaded] = useAtom(isGMapLoadedAtom);
  const router = useRouter();
  const [viewport, setViewport] = useState(DEFAULT_VIEWPORT);

  useEffect(() => {
    if (isIOSDevice()) setViewport(IOS_VIEWPORT);
  }, []);

  useEffect(() => {
    // Clear cache if app version changed
    clearCacheAndReload();

    // Initialize analytics (CleverTap)
    initAnalytics();

    // Track first open if no previous session
    if (!sessionStorage.getItem('first_open_tracked')) {
      trackEvent(AnalyticsEvents.FIRST_OPEN);
      sessionStorage.setItem('first_open_tracked', 'true');
    }

    // Handle invoice deep links
    const timeoutId = setTimeout(() => handleInvoiceDeepLink(router), 100);

    // Track page views
    const handleRouteChange = (url: string) => {
      gtag.pageview(url);
      trackEvent(AnalyticsEvents.PAGE_VIEW, { page_path: url });
    };

    router.events.on('routeChangeComplete', handleRouteChange);

    // Track no_internet event
    const handleOffline = () => trackEvent(AnalyticsEvents.NO_INTERNET);
    window.addEventListener('offline', handleOffline);

    // Track abandoned_cart when user leaves the page with items in cart
    const handleVisibilityChange = () => {
      if (document.visibilityState === 'hidden') {
        const cartRaw = localStorage.getItem('cart_items');
        if (cartRaw) {
          try {
            const cartItems = JSON.parse(cartRaw);
            if (cartItems && cartItems.length > 0) {
              const cartValue = cartItems.reduce((sum: number, item: any) => {
                const uom = item.multiple_uoms?.find((u: any) => u.cart_quantity > 0);
                return sum + (uom?.price || 0) * (uom?.cart_quantity || 0);
              }, 0);
              trackEvent(AnalyticsEvents.ABANDONED_CART, {
                cart_items: cartItems,
                cart_value: cartValue,
                count_of_item: cartItems.length
              });
            }
          } catch (e) {}
        }
      }
    };
    document.addEventListener('visibilitychange', handleVisibilityChange);

    return () => {
      clearTimeout(timeoutId);
      router.events.off('routeChangeComplete', handleRouteChange);
      window.removeEventListener('offline', handleOffline);
      document.removeEventListener('visibilitychange', handleVisibilityChange);
    };
  }, [router]);

  // Block unwanted scripts on route changes
  useEffect(() => {
    if (sessionStorage.getItem('invoiceView')) {
      const blockInterval = setInterval(() => {
        document.querySelectorAll('script').forEach((script) => {
          if (script.innerHTML && /app-store|play-store|deep-link|intent:\/\//.test(script.innerHTML)) {
            script.remove();
            // console.log('Removed app redirect script');
          }
        });
      }, 1000);
      setTimeout(() => clearInterval(blockInterval), 10000);
    }
  }, [router.pathname]);

  return (
    <Provider store={store}>
      <GlobalLaunchListener />
      <LocalizationProvider dateAdapter={AdapterLuxon}>
        <Head>
          {/* Viewport in _app.tsx as a consistent baseline */}
          <meta name="viewport" content={viewport} />
          <meta name="facebook-domain-verification" content="q77s4fiszg62fum8j7jzvzfspb43r2" />
        </Head>

        <NextNProgress color="#000" />

        {/* Google Maps */}
        <Script
          id="google-maps"
          src={`https://maps.googleapis.com/maps/api/js?key=${process.env.NEXT_PUBLIC_MAP_KEY}&libraries=places`}
          strategy="lazyOnload"
          onLoad={() => setIsGMapLoaded(true)}
        />

        {/* Meta Pixel */}
        <Script id="meta-pixel" strategy="afterInteractive">
          {`
          !function(f,b,e,v,n,t,s)
          {if(f.fbq)return;n=f.fbq=function(){n.callMethod?
          n.callMethod.apply(n,arguments):n.queue.push(arguments)};
          if(!f._fbq)f._fbq=n;n.push=n;n.loaded=!0;n.version='2.0';
          n.queue=[];t=b.createElement(e);t.async=!0;
          t.src=v;s=b.getElementsByTagName(e)[0];
          s.parentNode.insertBefore(t,s)}(window, document,'script',
          'https://connect.facebook.net/en_US/fbevents.js');
          fbq('init', '637574582695341');
          fbq('track', 'PageView');
        `}
        </Script>

        {/* Razorpay */}
        <Script
          src="https://checkout.razorpay.com/v1/checkout.js"
          strategy="lazyOnload"
          // onLoad={() => console.log('Razorpay script loaded')}
        />

        {/* Google Analytics Script */}
        <Script src="https://www.googletagmanager.com/gtag/js?id=G-NM914G6V0P" strategy="afterInteractive" />

        <Script id="google-analytics" strategy="afterInteractive">
          {`
          window.dataLayer = window.dataLayer || [];
          function gtag(){dataLayer.push(arguments);}
          gtag('js', new Date());

          gtag('config', 'G-NM914G6V0P');
          gtag('config', 'AW-16677565060');
        `}
        </Script>

        <Component {...pageProps} />
      </LocalizationProvider>
    </Provider>
  );
}
