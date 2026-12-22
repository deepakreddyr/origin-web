import Head from 'next/head';
import React from 'react';

/**
 * SEO for the subscription box pages: shared copy, the structured data the listing emits,
 * and the head data for one basket's plan page (built server-side from the public item detail).
 */

export const SITE_URL = 'https://originfresh.in';

export const SUBSCRIPTION_SEO = {
  title: 'Fruit & Vegetable Subscription Box, Delivered Every Sunday | Origin Fresh',
  description:
    'A 4-week fruit, vegetable or mixed crate of farm-fresh produce, delivered every Sunday morning, with free Hidden Harvest surprises from a faraway continent in every box.'
};

const breadcrumbs = (items: { name: string; path: string }[]) => ({
  '@context': 'https://schema.org',
  '@type': 'BreadcrumbList',
  itemListElement: items.map((item, index) => ({
    '@type': 'ListItem',
    position: index + 1,
    name: item.name,
    item: `${SITE_URL}${item.path}`
  }))
});

const HOME_CRUMB = { name: 'Home', path: '/' };
const LISTING_CRUMB = { name: 'Subscription Box', path: '/subscriptionbox' };

export const JsonLd: React.FC<{ data: object[] }> = ({ data }) => (
  <Head>
    {data.map((item, index) => (
      <script key={index} type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(item) }} />
    ))}
  </Head>
);

export const subscriptionListingJsonLd = () => [
  breadcrumbs([HOME_CRUMB, LISTING_CRUMB]),
  {
    '@context': 'https://schema.org',
    '@type': 'Service',
    name: 'Origin Fresh Subscription Box',
    serviceType: 'Fruit and vegetable subscription box',
    description: SUBSCRIPTION_SEO.description,
    url: `${SITE_URL}/subscriptionbox`,
    areaServed: { '@type': 'City', name: 'Bengaluru' },
    provider: { '@type': 'Organization', name: 'Origin Fresh', url: SITE_URL }
  }
];

// Head data for /subscriptionbox/build?basket=<id>
export interface BasketSeo {
  id: number;
  name: string;
  title: string;
  description: string;
  image: string | null;
  lowestPrice: number | null;
  canonical: string;
}

const plainText = (value: unknown) =>
  typeof value === 'string'
    ? value
        .replace(/<[^>]*>/g, ' ')
        .replace(/\s+/g, ' ')
        .trim()
    : '';

// `response` is the public item detail: { data: SubscriptionItemResource, seo?: { title, description } }
export const buildBasketSeo = (id: number, response: any): BasketSeo | null => {
  const item = response?.data;
  if (!item?.name) return null;
  const seo = response?.seo ?? null;
  const prices: number[] = (item.multiple_uoms || [])
    .map((uom: any) => Number(uom?.price))
    .filter((price: number) => Number.isFinite(price) && price > 0);
  const description =
    plainText(seo?.description) ||
    plainText(item.item_description) ||
    `${item.name}: a 4-week crate of farm-fresh produce delivered every Sunday, with free Hidden Harvest surprises from a faraway continent.`;

  return {
    id,
    name: item.name,
    title: `${plainText(seo?.title) || item.name} | Subscription Box | Origin Fresh`,
    description: description.slice(0, 300),
    image: item.website_image || item.image || null,
    lowestPrice: prices.length ? Math.min(...prices) : null,
    canonical: `${SITE_URL}/subscriptionbox/build?basket=${id}`
  };
};

export const basketJsonLd = (basket: BasketSeo) => [
  breadcrumbs([HOME_CRUMB, LISTING_CRUMB, { name: basket.name, path: `/subscriptionbox/build?basket=${basket.id}` }]),
  {
    '@context': 'https://schema.org',
    '@type': 'Product',
    name: basket.name,
    description: basket.description,
    ...(basket.image && { image: [basket.image] }),
    brand: { '@type': 'Brand', name: 'Origin Fresh' },
    ...(basket.lowestPrice && {
      offers: {
        '@type': 'Offer',
        url: basket.canonical,
        priceCurrency: 'INR',
        price: basket.lowestPrice,
        availability: 'https://schema.org/InStock'
      }
    })
  }
];
