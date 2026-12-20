import { describe, it, expect } from 'vitest';
import { calcTotals } from './pricing.js';
describe('calcTotals', () => {
  it('adds 5% tax and delivery fee without discount under Rs. 2500', () => {
    expect(calcTotals(1000, 99)).toEqual({ subtotal: 1000, deliveryFee: 99, tax: 50, discount: 0, total: 1149 });
  });
  it('applies 10% discount capped at Rs. 500', () => {
    expect(calcTotals(3000, 0).discount).toBe(300);
    expect(calcTotals(9000, 0).discount).toBe(500);
  });
});
