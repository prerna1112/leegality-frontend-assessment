import { describe, test, expect } from 'vitest';
import { filterProducts, paginate } from './filters';

// Small fixture covering: missing brand, whitespace/casing drift, varied prices.
// Mirrors the Q&A §2c integration sketch but uses Apple + Samsung only
// (DummyJSON lacks the brands the sketch used as placeholders).
const FIXTURE = [
  { id: 1, title: 'iPhone 14 Pro', price: 999, brand: 'Apple' },
  { id: 2, title: 'Galaxy S23', price: 899, brand: 'Samsung' },
  { id: 3, title: 'iPad Mini', price: 699, brand: 'Apple' },
  { id: 4, title: 'AirPods Pro', price: 249, brand: ' Apple ' }, // whitespace drift
  { id: 5, title: 'Galaxy Buds', price: 149, brand: 'samsung' }, // case drift
  { id: 6, title: 'Mystery Tablet', price: 399 }, // no brand field
  { id: 7, title: 'Generic Phone', price: 49, brand: 'NoName' },
];

describe('filterProducts', () => {
  test('no filters → returns all products', () => {
    const result = filterProducts(FIXTURE, {});
    expect(result).toHaveLength(FIXTURE.length);
    expect(result.map((p) => p.id)).toEqual([1, 2, 3, 4, 5, 6, 7]);
  });

  test('undefined filters arg → returns all products (defensive)', () => {
    expect(filterProducts(FIXTURE)).toHaveLength(FIXTURE.length);
  });

  test('non-array products → empty array (defensive)', () => {
    expect(filterProducts(null, {})).toEqual([]);
    expect(filterProducts(undefined, { q: 'x' })).toEqual([]);
  });

  test('minPrice only → excludes products below threshold', () => {
    const result = filterProducts(FIXTURE, { minPrice: 500 });
    expect(result.map((p) => p.id)).toEqual([1, 2, 3]);
  });

  test('maxPrice only → excludes products above threshold', () => {
    // prices: id4=249, id5=149, id7=49 are ≤300; id6=399 excluded.
    const result = filterProducts(FIXTURE, { maxPrice: 300 });
    expect(result.map((p) => p.id)).toEqual([4, 5, 7]);
  });

  test('minPrice + maxPrice combined → keeps in-range only', () => {
    // [200,800]: id3=699, id4=249, id6=399 in range; id2=899 excluded.
    const result = filterProducts(FIXTURE, { minPrice: 200, maxPrice: 800 });
    expect(result.map((p) => p.id)).toEqual([3, 4, 6]);
  });

  test('brand single → matches only that brand; brandless products excluded', () => {
    const result = filterProducts(FIXTURE, { brands: ['Apple'] });
    // id=6 has no brand, must NOT match (plan §9b.16).
    expect(result.map((p) => p.id)).toEqual([1, 3, 4]);
  });

  test('brand multi (OR semantics) → matches any selected brand', () => {
    const result = filterProducts(FIXTURE, { brands: ['Apple', 'Samsung'] });
    expect(result.map((p) => p.id)).toEqual([1, 2, 3, 4, 5]);
  });

  test('brand case-insensitivity → "apple" and "Apple" match the same products', () => {
    const lower = filterProducts(FIXTURE, { brands: ['apple'] });
    const upper = filterProducts(FIXTURE, { brands: ['Apple'] });
    expect(lower.map((p) => p.id)).toEqual(upper.map((p) => p.id));
    expect(lower.map((p) => p.id)).toEqual([1, 3, 4]);
  });

  test('brand whitespace tolerance → " Apple " in product matches "Apple" filter', () => {
    const result = filterProducts(FIXTURE, { brands: ['Apple'] });
    // id=4 has brand " Apple " with spaces — must still match.
    expect(result.map((p) => p.id)).toContain(4);
  });

  test('search q → case-insensitive title substring match', () => {
    const result = filterProducts(FIXTURE, { q: 'GALAXY' });
    expect(result.map((p) => p.id)).toEqual([2, 5]);
  });

  test('search q → whitespace-trimmed query', () => {
    const result = filterProducts(FIXTURE, { q: '   iPhone   ' });
    expect(result.map((p) => p.id)).toEqual([1]);
  });

  test('search q → whitespace-only query is ignored (returns all)', () => {
    const result = filterProducts(FIXTURE, { q: '   ' });
    expect(result).toHaveLength(FIXTURE.length);
  });

  test('combined: price + brand + search (Q&A §2c shape, Apple+Samsung)', () => {
    const result = filterProducts(FIXTURE, {
      minPrice: 800,
      brands: ['Apple', 'Samsung'],
      q: 'phone',
    });
    // iPhone 14 Pro (999, Apple) — only product matching all three.
    // Galaxy S23 doesn't contain "phone" in its title.
    expect(result).toEqual([
      { id: 1, title: 'iPhone 14 Pro', price: 999, brand: 'Apple' },
    ]);
  });

  test('empty result → combination that matches zero products', () => {
    const result = filterProducts(FIXTURE, {
      minPrice: 5000,
      brands: ['Apple'],
    });
    expect(result).toEqual([]);
  });

  test('does not mutate input array', () => {
    const snapshot = FIXTURE.map((p) => ({ ...p }));
    filterProducts(FIXTURE, { minPrice: 200, brands: ['Apple'], q: 'pro' });
    expect(FIXTURE).toEqual(snapshot);
  });
});

describe('paginate', () => {
  const items = Array.from({ length: 21 }, (_, i) => ({ id: i + 1 }));

  test('page 1 → first slice', () => {
    const { slice, totalPages, clampedPage } = paginate(items, 1, 8);
    expect(slice.map((x) => x.id)).toEqual([1, 2, 3, 4, 5, 6, 7, 8]);
    expect(totalPages).toBe(3);
    expect(clampedPage).toBe(1);
  });

  test('page 2 → middle slice', () => {
    const { slice, clampedPage } = paginate(items, 2, 8);
    expect(slice.map((x) => x.id)).toEqual([9, 10, 11, 12, 13, 14, 15, 16]);
    expect(clampedPage).toBe(2);
  });

  test('last page → partial slice (21 items, pageSize 8 → 3 pages)', () => {
    const { slice, totalPages, clampedPage } = paginate(items, 3, 8);
    expect(slice.map((x) => x.id)).toEqual([17, 18, 19, 20, 21]);
    expect(totalPages).toBe(3);
    expect(clampedPage).toBe(3);
  });

  test('clamps page=999 to totalPages', () => {
    const { clampedPage, slice } = paginate(items, 999, 8);
    expect(clampedPage).toBe(3);
    expect(slice.map((x) => x.id)).toEqual([17, 18, 19, 20, 21]);
  });

  test('clamps page=0 to 1', () => {
    const { clampedPage, slice } = paginate(items, 0, 8);
    expect(clampedPage).toBe(1);
    expect(slice.map((x) => x.id)).toEqual([1, 2, 3, 4, 5, 6, 7, 8]);
  });

  test('clamps negative page to 1', () => {
    const { clampedPage } = paginate(items, -5, 8);
    expect(clampedPage).toBe(1);
  });

  test('empty items → totalPages 1, clampedPage 1, slice []', () => {
    expect(paginate([], 1, 8)).toEqual({
      slice: [],
      totalPages: 1,
      clampedPage: 1,
    });
    // Even a wildly out-of-range page still degrades gracefully.
    expect(paginate([], 99, 8)).toEqual({
      slice: [],
      totalPages: 1,
      clampedPage: 1,
    });
  });
});
