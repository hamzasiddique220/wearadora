import { STORE_CONFIG } from '@/lib/constants';
import { productHandle } from '@/lib/utils';
import { collectionFor, productTypeOf } from '@/lib/collections';
import { fetchAllProducts } from '@/lib/server/firestoreRest';
import type { Product } from '@/types';

/**
 * Live product catalogue as CSV for partners (e.g. a marketplace), at
 * /products.csv. Open it in Google Sheets with
 *   =IMPORTDATA("https://wearadora.com/products.csv")
 * and the sheet stays current on its own.
 *
 * Products only (shoes and jewellery). Watches are left out on purpose, and
 * no customer or order data is ever included. Jewellery is listed even when
 * it is hidden on the storefront, because partners sell the full range.
 */
export const revalidate = 600;

const COLUMNS = [
  'Name',
  'SKU',
  'Collection',
  'Category',
  'Price (Rs)',
  'Original Price (Rs)',
  'Total Stock',
  'Colors',
  'Sizes',
  'Stock per Color and Size',
  'Description',
  'Main Image',
  'Other Images',
  'Product Link',
  'Best Seller',
  'New',
  'Added On',
] as const;

function cell(value: unknown): string {
  const text = String(value ?? '');
  return /[",\r\n]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
}

function toRow(p: Product): Record<(typeof COLUMNS)[number], unknown> {
  const images = Array.from(new Set([...(p.images || []), p.image].filter(Boolean)));
  return {
    Name: p.name,
    SKU: p.sku || '',
    Collection: collectionFor(productTypeOf(p)).label,
    Category: p.category,
    'Price (Rs)': p.price ?? '',
    'Original Price (Rs)': p.originalPrice && p.originalPrice > 0 ? p.originalPrice : '',
    'Total Stock': p.stock ?? '',
    Colors: (p.colors || []).join(', '),
    Sizes: (p.sizes || []).join(', '),
    'Stock per Color and Size': Object.entries(p.variantStock || {})
      .map(([key, count]) => `${key.replace('__', ' size ')}: ${count}`)
      .join('; '),
    Description: (p.description || '').replace(/\s+/g, ' ').trim(),
    'Main Image': images[0] || '',
    'Other Images': images.slice(1).join(' | '),
    'Product Link': `${STORE_CONFIG.siteUrl}/product/${productHandle(p)}`,
    'Best Seller': p.isBestSeller ? 'Yes' : 'No',
    New: p.isNew ? 'Yes' : 'No',
    'Added On': (p.createdAt || '').slice(0, 10),
  };
}

export async function GET(): Promise<Response> {
  const products = (await fetchAllProducts())
    .filter((p) => productTypeOf(p) !== 'watches')
    .map(toRow)
    .sort(
      (a, b) =>
        String(a.Collection).localeCompare(String(b.Collection)) ||
        String(a.Category).localeCompare(String(b.Category)) ||
        String(a.Name).localeCompare(String(b.Name))
    );

  const csv = [
    COLUMNS.join(','),
    ...products.map((row) => COLUMNS.map((c) => cell(row[c])).join(',')),
  ].join('\r\n');

  return new Response(csv, {
    headers: {
      'Content-Type': 'text/csv; charset=utf-8',
      'Content-Disposition': 'inline; filename="wearadora-products.csv"',
      'Cache-Control': 'public, max-age=600, stale-while-revalidate=3600',
      // A data file for partners, not a page for search results.
      'X-Robots-Tag': 'noindex',
    },
  });
}
