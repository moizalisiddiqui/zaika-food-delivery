import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Package, RotateCcw, Plus, Trash2 } from 'lucide-react';
import { api } from '../services/api.js';
import { useAuth } from '../context/AuthContext.jsx';
import { useCart } from '../context/CartContext.jsx';
import { useToast } from '../context/ToastContext.jsx';
import { useFetch } from '../hooks/useFetch.js';
import { Button, Field, Badge, Empty, Spinner, Tabs } from '../components/ui.jsx';
import { pkr, dateTime } from '../utils/format.js';

function ProfileForm() {
  const { user, setUser } = useAuth();
  const toast = useToast();
  const [f, setF] = useState({ name: user.name, phone: user.phone, profileImage: user.profileImage || '', addresses: user.addresses?.map(({ label, address }) => ({ label, address })) || [], vehicleType: user.rider?.vehicleType || '', vehicleNumber: user.rider?.vehicleNumber || '' });
  const [pw, setPw] = useState({ currentPassword: '', newPassword: '' });
  const [busy, setBusy] = useState('');
  const save = async () => {
    setBusy('p');
    const body = { name: f.name, phone: f.phone, profileImage: f.profileImage };
    if (user.role === 'customer') body.addresses = f.addresses.filter((a) => a.address.trim());
    if (user.role === 'rider') Object.assign(body, { vehicleType: f.vehicleType, vehicleNumber: f.vehicleNumber });
    try { setUser(await api.put('/profile', body)); toast('Profile saved'); } catch (e) { toast(e.message, 'error'); } finally { setBusy(''); }
  };
  const changePw = async (e) => {
    e.preventDefault(); setBusy('pw');
    try { await api.put('/profile/password', pw); setPw({ currentPassword: '', newPassword: '' }); toast('Password changed'); } catch (e2) { toast(e2.message, 'error'); } finally { setBusy(''); }
  };
  const setAddr = (i, k, v) => setF({ ...f, addresses: f.addresses.map((a, j) => (j === i ? { ...a, [k]: v } : a)) });
  return (
    <div className="grid gap-6 lg:grid-cols-2">
      <div className="card space-y-4 p-6">
        <h2 className="font-bold">Personal information</h2>
        <Field label="Email"><input className="input bg-stone-100" value={user.email} disabled /></Field>
        <Field label="Full name"><input className="input" value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} /></Field>
        <Field label="Phone"><input className="input" value={f.phone} onChange={(e) => setF({ ...f, phone: e.target.value })} /></Field>
        <Field label="Profile picture URL"><input className="input" value={f.profileImage} onChange={(e) => setF({ ...f, profileImage: e.target.value })} placeholder="https://..." /></Field>
        {user.role === 'rider' && <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Vehicle type"><select className="input" value={f.vehicleType} onChange={(e) => setF({ ...f, vehicleType: e.target.value })}>{['Motorbike', 'Bicycle', 'Car', 'Scooter'].map((v) => <option key={v}>{v}</option>)}</select></Field>
          <Field label="Registration no."><input className="input" value={f.vehicleNumber} onChange={(e) => setF({ ...f, vehicleNumber: e.target.value })} /></Field></div>}
        {user.role === 'customer' && <div><p className="label">Saved addresses</p>
          {f.addresses.map((a, i) => <div key={i} className="mb-2 flex gap-2"><input className="input !w-28" value={a.label} onChange={(e) => setAddr(i, 'label', e.target.value)} /><input className="input" value={a.address} onChange={(e) => setAddr(i, 'address', e.target.value)} /><button onClick={() => setF({ ...f, addresses: f.addresses.filter((_, j) => j !== i) })} aria-label="Remove address"><Trash2 className="size-4 text-stone-400" /></button></div>)}
          {f.addresses.length < 5 && <button className="flex items-center gap-1 text-sm font-semibold text-brand-600" onClick={() => setF({ ...f, addresses: [...f.addresses, { label: 'Other', address: '' }] })}><Plus className="size-4" />Add address</button>}</div>}
        <Button loading={busy === 'p'} onClick={save}>Save changes</Button>
      </div>
      <form onSubmit={changePw} className="card h-fit space-y-4 p-6">
        <h2 className="font-bold">Change password</h2>
        <Field label="Current password"><input className="input" type="password" value={pw.currentPassword} onChange={(e) => setPw({ ...pw, currentPassword: e.target.value })} required /></Field>
        <Field label="New password"><input className="input" type="password" value={pw.newPassword} onChange={(e) => setPw({ ...pw, newPassword: e.target.value })} required minLength={8} /></Field>
        <Button variant="dark" loading={busy === 'pw'}>Update password</Button>
      </form>
    </div>
  );
}

function OrderHistory() {
  const { data, loading } = useFetch(() => api.get('/orders'), []);
  const cart = useCart();
  const toast = useToast();
  const nav = useNavigate();
  const reorder = async (o) => {
    try {
      const [r, menu] = await Promise.all([api.get(`/restaurants/${o.restaurantId._id}`), api.get(`/restaurants/${o.restaurantId._id}/menu`)]);
      cart.clear();
      let added = 0;
      o.items.forEach((i) => { const m = menu.find((x) => x._id === i.menuItemId && x.isAvailable); if (m) { cart.add(r, m, i.quantity); added++; } });
      if (!added) return toast('These items are no longer available', 'error');
      toast(added < o.items.length ? 'Some items are unavailable and were skipped' : 'Items added to cart', added < o.items.length ? 'info' : 'success');
      nav('/checkout');
    } catch (e) { toast(e.message, 'error'); }
  };
  if (loading) return <Spinner />;
  if (!data?.length) return <Empty icon={Package} title="No orders yet" action={<Link to="/" className="font-semibold text-brand-600">Order something tasty</Link>} />;
  return (
    <div className="card divide-y divide-stone-100">
      {data.map((o) => (
        <div key={o._id} className="flex flex-wrap items-center gap-3 p-4">
          <div className="min-w-0 flex-1"><p className="font-semibold">{o.restaurantId?.name}</p><p className="text-sm text-stone-500">{o.orderNumber} - {dateTime(o.createdAt)}</p></div>
          <span className="font-semibold">{pkr(o.total)}</span><Badge status={o.orderStatus} />
          <Link to={`/orders/${o._id}`} className="text-sm font-semibold text-brand-600">Details</Link>
          {['delivered', 'cancelled', 'rejected'].includes(o.orderStatus) && <button onClick={() => reorder(o)} className="flex items-center gap-1 text-sm font-semibold text-stone-600"><RotateCcw className="size-4" />Reorder</button>}
        </div>))}
    </div>
  );
}

export default function Profile() {
  const { user } = useAuth();
  const [tab, setTab] = useState(user.role === 'customer' ? 'orders' : 'profile');
  return (
    <div className="mx-auto max-w-5xl px-4 py-8">
      <h1 className="text-2xl font-extrabold">My account</h1>
      <p className="text-stone-500 capitalize">{user.role} account</p>
      {user.role === 'customer' && <div className="mt-5 w-fit"><Tabs tabs={[['orders', 'Order history'], ['profile', 'Profile']]} value={tab} onChange={setTab} /></div>}
      <div className="mt-6">{tab === 'orders' ? <OrderHistory /> : <ProfileForm />}</div>
    </div>
  );
}
