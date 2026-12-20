import { useState } from 'react';
import { Plus, Pencil, Trash2, UtensilsCrossed } from 'lucide-react';
import { api } from '../../services/api.js';
import { useFetch } from '../../hooks/useFetch.js';
import { useToast } from '../../context/ToastContext.jsx';
import { Button, Modal, Field, Img, Spinner, Empty, Confirm } from '../../components/ui.jsx';
import { pkr } from '../../utils/format.js';

const blank = { name: '', description: '', image: '', category: '', price: '', isAvailable: true, preparationTime: 15 };

export default function Menu() {
  const toast = useToast();
  const { data, loading, reload } = useFetch(() => api.get('/restaurant/menu'), []);
  const [edit, setEdit] = useState(null);
  const [del, setDel] = useState(null);
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);
  const save = async (e) => {
    e.preventDefault(); setErr('');
    const body = { ...edit, price: Number(edit.price), preparationTime: Number(edit.preparationTime) };
    if (!body.name.trim() || !body.category.trim() || !(body.price > 0)) return setErr('Name, category and a positive price are required');
    const { _id, restaurantId, createdAt, updatedAt, __v, ...clean } = body;
    setBusy(true);
    try { await (_id ? api.put(`/restaurant/menu/${_id}`, clean) : api.post('/restaurant/menu', clean)); toast(_id ? 'Item updated' : 'Item added'); setEdit(null); reload(true); }
    catch (e2) { setErr(e2.message); } finally { setBusy(false); }
  };
  const toggle = async (m) => { try { await api.put(`/restaurant/menu/${m._id}`, { isAvailable: !m.isAvailable }); reload(true); } catch (e) { toast(e.message, 'error'); } };
  const remove = async (m) => { try { await api.delete(`/restaurant/menu/${m._id}`); toast('Item deleted'); reload(true); } catch (e) { toast(e.message, 'error'); } };
  if (loading) return <Spinner />;
  const cats = [...new Set(data.map((m) => m.category))];
  return (
    <div>
      <div className="flex items-center justify-between"><p className="text-sm text-stone-500">{data.length} items - changes appear to customers instantly</p><Button onClick={() => setEdit(blank)}><Plus className="size-4" />Add item</Button></div>
      {!data.length && <Empty icon={UtensilsCrossed} title="Your menu is empty" text="Add your first dish." />}
      <div className="card mt-4 divide-y divide-stone-100">
        {data.map((m) => (
          <div key={m._id} className="flex items-center gap-4 p-3">
            <Img src={m.image} alt="" className="size-14 rounded-xl" />
            <div className="min-w-0 flex-1"><p className="font-semibold">{m.name}</p><p className="text-sm text-stone-500">{m.category} - {pkr(m.price)}</p></div>
            <label className="flex cursor-pointer items-center gap-2 text-sm">
              <input type="checkbox" className="peer sr-only" checked={m.isAvailable} onChange={() => toggle(m)} />
              <span className="relative h-6 w-11 rounded-full bg-stone-300 transition peer-checked:bg-emerald-500 after:absolute after:left-0.5 after:top-0.5 after:size-5 after:rounded-full after:bg-white after:transition peer-checked:after:translate-x-5" />
              <span className="hidden w-20 sm:inline">{m.isAvailable ? 'Available' : 'Sold out'}</span>
            </label>
            <button onClick={() => setEdit(m)} className="p-2 text-stone-500 hover:text-ink" aria-label="Edit"><Pencil className="size-4" /></button>
            <button onClick={() => setDel(m)} className="p-2 text-stone-500 hover:text-red-600" aria-label="Delete"><Trash2 className="size-4" /></button>
          </div>))}
      </div>
      <Modal open={!!edit} onClose={() => setEdit(null)} title={edit?._id ? 'Edit item' : 'Add menu item'}>
        {edit && <form onSubmit={save} className="space-y-3">
          {err && <p className="rounded-xl bg-red-50 p-3 text-sm text-red-700">{err}</p>}
          <Field label="Name"><input className="input" value={edit.name} onChange={(e) => setEdit({ ...edit, name: e.target.value })} /></Field>
          <Field label="Description"><textarea className="input" rows={2} value={edit.description} onChange={(e) => setEdit({ ...edit, description: e.target.value })} /></Field>
          <div className="grid grid-cols-3 gap-3">
            <Field label="Category"><input className="input" list="cats" value={edit.category} onChange={(e) => setEdit({ ...edit, category: e.target.value })} /><datalist id="cats">{cats.map((c) => <option key={c} value={c} />)}</datalist></Field>
            <Field label="Price (Rs.)"><input className="input" type="number" min="1" value={edit.price} onChange={(e) => setEdit({ ...edit, price: e.target.value })} /></Field>
            <Field label="Prep (min)"><input className="input" type="number" min="1" value={edit.preparationTime} onChange={(e) => setEdit({ ...edit, preparationTime: e.target.value })} /></Field>
          </div>
          <Field label="Image URL"><input className="input" value={edit.image} onChange={(e) => setEdit({ ...edit, image: e.target.value })} placeholder="https://images.unsplash.com/..." /></Field>
          {edit.image && <Img src={edit.image} alt="" className="h-32 w-full rounded-xl" />}
          <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={edit.isAvailable} onChange={(e) => setEdit({ ...edit, isAvailable: e.target.checked })} />Available for ordering</label>
          <div className="flex justify-end gap-2 pt-2"><Button type="button" variant="secondary" onClick={() => setEdit(null)}>Cancel</Button><Button loading={busy}>Save item</Button></div>
        </form>}
      </Modal>
      <Confirm open={!!del} onClose={() => setDel(null)} title="Delete item?" text={`"${del?.name}" will be removed from your menu. Past orders keep their record.`} confirmLabel="Delete" variant="danger" onConfirm={() => remove(del)} />
    </div>
  );
}
