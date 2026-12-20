// Mirror of server/src/utils/pricing.js - display only; the server recalculates every order.
export const TAX_RATE = 0.05;
export function calcTotals(subtotal, deliveryFee) {
  const discount = subtotal >= 2500 ? Math.min(Math.round(subtotal * 0.1), 500) : 0;
  const tax = Math.round((subtotal - discount) * TAX_RATE);
  return { subtotal, deliveryFee, tax, discount, total: subtotal - discount + tax + deliveryFee };
}
export const distanceKm = (a, b) => {
  if (!a?.lat || !b?.lat) return Infinity;
  const R = 6371, dLat = ((b.lat - a.lat) * Math.PI) / 180, dLng = ((b.lng - a.lng) * Math.PI) / 180;
  const h = Math.sin(dLat / 2) ** 2 + Math.cos((a.lat * Math.PI) / 180) * Math.cos((b.lat * Math.PI) / 180) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(h));
};
