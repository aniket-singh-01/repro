import { describe, expect, it } from 'vitest';
import { priceCart, subtotal, type CartLine } from '../src/pricing.js';
import { findCode } from '../src/catalog.js';

const mug: CartLine = { sku: 'MUG-01', name: 'Enamel mug', unitPriceCents: 1800, quantity: 1 };
const tee: CartLine = { sku: 'TEE-01', name: 'Heavyweight tee', unitPriceCents: 3200, quantity: 1 };
const bag: CartLine = { sku: 'BAG-01', name: 'Canvas tote', unitPriceCents: 4500, quantity: 1 };

describe('subtotal', () => {
  it('sums line quantities', () => {
    expect(subtotal([{ ...mug, quantity: 3 }])).toBe(5400);
  });

  it('is zero for an empty cart', () => {
    expect(subtotal([])).toBe(0);
  });
});

describe('priceCart', () => {
  it('applies tax when there is no code', () => {
    const totals = priceCart([mug], null);
    expect(totals.discountCents).toBe(0);
    expect(totals.taxCents).toBe(144);
    expect(totals.totalCents).toBe(1944);
  });

  it('withholds the discount below the minimum spend', () => {
    const totals = priceCart([bag, tee], findCode('WELCOME20')!);
    expect(totals.subtotalCents).toBe(7700);
    expect(totals.discountCents).toBe(0);
  });

  it('discounts a cart comfortably above the minimum', () => {
    const totals = priceCart([bag, tee, mug], findCode('WELCOME20')!);
    expect(totals.subtotalCents).toBe(9500);
    expect(totals.discountCents).toBe(1900);
    expect(totals.totalCents).toBe(8208);
  });

  it('taxes the discounted amount, not the subtotal', () => {
    const totals = priceCart([bag, tee, mug], findCode('WELCOME20')!);
    expect(totals.taxCents).toBe(Math.round((9500 - 1900) * 0.08));
  });
});
