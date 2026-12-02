import { test } from 'node:test';
import assert from 'node:assert/strict';
import type { Product } from '@/types';
import { COLOR_FAMILIES, colorFamily, hexForName } from '@/lib/colors';
import {
  applyFilters,
  buildChoices,
  countActive,
  EMPTY_FILTERS,
  filtersFromParams,
  filtersToParams,
  matchedColor,
  matchesSearch,
  type ProductFilters,
} from '@/lib/productFilters';

const product = (id: string, over: Partial<Product>): Product => ({
  id,
  name: id,
  category: 'Heels',
  price: 2000,
  stock: 5,
  image: '',
  description: '',
  createdAt: '2026-01-01',
  ...over,
});

const pumps = product('pumps', {
  colors: ['Black', 'Emerald green'],
  variantStock: { Black__7: 2, Black__8: 0, 'Emerald green__8': 3 },
  occasions: ['party', 'wedding'],
  originalPrice: 2500,
  soldCount: 10,
});
const slides = product('slides', {
  category: 'Slides',
  sizes: [7, 9],
  price: 1200,
  occasions: ['daily'],
  createdAt: '2026-02-01',
});
const necklace = product('necklace', { category: 'Necklace', price: 5200, stock: 0, material: 'Zircon' });
const all = [pumps, slides, necklace];

const ids = (patch: Partial<ProductFilters>, includeSoldOut = false) =>
  applyFilters(all, { ...EMPTY_FILTERS, ...patch }, { includeSoldOut }).map((p) => p.id);

test('no filters keep every product in order', () => {
  assert.deepEqual(ids({}), ['pumps', 'slides', 'necklace']);
});

test('occasion matches any chosen one; "none" finds untagged products', () => {
  assert.deepEqual(ids({ occasions: ['wedding', 'daily'] }), ['pumps', 'slides']);
  assert.deepEqual(ids({ occasions: ['none'] }), ['necklace']);
});

test('shoppers only see sizes they can buy; admin sees sold-out sizes too', () => {
  assert.deepEqual(ids({ sizes: [7] }), ['pumps', 'slides']);
  assert.deepEqual(ids({ sizes: [8], colors: ['Black'] }), []);
  assert.deepEqual(ids({ sizes: [8], colors: ['Black'] }, true), ['pumps']);
});

test('size and color must be available together', () => {
  assert.deepEqual(ids({ sizes: [8], colors: ['Green'] }), ['pumps']);
  assert.deepEqual(ids({ sizes: [7], colors: ['Green'] }), []);
});

test('price, stock and sale', () => {
  assert.deepEqual(ids({ minPrice: 1000, maxPrice: 2000 }), ['pumps', 'slides']);
  assert.deepEqual(ids({ stock: 'out' }), ['necklace']);
  assert.deepEqual(ids({ sale: true }), ['pumps']);
});

test('sorting', () => {
  assert.deepEqual(ids({ sort: 'price-asc' }), ['slides', 'pumps', 'necklace']);
  assert.equal(ids({ sort: 'newest' })[0], 'slides');
  assert.equal(ids({ sort: 'popular' })[0], 'pumps');
});

test('a color filter picks the color whose photo to show', () => {
  assert.equal(matchedColor(pumps, { ...EMPTY_FILTERS, colors: ['Green'] }), 'Emerald green');
  assert.equal(matchedColor(pumps, EMPTY_FILTERS), undefined);
});

test('choices leave out what the listing does not have and count the rest', () => {
  const c = buildChoices(all, { ...EMPTY_FILTERS, occasions: ['party'] });
  assert.deepEqual(c.occasions.map((o) => o.value), ['daily', 'party', 'wedding']);
  assert.deepEqual(c.sizes, [
    { value: 7, count: 1 },
    { value: 8, count: 1 },
    { value: 9, count: 0 },
  ]);
  assert.deepEqual(c.colors.map((o) => o.value), ['Black', 'Green']);
});

test('filters survive the URL and other parameters are kept', () => {
  const f: ProductFilters = {
    ...EMPTY_FILTERS,
    occasions: ['party'],
    sizes: [7, 8],
    colors: ['Beige & Nude'],
    minPrice: 1000,
    sale: true,
    sort: 'price-asc',
  };
  const params = filtersToParams(f, new URLSearchParams('category=Heels&size=5'));
  assert.equal(params.get('category'), 'Heels');
  assert.deepEqual(
    JSON.parse(JSON.stringify(filtersFromParams(new URLSearchParams(params.toString())))),
    JSON.parse(JSON.stringify(f))
  );
  assert.equal(filtersToParams(EMPTY_FILTERS, params).toString(), 'category=Heels');
});

test('junk in the URL is ignored', () => {
  const f = filtersFromParams(
    new URLSearchParams('size=abc&occasion=x&color=constructor&sort=toString&min=-4&stock=zz')
  );
  assert.equal(countActive(f), 0);
  assert.equal(f.sort, 'featured');
});

test('search needs every word, across name, color and occasion', () => {
  assert.ok(matchesSearch(pumps, 'green pumps'));
  assert.ok(matchesSearch(pumps, 'wedding'));
  assert.ok(!matchesSearch(pumps, 'green slides'));
  const tagged = { ...pumps, tag: 'flat sandals' };
  assert.ok(!matchesSearch(tagged, 'sandals'));
  assert.ok(matchesSearch(tagged, 'sandals', true));
});

test('every color name belongs to a family', () => {
  for (const { names } of Object.values(COLOR_FAMILIES))
    for (const name of names) {
      assert.ok(hexForName(name), name);
      assert.ok(colorFamily('Custom', { Custom: hexForName(name)! }), name);
    }
  assert.equal(colorFamily('Dark brown'), 'Brown');
  assert.equal(colorFamily('Candy', { Candy: '#ff7799' }), 'Pink');
  assert.equal(colorFamily('Mystery'), undefined);
});
