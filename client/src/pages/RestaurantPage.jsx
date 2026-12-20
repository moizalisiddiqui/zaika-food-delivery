import { useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { Star, Clock, Bike, MapPin, Plus, Minus, ShoppingBag } from 'lucide-react';
import { api } from '../services/api.js';
import { useFetch } from '../hooks/useFetch.js';
import { useSocketEvent } from '../hooks/useSocket.js';
import { useCart } from '../context/CartContext.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { useToast } from '../context/ToastContext.jsx';
import { Img, Spinner, ErrorBox, Button, Confirm, Empty } from '../components/ui.jsx';
import { pkr } from '../utils/format.js';

function MenuItemCard({ item, disabled, onAdd }) {
  const [qty, setQty] = useState(1);
  const off = disabled || !item.isAvailable;
  return (
    <div className={`card flex gap-4 p-3 ${off ? 'opacity-60' : ''}`}>
      <Img src={item.image} alt={item.name} className="size-28 shrink-0 rounded-xl" />
      <div className="flex min-w-0 flex-1 flex-col">
        <p className="font-semibold">{item.name}</p>
        <p className="line-clamp-2 text-sm text-stone-500">{item.description}</p>
        <div className="mt-auto flex items-center justify-between gap-2 pt-2">
          <span className="font-bold">{pkr(item.price)}</span>
          {!item.isAvailable ? <span className="text-xs font-semibold text-stone-500">Unavailable</span> : (
            <div className="flex items-center gap-2">
              <div className="flex items-center rounded-lg border border-stone-200">
                <button disabled={off} className="p-1.5" onClick={() => setQty(Math.max(1, qty - 1))} aria-label="Decrease"><Minus className="size-3.5" /></button>
                <span className="w-6 text-center text-sm font-semibold">{qty}</span>
                <button disabled={off} className="p-1.5" onClick={() => setQty(Math.min(20, qty + 1))} aria-label="Increase"><Plus className="size-3.5" /></button>
              </div>
              <Button size="sm" disabled={off} onClick={() => { onAdd(item, qty); setQty(1); }}>Add</Button>
            </div>)}
        </div>
      </div>
    </div>
  );
}

export default function RestaurantPage() {
  const { id } = useParams();
  const nav = useNavigate();
  const { user } = useAuth();
  const toast = useToast();
  const cart = useCart();
  const [pending, setPending] = useState(null);
  const [cat, setCat] = useState('');
  const { data, loading, error, reload } = useFetch(async () => {
    const [restaurant, menu] = await Promise.all([api.get(`/restaurants/${id}`), api.get(`/restaurants/${id}/menu`)]);
    return { restaurant, menu };
  }, [id]);
  useSocketEvent('menu:updated', (p) => p.restaurantId === id && reload(true)); // live menu/availability changes
  if (loading) return <Spinner />;
  if (error) return <ErrorBox message={error} onRetry={reload} />;
  const { restaurant: r, menu } = data;
  const categories = [...new Set(menu.map((m) => m.category))];
  const canOrder = r.isOpen && (!user || user.role === 'customer');
  const doAdd = (item, qty) => { cart.add(r, item, qty); toast(`${qty} x ${item.name} added to cart`); };
  const add = (item, qty) => (cart.isOtherRestaurant(r) ? setPending({ item, qty }) : doAdd(item, qty));
  const shown = categories.filter((c) => !cat || c === cat);

  return (
    <div>
      <div className="relative h-56 sm:h-72"><Img src={r.coverImage} alt={r.name} className="h-full w-full" /><div className="absolute inset-0 bg-gradient-to-t from-black/70 to-transparent" /></div>
      <div className="mx-auto max-w-6xl px-4">
        <div className="card relative -mt-20 flex flex-col gap-4 p-6 sm:flex-row sm:items-center">
          <Img src={r.logo} alt="" className="size-20 rounded-2xl border-4 border-white shadow" />
          <div className="flex-1">
            <div className="flex flex-wrap items-center gap-2"><h1 className="text-2xl font-extrabold">{r.name}</h1>
              <span className={`rounded-full px-2.5 py-0.5 text-xs font-bold ${r.isOpen ? 'bg-emerald-100 text-emerald-700' : 'bg-red-100 text-red-700'}`}>{r.isOpen ? 'Open now' : 'Closed'}</span></div>
            <p className="text-sm text-stone-500">{r.cuisine} - {r.description}</p>
            <div className="mt-2 flex flex-wrap gap-x-5 gap-y-1 text-sm text-stone-600">
              <span className="flex items-center gap-1"><Star className="size-4 fill-amber-400 text-amber-400" />{r.rating.toFixed(1)}</span>
              <span className="flex items-center gap-1"><Clock className="size-4" />{r.estimatedDeliveryTime} min</span>
              <span className="flex items-center gap-1"><Bike className="size-4" />{pkr(r.deliveryFee)} delivery</span>
              <span className="flex items-center gap-1"><MapPin className="size-4" />{r.address}</span>
              <span>Hours: {r.openingHours}</span>
            </div>
          </div>
        </div>
        <div className="sticky top-16 z-10 -mx-4 mt-6 flex gap-2 overflow-x-auto bg-stone-50/95 px-4 py-3 backdrop-blur">
          {['', ...categories].map((c) => <button key={c} onClick={() => setCat(c)} className={`whitespace-nowrap rounded-full px-4 py-1.5 text-sm font-semibold ${cat === c ? 'bg-ink text-white' : 'bg-white text-stone-600 ring-1 ring-stone-200'}`}>{c || 'All'}</button>)}
        </div>
        {menu.length === 0 && <Empty title="No menu items yet" />}
        {shown.map((c) => (
          <section key={c} className="mt-6"><h2 className="mb-3 text-lg font-bold">{c}</h2>
            <div className="grid gap-4 md:grid-cols-2">{menu.filter((m) => m.category === c).map((m) => <MenuItemCard key={m._id} item={m} disabled={!canOrder} onAdd={add} />)}</div>
          </section>))}
        <div className="h-24" />
      </div>
      {cart.count > 0 && cart.restaurant?._id === r._id && (
        <button onClick={() => nav('/checkout')} className="fixed bottom-5 left-1/2 z-20 flex -translate-x-1/2 items-center gap-3 rounded-2xl bg-ink px-6 py-3.5 font-semibold text-white shadow-2xl">
          <ShoppingBag className="size-5" />View cart ({cart.count}) - {pkr(cart.totals.total)}
        </button>)}
      <Confirm open={!!pending} onClose={() => setPending(null)} title="Start a new cart?" confirmLabel="Replace cart"
        text={`Your cart has items from ${cart.restaurant?.name}. Adding this item will clear it.`} onConfirm={() => doAdd(pending.item, pending.qty)} />
    </div>
  );
}
