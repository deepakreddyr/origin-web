import Head from 'next/head';
import { useRouter } from 'next/router';
import React from 'react';

interface CustomHeadProps {
  title?: string;
  description?: string;
  keywords?: string;
  canonical?: string;
  ogImage?: string;
  ogType?: 'website' | 'article' | 'product';
  ogUrl?: string;
  noIndex?: boolean;
}

const SITE_URL = 'https://originfresh.in';
const SITE_NAME = 'Origin Fresh';
const DEFAULT_OG_IMAGE = `${SITE_URL}/assets/images/Web_Banner_OG.png`;

const toAbsoluteUrl = (url: string) =>
  /^https?:\/\//i.test(url) ? url : `${SITE_URL}${url.startsWith('/') ? '' : '/'}${url}`;

const CustomHead: React.FC<CustomHeadProps> = ({
  title = 'Origin Fresh | Fresh Produce Delivered to Your Doorstep',
  description = 'Shop for the freshest organic fruits, vegetables, and exotic produce at Origin Fresh. Quality guaranteed, delivered straight to your home.',
  canonical,
  ogImage = DEFAULT_OG_IMAGE,
  ogType = 'website',
  ogUrl,
  noIndex = false
}) => {
  const { asPath } = useRouter();
  const fullTitle = title.includes(SITE_NAME) ? title : `${title} | ${SITE_NAME}`;

  // Default canonical is the current path without query string or hash, so tracking
  // parameters (?i=, ?web, ?utm_*) never create duplicate URLs.
  const pathOnly = (asPath || '/').split(/[?#]/)[0];
  const canonicalUrl = canonical || `${SITE_URL}${pathOnly === '/' ? '' : pathOnly.replace(/\/$/, '')}`;
  const image = toAbsoluteUrl(ogImage);

  return (
    <Head>
      <title>{fullTitle}</title>
      <meta name="description" content={description} />

      {/* Canonical Link (not emitted for noindex pages) */}
      {!noIndex && <link rel="canonical" href={canonicalUrl} />}

      {/* Open Graph / Facebook */}
      <meta property="og:type" content={ogType} />
      <meta property="og:title" content={fullTitle} />
      <meta property="og:description" content={description} />
      <meta property="og:image" content={image} />
      <meta property="og:url" content={ogUrl || canonicalUrl} />
      <meta property="og:site_name" content={SITE_NAME} />
      <meta property="og:locale" content="en_IN" />

      {/* Twitter */}
      <meta name="twitter:card" content="summary_large_image" />
      <meta name="twitter:title" content={fullTitle} />
      <meta name="twitter:description" content={description} />
      <meta name="twitter:image" content={image} />

      {/* Robots */}
      <meta name="robots" content={noIndex ? 'noindex, nofollow' : 'index, follow'} />
    </Head>
  );
};

export default CustomHead;
