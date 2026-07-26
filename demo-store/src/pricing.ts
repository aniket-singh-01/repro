export interface CartLine {
  sku: string;
  name: string;
  unitPriceCents: number;
  quantity: number;
}

export interface DiscountCode {
  code: string;
  percentOff: number;
  /** Cart subtotal required to qualify, in cents. */
  minSpendCents: number;
}

export interface Totals {
  subtotalCents: number;
  discountCents: number;
  taxCents: number;
  totalCents: number;
}

const TAX_RATE = 0.08;

export function subtotal(lines: CartLine[]): number {
  return lines.reduce((sum, line) => sum + line.unitPriceCents * line.quantity, 0);
}

export function qualifiesFor(lines: CartLine[], code: DiscountCode): boolean {
  return subtotal(lines) > code.minSpendCents;
}

export function priceCart(lines: CartLine[], code: DiscountCode | null): Totals {
  const subtotalCents = subtotal(lines);
  const discountCents =
    code && qualifiesFor(lines, code)
      ? Math.round((subtotalCents * code.percentOff) / 100)
      : 0;
  const taxable = subtotalCents - discountCents;
  const taxCents = Math.round(taxable * TAX_RATE);

  return {
    subtotalCents,
    discountCents,
    taxCents,
    totalCents: taxable + taxCents,
  };
}
