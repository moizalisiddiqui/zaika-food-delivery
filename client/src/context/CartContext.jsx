import { createContext, useContext, useEffect, useMemo, useState } from 'react';
import { calcTotals } from '../utils/pricing.js';
const Ctx = createContext(null);
const load = () => { try { return JSON.parse(localStorage.getItem('cart')) || { restaurant: null, items: [] }; } catch { return { restaurant: null, items: [] }; } };

/** Cart is limited to one restaurant at a time; persisted in localStorage. */
export function CartProvider({ children }) {
  const [cart, setCart] = useState(load);
  useEffect(() => localStorage.setItem('cart', JSON.stringify(cart)), [cart]);
  const api = useMemo(() => ({
    isOtherRestaurant: (r) => cart.restaurant && cart.restaurant._id !== r._id && cart.items.length > 0,
    add(restaurant, item, qty = 1) {
      setCart((c) => {
        const same = c.restaurant?._id === restaurant._id;
        const items = same ? [...c.items] : [];
        const i = items.findIndex((x) => x._id === item._id);
        if (i >= 0) items[i] = { ...items[i], quantity: Math.min(20, items[i].quantity + qty) };
        else items.push({ _id: item._id, name: item.name, price: item.price, image: item.image, quantity: qty });
        return { restaurant: { _id: restaurant._id, name: restaurant.name, deliveryFee: restaurant.deliveryFee }, items };
      });
    },
    setQty: (id, q) => setCart((c) => ({ ...c, items: q <= 0 ? c.items.filter((x) => x._id !== id) : c.items.map((x) => (x._id === id ? { ...x, quantity: Math.min(20, q) } : x)) })),
    clear: () => setCart({ restaurant: null, items: [] }),
  }), [cart]);
  const subtotal = cart.items.reduce((s, i) => s + i.price * i.quantity, 0);
  const totals = calcTotals(subtotal, cart.items.length ? cart.restaurant?.deliveryFee || 0 : 0);
  const count = cart.items.reduce((s, i) => s + i.quantity, 0);
  return <Ctx.Provider value={{ ...cart, ...api, totals, count }}>{children}</Ctx.Provider>;
}
export const useCart = () => useContext(Ctx);
