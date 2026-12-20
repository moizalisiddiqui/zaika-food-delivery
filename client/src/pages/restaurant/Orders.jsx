import { useState } from 'react';
import { Inbox, Phone, MapPin, MessageSquare } from 'lucide-react';
import { api } from '../../services/api.js';
import { useFetch } from '../../hooks/useFetch.js';
import { useSocketEvent } from '../../hooks/useSocket.js';
import { useToast } from '../../context/ToastContext.jsx';
import { Badge, Button, Empty, Spinner, Tabs, Modal, Field } from '../../components/ui.jsx';
import { pkr, time, dateTime } from '../../utils/format.js';

const NEXT = { pending: ['confirmed', 'Confirm order'], confirmed: ['preparing', 'Start preparing'], preparing: ['ready_for_pickup', 'Mark ready for pickup'] };

export default function Orders() {
  const [view, setView] = useState('active');
  const [rejecting, setRejecting] = useState(null);
  const [reason, setReason] = useState('');
  const [busy, setBusy] = useState('');
  const toast = useToast();
  const { data, loading, reload } = useFetch(() => api.get('/restaurant/orders', { params: { view } }), [view]);
  useSocketEvent('order:new', () => reload(true), () => reload(true));
  useSocketEvent('order:updated', () => reload(true));
  const update = async (o, status, note) => {
    setBusy(o._id + status);
    try { await api.patch(`/restaurant/orders/${o._id}/status`, { status, note }); toast(`Order ${o.orderNumber} updated`); reload(true); }
    catch (e) { toast(e.message, 'error'); } finally { setBusy(''); }
  };
  return (
    <div>
      <div className="w-fit"><Tabs tabs={[['active', 'Active'], ['history', 'History'], ['all', 'All']]} value={view} onChange={setView} /></div>
      {loading ? <Spinner /> : !data.length ? <Empty icon={Inbox} title="No orders here" text="New orders appear instantly - no refresh needed." /> : (
        <div className="mt-5 grid gap-4 lg:grid-cols-2">
          {data.map((o) => (
            <div key={o._id} className="card fade-in p-5">
              <div className="flex items-start justify-between gap-2">
                <div><p className="font-bold">{o.orderNumber}</p><p className="text-xs text-stone-500">{view === 'active' ? time(o.createdAt) : dateTime(o.createdAt)}</p></div>
                <div className="flex flex-col items-end gap-1"><Badge status={o.orderStatus} /><Badge status={o.paymentStatus === 'pending' ? 'x' : o.paymentStatus}>{o.paymentMethod.toUpperCase()} - {o.paymentStatus === 'pending' ? 'unpaid' : o.paymentStatus}</Badge></div>
              </div>
              <div className="mt-3 space-y-1 text-sm">
                {o.items.map((i) => <div key={i._id} className="flex justify-between"><span><b>{i.quantity}x</b> {i.name}</span><span>{pkr(i.price * i.quantity)}</span></div>)}
                <div className="flex justify-between border-t border-stone-100 pt-1 font-bold"><span>Total</span><span>{pkr(o.total)}</span></div>
              </div>
              <div className="mt-3 space-y-1 text-sm text-stone-600">
                <p className="flex items-center gap-2"><Phone className="size-4" />{o.customerName} - {o.customerPhone}</p>
                <p className="flex items-center gap-2"><MapPin className="size-4" />{o.deliveryAddress}</p>
                {o.deliveryInstructions && <p className="flex items-center gap-2"><MessageSquare className="size-4" />{o.deliveryInstructions}</p>}
                {o.riderId && <p>Rider: <b>{o.riderId.name}</b> ({o.riderId.phone})</p>}
                {o.orderStatus === 'ready_for_pickup' && <p className="font-medium text-amber-700">Waiting for an available rider...</p>}
                {o.rejectionReason && <p className="text-red-600">Rejected: {o.rejectionReason}</p>}
              </div>
              {(NEXT[o.orderStatus] || o.orderStatus === 'pending') && (
                <div className="mt-4 flex gap-2">
                  {NEXT[o.orderStatus] && <Button size="sm" className="flex-1" loading={busy === o._id + NEXT[o.orderStatus][0]} onClick={() => update(o, NEXT[o.orderStatus][0])}>{NEXT[o.orderStatus][1]}</Button>}
                  {['pending', 'confirmed'].includes(o.orderStatus) && <Button size="sm" variant="secondary" className="text-red-600" onClick={() => { setRejecting(o); setReason(''); }}>Reject</Button>}
                </div>)}
            </div>))}
        </div>)}
      <Modal open={!!rejecting} onClose={() => setRejecting(null)} title={`Reject ${rejecting?.orderNumber}`}>
        <Field label="Reason (shown to customer)"><textarea className="input" rows={3} value={reason} onChange={(e) => setReason(e.target.value)} placeholder="e.g. Item out of stock" /></Field>
        <div className="mt-4 flex justify-end gap-2"><Button variant="secondary" onClick={() => setRejecting(null)}>Cancel</Button>
          <Button variant="danger" disabled={reason.trim().length < 3} onClick={() => { update(rejecting, 'rejected', reason.trim()); setRejecting(null); }}>Reject order</Button></div>
      </Modal>
    </div>
  );
}
