import { useEffect, useState } from 'react';
import { api } from '../../services/api.js';
import { useFetch } from '../../hooks/useFetch.js';
import { useToast } from '../../context/ToastContext.jsx';
import { Button, Field, Spinner, Img } from '../../components/ui.jsx';

const FIELDS = [['name', 'Restaurant name'], ['cuisine', 'Cuisine'], ['phone', 'Contact phone'], ['openingHours', 'Opening hours'], ['address', 'Address', 2], ['description', 'Description', 2], ['logo', 'Logo URL'], ['coverImage', 'Cover image URL']];

export default function Settings() {
  const toast = useToast();
  const { data, loading } = useFetch(() => api.get('/restaurant/profile'), []);
  const [f, setF] = useState(null);
  const [busy, setBusy] = useState(false);
  useEffect(() => { if (data) setF(data); }, [data]);
  if (loading || !f) return <Spinner />;
  const save = async (e) => {
    e.preventDefault(); setBusy(true);
    const body = Object.fromEntries([...FIELDS.map(([k]) => [k, f[k] || '']), ['deliveryFee', Number(f.deliveryFee)], ['estimatedDeliveryTime', Number(f.estimatedDeliveryTime)], ['isOpen', f.isOpen]]);
    try { setF(await api.put('/restaurant/profile', body)); toast('Store settings saved'); } catch (e2) { toast(e2.message, 'error'); } finally { setBusy(false); }
  };
  return (
    <form onSubmit={save} className="card grid gap-4 p-6 md:grid-cols-2">
      <div className="flex items-center justify-between rounded-xl bg-stone-50 p-4 md:col-span-2">
        <div><p className="font-semibold">Accepting orders</p><p className="text-sm text-stone-500">Customers cannot order while the store is closed.</p></div>
        <button type="button" onClick={() => setF({ ...f, isOpen: !f.isOpen })} className={`rounded-full px-4 py-2 text-sm font-bold ${f.isOpen ? 'bg-emerald-500 text-white' : 'bg-stone-300'}`}>{f.isOpen ? 'Open' : 'Closed'}</button>
      </div>
      {FIELDS.map(([k, label, span]) => <div key={k} className={span ? 'md:col-span-2' : ''}><Field label={label}><input className="input" value={f[k] || ''} onChange={(e) => setF({ ...f, [k]: e.target.value })} /></Field></div>)}
      <Field label="Delivery fee (Rs.)"><input className="input" type="number" min="0" value={f.deliveryFee} onChange={(e) => setF({ ...f, deliveryFee: e.target.value })} /></Field>
      <Field label="Estimated delivery (min)"><input className="input" type="number" min="5" value={f.estimatedDeliveryTime} onChange={(e) => setF({ ...f, estimatedDeliveryTime: e.target.value })} /></Field>
      <div className="flex gap-4 md:col-span-2"><Img src={f.logo} alt="" className="size-20 rounded-xl" /><Img src={f.coverImage} alt="" className="h-20 flex-1 rounded-xl" /></div>
      <div className="md:col-span-2"><Button loading={busy}>Save settings</Button></div>
    </form>
  );
}
