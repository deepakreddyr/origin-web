import { GetServerSideProps } from 'next';
import { unprotectedUrl } from '@/url';
import { PUBLIC_API_HEADERS } from '@/utilities/publicApiHeaders';

const BASE_URL = 'https://originfresh.in';

// Live static pages only (subscriptionbox is not launched; /mango is closed).
const STATIC_PAGES = [
  '',
  '/shop',
  '/about',
  '/impact',
  '/organiccertifications',
  '/subscription',
  '/privacy-policy',
  '/refund-policy',
  '/terms-and-conditions'
];

const slugify = (name: string) => encodeURIComponent(name.replace(/ /g, '-').toLowerCase());

const escapeXml = (value: string) =>
  value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');

const fetchJson = async (path: string) => {
  const response = await fetch(`${process.env.NEXT_PUBLIC_BACKEND_API_URL}${path}`, { headers: PUBLIC_API_HEADERS });
  if (!response.ok) return null;
  return response.json();
};

// Public skip-login endpoints need no token or store-id, so this lists the default-store catalogue.
const collectCatalogueUrls = async () => {
  const urls = new Set<string>();

  const shopJson = await fetchJson(unprotectedUrl['getShopDetails']);
  const categories: any[] = shopJson?.data?.find((section: any) => section.type === 'main-category')?.data ?? [];

  const subCategoryRequests: Promise<void>[] = [];

  categories.forEach((category) => {
    const categorySlug = slugify(category.name);
    const subCategories: any[] = category.sub_categories ?? [];

    subCategories.forEach((sub) => {
      urls.add(`${BASE_URL}/shop/${categorySlug}/${category.id}/${slugify(sub.name)}/${sub.id}`);

      subCategoryRequests.push(
        fetchJson(`${unprotectedUrl['getCategories']}/${category.id}/sub-categories/${sub.id}`)
          .then((json) => {
            (json?.items ?? []).forEach((item: any) => {
              if (item?.id && item?.name) urls.add(`${BASE_URL}/${slugify(item.name)}/${item.id}`);
            });
          })
          .catch(() => undefined)
      );
    });
  });

  await Promise.all(subCategoryRequests);
  return Array.from(urls);
};

const generateSiteMap = (urls: string[]) => `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls.map((url) => `  <url>\n    <loc>${escapeXml(url)}</loc>\n  </url>`).join('\n')}
</urlset>
`;

function SiteMap() {
  // getServerSideProps writes the XML response
}

export const getServerSideProps: GetServerSideProps = async ({ res }) => {
  try {
    const catalogueUrls = await collectCatalogueUrls();
    const urls = [...STATIC_PAGES.map((path) => `${BASE_URL}${path}`), ...catalogueUrls];

    res.setHeader('Content-Type', 'application/xml; charset=utf-8');
    res.setHeader('Cache-Control', 'public, s-maxage=3600, stale-while-revalidate=86400');
    res.write(generateSiteMap(urls));
    res.end();
  } catch (error) {
    console.error('Error generating sitemap:', error);
    res.statusCode = 500;
    res.end();
  }

  return { props: {} };
};

export default SiteMap;
