import { describe, test, expect } from 'vitest';
import { parseParams, canonicalKey } from './parseParams';

// Tests the §4.2 contract. Dev owns the implementation; these tests are
// written against the agreed contract — Dev's choice of `undefined` (vs
// `null`) for unset/invalid numeric params is honored since both are
// reasonable readings of the plan.

const sp = (s) => new URLSearchParams(s);

describe('parseParams', () => {
  test('empty params → safe defaults', () => {
    const r = parseParams(sp(''));
    expect(r.category).toBeUndefined();
    expect(r.brands).toEqual([]);
    expect(r.minPrice == null).toBe(true); // null or undefined both acceptable
    expect(r.maxPrice == null).toBe(true);
    expect(r.q).toBe('');
    expect(r.page).toBe(1);
  });

  test('page=5 → 5', () => {
    expect(parseParams(sp('page=5')).page).toBe(5);
  });

  test('page=0 → clamps to 1', () => {
    expect(parseParams(sp('page=0')).page).toBe(1);
  });

  test('page=-3 → clamps to 1', () => {
    expect(parseParams(sp('page=-3')).page).toBe(1);
  });

  test('page=abc → defaults to 1', () => {
    expect(parseParams(sp('page=abc')).page).toBe(1);
  });

  test('page=NaN → defaults to 1', () => {
    expect(parseParams(sp('page=NaN')).page).toBe(1);
  });

  test('minPrice > maxPrice → swapped', () => {
    const r = parseParams(sp('minPrice=100&maxPrice=50'));
    expect(r.minPrice).toBe(50);
    expect(r.maxPrice).toBe(100);
  });

  test('minPrice=-10 → invalid, dropped (null/undefined)', () => {
    const r = parseParams(sp('minPrice=-10'));
    expect(r.minPrice == null).toBe(true);
  });

  test('minPrice=abc → invalid, dropped', () => {
    const r = parseParams(sp('minPrice=abc'));
    expect(r.minPrice == null).toBe(true);
  });

  test('brand=Apple,Samsung,Apple → deduped, trimmed', () => {
    const r = parseParams(sp('brand=Apple,Samsung,Apple'));
    expect(r.brands).toEqual(['Apple', 'Samsung']);
  });

  test('brand=Apple&brand=Samsung (repeated param form) → both kept', () => {
    const r = parseParams(sp('brand=Apple&brand=Samsung'));
    expect(r.brands).toEqual(['Apple', 'Samsung']);
  });

  test('brand=  Apple  ,  Samsung  → tokens trimmed', () => {
    const r = parseParams(sp('brand=%20%20Apple%20%20,%20%20Samsung%20%20'));
    expect(r.brands).toEqual(['Apple', 'Samsung']);
  });

  test('brand=,,, → empty list (no crash)', () => {
    const r = parseParams(sp('brand=,,,'));
    expect(r.brands).toEqual([]);
  });

  test('q=  hello   → trimmed to "hello"', () => {
    const r = parseParams(sp('q=%20%20hello%20%20%20'));
    expect(r.q).toBe('hello');
  });

  test('q longer than 100 chars → truncated to 100', () => {
    const long = 'x'.repeat(250);
    const r = parseParams(sp(`q=${long}`));
    expect(r.q.length).toBe(100);
  });
});

describe('canonicalKey', () => {
  test('different param order → same canonical key', () => {
    const a = parseParams(
      sp('category=phones&minPrice=100&maxPrice=900&brand=Apple&q=pro&page=2'),
    );
    const b = parseParams(
      sp('page=2&q=pro&brand=Apple&maxPrice=900&minPrice=100&category=phones'),
    );
    expect(canonicalKey(a)).toBe(canonicalKey(b));
  });

  test('different logical state → different canonical keys', () => {
    const a = parseParams(sp('page=2'));
    const b = parseParams(sp('page=3'));
    expect(canonicalKey(a)).not.toBe(canonicalKey(b));
  });
});
