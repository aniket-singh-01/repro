import type { CartLine, DiscountCode } from './pricing.js';

export const CATALOG: CartLine[] = [
  { sku: 'MUG-01', name: 'Enamel mug', unitPriceCents: 1800, quantity: 1 },
  { sku: 'TEE-01', name: 'Heavyweight tee', unitPriceCents: 3200, quantity: 1 },
  { sku: 'CAP-01', name: 'Corduroy cap', unitPriceCents: 2500, quantity: 1 },
  { sku: 'BAG-01', name: 'Canvas tote', unitPriceCents: 4500, quantity: 1 },
];

export const DISCOUNT_CODES: DiscountCode[] = [
  { code: 'SAVE10', percentOff: 10, minSpendCents: 5000 },
  { code: 'WELCOME20', percentOff: 20, minSpendCents: 8000 },
];

export function findCode(code: string): DiscountCode | undefined {
  return DISCOUNT_CODES.find((entry) => entry.code === code.trim().toUpperCase());
}
