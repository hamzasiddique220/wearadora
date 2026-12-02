import type { Product } from '@/types';
import { OCCASIONS, normalizeCategory } from '@/lib/constants';
import { COLOR_FAMILIES, colorFamily } from '@/lib/colors';
import { sizesForColor, stockForVariant } from '@/lib/variants';

/** One filter system shared by every listing page and the admin product list. */
export interface ProductFilters {
  categories: string[];
  occasions: string[];
  sizes: number[];
  /** Color families ("Green"), so "Emerald green" and "Mint" are found together. */
  colors: string[];
  materials: string[];
  minPrice?: number;
  maxPrice?: number;
  stock: '' | 'in' | 'low' | 'out';
  sale: boolean;
  isNew: boolean;
  best: boolean;
  sort: SortKey;
}

export type SortKey = 'featured' | 'newest' | 'price-asc' | 'price-desc' | 'popular' | 'discount';

export const SORT_LABELS: Record<SortKey, string> = {
  featured: 'Featured',
  newest: 'Newest first',
  'price-asc': 'Price: low to high',
  'price-desc': 'Price: high to low',
  popular: 'Most sold',
  discount: 'Biggest discount',
};

export const EMPTY_FILTERS: ProductFilters = {
  categories: [],
  occasions: [],
  sizes: [],
  colors: [],
  materials: [],
  stock: '',
  sale: false,
  isNew: false,
  best: false,
  sort: 'featured',
};

/** Admin-only occasion choice: products that still need an occasion. */
export const NO_OCCASION = 'none';

export const LOW_STOCK = 3;

export const PRICE_BUCKETS: { label: string; min?: number; max?: number }[] = [
  { label: 'Under Rs. 1,000', max: 1000 },
  { label: 'Rs. 1,000 – 2,000', min: 1000, max: 2000 },
  { label: 'Rs. 2,000 – 3,000', min: 2000, max: 3000 },
  { label: 'Rs. 3,000 – 5,000', min: 3000, max: 5000 },
  { label: 'Over Rs. 5,000', min: 5000 },
];

const isOnSale = (p: Product) => !!p.originalPrice && p.originalPrice > p.price;
const discountOf = (p: Product) => (isOnSale(p) ? 1 - p.price / p.originalPrice! : 0);
const stockOf = (p: Product) => Number(p.stock) || 0;
const hasVariantStock = (p: Product) =>
  !!p.colors?.length && Object.keys(p.variantStock || {}).length > 0;

interface MatchOptions {
  /** Admin sees a size even when it is sold out; shoppers only see sizes they can buy. */
  includeSoldOut?: boolean;
}

/** Sizes and color families are checked together: "Black" + "8" must be a pair
 *  of black shoes in size 8, not black shoes that come in 8 only in red. */
function matchesVariant(p: Product, f: ProductFilters, opts: MatchOptions): boolean {
  if (f.sizes.length === 0 && f.colors.length === 0) return true;
  const colors = (p.colors || []).filter((c) => {
    if (f.colors.length === 0) return true;
    const family = colorFamily(c, p.colorHex);
    return !!family && f.colors.includes(family);
  });
  if (f.colors.length > 0 && colors.length === 0) return false;
  if (f.sizes.length === 0) return true;
  if (!hasVariantStock(p)) {
    return (
      (opts.includeSoldOut || stockOf(p) > 0) &&
      (p.sizes || []).some((s) => f.sizes.includes(Number(s)))
    );
  }
  return colors.some((c) =>
    sizesForColor(p.variantStock, c).some(
      (s) =>
        f.sizes.includes(s) &&
        (opts.includeSoldOut || stockForVariant(p.variantStock, c, s) > 0)
    )
  );
}

export function matchesFilters(
  p: Product,
  f: ProductFilters,
  opts: MatchOptions = {}
): boolean {
  if (f.categories.length > 0 && !f.categories.includes(normalizeCategory(p.category as string)))
    return false;
  if (f.occasions.length > 0) {
    const own = p.occasions || [];
    const hit = f.occasions.some((o) =>
      o === NO_OCCASION ? own.length === 0 : own.includes(o)
    );
    if (!hit) return false;
  }
  if (f.materials.length > 0 && !(p.material && f.materials.includes(p.material))) return false;
  if (f.minPrice !== undefined && p.price < f.minPrice) return false;
  if (f.maxPrice !== undefined && p.price > f.maxPrice) return false;
  if (f.stock === 'in' && stockOf(p) <= 0) return false;
  if (f.stock === 'out' && stockOf(p) > 0) return false;
  if (f.stock === 'low' && (stockOf(p) <= 0 || stockOf(p) > LOW_STOCK)) return false;
  if (f.sale && !isOnSale(p)) return false;
  if (f.isNew && !p.isNew) return false;
  if (f.best && !p.isBestSeller) return false;
  return matchesVariant(p, f, opts);
}

/** 'featured' keeps the order the page already chose. */
export function sortProducts(products: Product[], sort: SortKey): Product[] {
  if (sort === 'featured') return products;
  const compare: Record<Exclude<SortKey, 'featured'>, (a: Product, b: Product) => number> = {
    newest: (a, b) => (b.createdAt || '').localeCompare(a.createdAt || ''),
    'price-asc': (a, b) => a.price - b.price,
    'price-desc': (a, b) => b.price - a.price,
    popular: (a, b) => (b.soldCount || 0) - (a.soldCount || 0),
    discount: (a, b) => discountOf(b) - discountOf(a),
  };
  return [...products].sort(compare[sort]);
}

export const applyFilters = (
  products: Product[],
  f: ProductFilters,
  opts: MatchOptions = {}
): Product[] =>
  sortProducts(
    products.filter((p) => matchesFilters(p, f, opts)),
    f.sort
  );

/** Name, SKU, category, color and occasion; every typed word must appear.
 *  Tags hold long SEO keyword lists that would match almost anything, so only
 *  admin searches them. */
export function matchesSearch(p: Product, query: string, includeTag = false): boolean {
  const words = query.trim().toLowerCase().split(/\s+/).filter(Boolean);
  if (words.length === 0) return true;
  const text = [
    p.name,
    p.sku,
    includeTag && p.tag,
    p.category,
    ...(p.colors || []),
    ...(p.occasions || []).map(occasionLabel),
  ]
    .filter(Boolean)
    .join(' ')
    .toLowerCase();
  return words.every((w) => text.includes(w));
}

/** The product's own color that a color filter matched, so its card can show
 *  that color's photo. */
export const matchedColor = (p: Product, f: ProductFilters): string | undefined =>
  f.colors.length === 0
    ? undefined
    : (p.colors || []).find((c) =>
        matchesVariant({ ...p, colors: [c] }, f, {})
      );

/** How many filters are on. Sorting is not a filter. */
export const countActive = (f: ProductFilters): number =>
  f.categories.length +
  f.occasions.length +
  f.sizes.length +
  f.colors.length +
  f.materials.length +
  (f.minPrice !== undefined || f.maxPrice !== undefined ? 1 : 0) +
  (f.stock ? 1 : 0) +
  [f.sale, f.isNew, f.best].filter(Boolean).length;

export const occasionLabel = (slug: string): string =>
  slug === NO_OCCASION
    ? 'No occasion set'
    : OCCASIONS.find((o) => o.slug === slug)?.label || slug;

/* ----------------------------------------------------------------- choices */

export interface Choice<T = string> {
  value: T;
  count: number;
}

export interface FilterChoices {
  categories: Choice[];
  occasions: Choice[];
  sizes: Choice<number>[];
  colors: Choice[];
  materials: Choice[];
  prices: ((typeof PRICE_BUCKETS)[number] & { count: number })[];
  sale: number;
  isNew: number;
  best: number;
  inStock: number;
  lowStock: number;
  outOfStock: number;
}

/**
 * What can be picked, with how many products each pick would show given the
 * OTHER filters already on. A choice nothing in this listing has is left out;
 * one that is merely ruled out by other filters stays, with a count of 0.
 */
export function buildChoices(
  products: Product[],
  f: ProductFilters,
  opts: MatchOptions = {}
): FilterChoices {
  const count = (patch: Partial<ProductFilters>) => {
    const next = { ...f, ...patch };
    return products.reduce((n, p) => n + (matchesFilters(p, next, opts) ? 1 : 0), 0);
  };
  const exists = (patch: Partial<ProductFilters>) =>
    products.some((p) => matchesFilters(p, { ...EMPTY_FILTERS, ...patch }, opts));

  const choices = <T,>(values: T[], patch: (v: T) => Partial<ProductFilters>): Choice<T>[] =>
    values
      .filter((v) => exists(patch(v)))
      .map((value) => ({ value, count: count(patch(value)) }));

  const unique = <T,>(values: T[]) => Array.from(new Set(values));
  const allSizes = unique(
    products.flatMap((p) =>
      hasVariantStock(p)
        ? p.colors!.flatMap((c) => sizesForColor(p.variantStock, c))
        : (p.sizes || []).map(Number)
    )
  ).sort((a, b) => a - b);

  return {
    categories: choices(
      unique(products.map((p) => normalizeCategory(p.category as string))).filter(Boolean).sort(),
      (v) => ({ categories: [v] })
    ),
    occasions: choices(
      [...OCCASIONS.map((o) => o.slug as string), ...(opts.includeSoldOut ? [NO_OCCASION] : [])],
      (v) => ({ occasions: [v] })
    ),
    sizes: choices(allSizes, (v) => ({ sizes: [v] })),
    colors: choices(Object.keys(COLOR_FAMILIES), (v) => ({ colors: [v] })),
    materials: choices(
      unique(products.map((p) => p.material).filter((m): m is NonNullable<typeof m> => !!m)),
      (v) => ({ materials: [v] })
    ),
    prices: PRICE_BUCKETS.filter((b) => exists({ minPrice: b.min, maxPrice: b.max })).map((b) => ({
      ...b,
      count: count({ minPrice: b.min, maxPrice: b.max }),
    })),
    sale: count({ sale: true }),
    isNew: count({ isNew: true }),
    best: count({ best: true }),
    inStock: count({ stock: 'in' }),
    lowStock: count({ stock: 'low' }),
    outOfStock: count({ stock: 'out' }),
  };
}

/* --------------------------------------------------------------------- URL */

const URL_KEYS = [
  'cat', 'occasion', 'size', 'color', 'material', 'min', 'max', 'stock', 'sale', 'new', 'best', 'sort',
] as const;

const priceParam = (raw: string | null): number | undefined => {
  const n = raw ? Number(raw) : NaN;
  return Number.isFinite(n) && n >= 0 ? n : undefined;
};

/** Filters live in the URL so a filtered page can be shared, bookmarked or
 *  linked from an ad, and survives going into a product and back. */
export function filtersFromParams(params: URLSearchParams): ProductFilters {
  const list = (key: string) => (params.get(key) || '').split(',').filter(Boolean);
  const stock = params.get('stock');
  const sort = params.get('sort');
  return {
    categories: list('cat'),
    occasions: list('occasion').filter(
      (o) => o === NO_OCCASION || OCCASIONS.some((x) => x.slug === o)
    ),
    sizes: list('size').map(Number).filter((n) => Number.isFinite(n) && n > 0),
    colors: list('color').filter((c) => Object.keys(COLOR_FAMILIES).includes(c)),
    materials: list('material'),
    minPrice: priceParam(params.get('min')),
    maxPrice: priceParam(params.get('max')),
    stock: stock === 'in' || stock === 'low' || stock === 'out' ? stock : '',
    sale: params.get('sale') === '1',
    isNew: params.get('new') === '1',
    best: params.get('best') === '1',
    sort: sort && Object.keys(SORT_LABELS).includes(sort) ? (sort as SortKey) : 'featured',
  };
}

/** Writes the filters into `params`, leaving every other parameter alone. */
export function filtersToParams(f: ProductFilters, params: URLSearchParams): URLSearchParams {
  const next = new URLSearchParams(params);
  URL_KEYS.forEach((k) => next.delete(k));
  const values: Record<(typeof URL_KEYS)[number], string> = {
    cat: f.categories.join(','),
    occasion: f.occasions.join(','),
    size: f.sizes.join(','),
    color: f.colors.join(','),
    material: f.materials.join(','),
    min: f.minPrice === undefined ? '' : String(f.minPrice),
    max: f.maxPrice === undefined ? '' : String(f.maxPrice),
    stock: f.stock,
    sale: f.sale ? '1' : '',
    new: f.isNew ? '1' : '',
    best: f.best ? '1' : '',
    sort: f.sort === 'featured' ? '' : f.sort,
  };
  URL_KEYS.forEach((k) => values[k] && next.set(k, values[k]));
  return next;
}
