/**
 * Structured data for pages that list categories and products (homepage, /shop), built from the
 * same API sections the page renders: the category grid and the "products-recommendation" rows.
 */

const SITE_URL = 'https://originfresh.in';
const slug = (value: string) => value.replace(/ /g, '-').toLowerCase();

export interface PageSeo {
  title: string | null;
  description: string | null;
}

// Same link as the category tiles: the category's first sub-category listing
export const categoryHref = (category: any) => {
  const catName = slug(category.name || category.title || '');
  const firstSub = category?.sub_categories?.[0];
  if (firstSub) return `/shop/${catName}/${category.id}/${slug(firstSub.name || firstSub.title || '')}/${firstSub.id}`;
  if (category.id === 15 || catName.includes('blends')) return '/shop/blends/15/cold-press/53';
  return `/shop/${catName}/${category.id}/${catName}/${category.id}`;
};

const productHref = (item: any) => `/${encodeURIComponent(slug(String(item.name)))}/${item.id}`;

/**
 * One ItemList for the category grid (with each category's admin SEO description when set) and one
 * per non-empty products-recommendation section, named after the section.
 */
export const listingStructuredData = (sections: any[] | null | undefined) => {
  if (!Array.isArray(sections)) return [];
  const lists: object[] = [];

  const categories = sections.find((section) => section?.type === 'main-category')?.data;
  if (Array.isArray(categories) && categories.length > 0) {
    lists.push({
      '@context': 'https://schema.org',
      '@type': 'ItemList',
      name: 'Shop by category',
      itemListElement: categories.map((category: any, index: number) => ({
        '@type': 'ListItem',
        position: index + 1,
        url: `${SITE_URL}${categoryHref(category)}`,
        name: category.name,
        ...(category.seo?.description && { description: category.seo.description })
      }))
    });
  }

  sections
    .filter(
      (section) => section?.type === 'products-recommendation' && Array.isArray(section.data) && section.data.length
    )
    .forEach((section) => {
      lists.push({
        '@context': 'https://schema.org',
        '@type': 'ItemList',
        name: section.title,
        itemListElement: section.data.slice(0, 30).map((item: any, index: number) => ({
          '@type': 'ListItem',
          position: index + 1,
          url: `${SITE_URL}${productHref(item)}`,
          name: item.name
        }))
      });
    });

  return lists;
};
