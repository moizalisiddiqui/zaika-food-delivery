import { useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Minus, Plus, Trash2, ShoppingBag, Banknote, CreditCard } from 'lucide-react';
import { useCart } from '../context/CartContext.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { useToast } from '../context/ToastContext.jsx';
import { api } from '../services/api.js';
import { Button, Empty, Field, Img } from '../components/ui.jsx';
import OrderSummary from '../components/OrderSummary.jsx';
import { pkr } from '../utils/format.js';

export default function Checkout() {
  const cart = useCart();
  const { user } = useAuth();
  const toast = useToast();
  const nav = useNavigate();
  const idem = useRef(crypto.randomUUID()); // prevents duplicate orders on double-submit
  const [f, setF] = useState({ customerName: user.name, customerPhone: user.phone, deliveryAddress: user.addresses?.[0]?.address || '', deliveryInstructions: '', paymentMethod: 'cod' });
  const [errors, setErrors] = useState({});
  const [busy, setBusy] = useState(false);
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });

  if (!cart.items.length) return <Empty icon={ShoppingBag} title="Your cart is empty" text="Add some delicious food to get started." action={<Link to="/" className="font-semibold text-brand-600">Browse restaurants</Link>} />;

  const validate = () => {
    const e = {};
    if (f.customerName.trim().length < 2) e.customerName = 'Enter your name';
    if (!/^\+?[0-9\s-]{10,15}$/.test(f.customerPhone.trim())) e.customerPhone = 'Enter a valid phone number';
    if (f.deliveryAddress.trim().length < 5) e.deliveryAddress = 'Enter a complete address';
    setErrors(e);
    return !Object.keys(e).length;
  };
  const place = async () => {
    if (!validate()) return;
    setBusy(true);
    try {
      const order = await api.post('/orders', { ...f, restaurantId: cart.restaurant._id, items: cart.items.map((i) => ({ menuItemId: i._id, quantity: i.quantity })), idempotencyKey: idem.current });
      cart.clear();
      toast(`Order ${order.orderNumber} placed!`);
      nav(order.paymentMethod === 'online' ? `/orders/${order._id}/pay` : `/orders/${order._id}`);
    } catch (e) { toast(e.message, 'error'); } finally { setBusy(false); }
  };

  return (
    <div className="mx-auto grid max-w-6xl gap-6 px-4 py-8 lg:grid-cols-[1fr_380px]">
      <div className="space-y-6">
        <div className="card p-6">
          <div className="mb-4 flex items-center justify-between"><h2 className="text-lg font-bold">Your cart - {cart.restaurant.name}</h2><button onClick={cart.clear} className="text-sm font-semibold text-red-600">Clear cart</button></div>
          <div className="divide-y divide-stone-100">
            {cart.items.map((i) => (
              <div key={i._id} className="flex items-center gap-3 py-3">
                <Img src={i.image} alt="" className="size-14 rounded-xl" />
                <div className="flex-1"><p className="font-semibold">{i.name}</p><p className="text-sm text-stone-500">{pkr(i.price)}</p></div>
                <div className="flex items-center rounded-lg border border-stone-200">
                  <button className="p-1.5" onClick={() => cart.setQty(i._id, i.quantity - 1)} aria-label="Decrease"><Minus className="size-3.5" /></button>
                  <span className="w-7 text-center text-sm font-semibold">{i.quantity}</span>
                  <button className="p-1.5" onClick={() => cart.setQty(i._id, i.quantity + 1)} aria-label="Increase"><Plus className="size-3.5" /></button>
                </div>
                <span className="w-24 text-right font-semibold">{pkr(i.price * i.quantity)}</span>
                <button onClick={() => cart.setQty(i._id, 0)} aria-label="Remove"><Trash2 className="size-4 text-stone-400 hover:text-red-600" /></button>
              </div>))}
          </div>
        </div>
        <div className="card space-y-4 p-6">
          <h2 className="text-lg font-bold">Delivery details</h2>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Name" error={errors.customerName}><input className="input" value={f.customerName} onChange={set('customerName')} /></Field>
            <Field label="Phone" error={errors.customerPhone}><input className="input" value={f.customerPhone} onChange={set('customerPhone')} /></Field>
          </div>
          <Field label="Delivery address" error={errors.deliveryAddress}>
            <input className="input" list="addr" value={f.deliveryAddress} onChange={set('deliveryAddress')} />
            <datalist id="addr">{user.addresses?.map((a) => <option key={a._id} value={a.address}>{a.label}</option>)}</datalist>
          </Field>
          <Field label="Delivery instructions (optional)"><textarea className="input" rows={2} value={f.deliveryInstructions} onChange={set('deliveryInstructions')} placeholder="e.g. Ring the bell, gate 2" /></Field>
          <div><p className="label">Payment method</p>
            <div className="grid gap-3 sm:grid-cols-2">
              {[['cod', Banknote, 'Cash on Delivery', 'Pay the rider when food arrives'], ['online', CreditCard, 'Online payment', 'Simulated gateway - no real charge']].map(([v, Icon, t, d]) => (
                <button key={v} type="button" onClick={() => setF({ ...f, paymentMethod: v })} className={`flex items-start gap-3 rounded-xl border-2 p-4 text-left transition ${f.paymentMethod === v ? 'border-brand-500 bg-brand-50' : 'border-stone-200'}`}>
                  <Icon className="size-5 text-brand-600" /><span><span className="block text-sm font-semibold">{t}</span><span className="text-xs text-stone-500">{d}</span></span>
                </button>))}
            </div>
          </div>
        </div>
      </div>
      <div className="card h-fit p-6 lg:sticky lg:top-24">
        <h2 className="mb-4 text-lg font-bold">Order summary</h2>
        <OrderSummary t={cart.totals} />
        <Button className="mt-5 w-full" loading={busy} onClick={place}>Place order - {pkr(cart.totals.total)}</Button>
        <p className="mt-2 text-center text-xs text-stone-500">Final prices are verified by the server.</p>
      </div>
    </div>
  );
}
