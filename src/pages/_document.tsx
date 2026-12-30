import { Html, Head, Main, NextScript } from 'next/document';
import { HAS_STORE_SCRIPT, HAS_STORE_STYLE } from '@/utilities/hooks/useServerSeed';

export default function Document() {
  return (
    <Html lang="en">
      <Head>
        {/* Visitors with a store must not see the default-store server data while the page loads */}
        <style dangerouslySetInnerHTML={{ __html: HAS_STORE_STYLE }} />
        <script dangerouslySetInnerHTML={{ __html: HAS_STORE_SCRIPT }} />
        {/* Favicon and Apple Touch Icons */}
        <link rel="shortcut icon" href="/favicon.ico" />
        <link rel="apple-touch-icon" sizes="180x180" href="/apple-touch-icon.png" />
        <link rel="icon" type="image/png" sizes="32x32" href="/favicon-32x32.png" />
        <link rel="icon" type="image/png" sizes="16x16" href="/favicon-16x16.png" />

        <link rel="preconnect" href="https://cdn.originfresh.in" crossOrigin="anonymous" />
        <link rel="preconnect" href="https://api.originfresh.in" crossOrigin="anonymous" />

        <noscript>
          <img
            alt=""
            height="1"
            width="1"
            style={{ display: 'none' }}
            src="https://www.facebook.com/tr?id=637574582695341&ev=PageView&noscript=1"
          />
        </noscript>
        {/* End Meta Pixel (script itself is loaded via next/script in _app.tsx) */}
      </Head>
      <body>
        <Main />
        <NextScript />
      </body>
    </Html>
  );
}
