import type { Product, ProductType } from '@/types';
import { getProductType } from './constants';
import { jewelryCategoryHref } from './categories';
import { SHOES_BASE, slippersCategoryHref } from './footwearCategories';

/** Public URL of the watches collection (one category, so no sub-pages). */
export const WATCHES_BASE = '/watches';

/** The product's collection, falling back to its category for older products. */
export const productTypeOf = (p: Pick<Product, 'productType' | 'category'>): ProductType =>
  p.productType || getProductType(p.category as string);

const COLLECTIONS: Record<ProductType, { label: string; href: string }> = {
  slippers: { label: 'Shoes', href: SHOES_BASE },
  jewelry: { label: 'Jewellery', href: '/jewelry' },
  watches: { label: 'Watches', href: WATCHES_BASE },
};

/** Display name and listing URL of a collection, e.g. { label: 'Watches', href: '/watches' }. */
export const collectionFor = (type: ProductType) => COLLECTIONS[type];

/** The most specific listing page for a product category within its collection. */
export function categoryHrefFor(type: ProductType, category?: string): string {
  if (type === 'slippers') return slippersCategoryHref(category);
  if (type === 'jewelry') return jewelryCategoryHref(category);
  return WATCHES_BASE;
}
