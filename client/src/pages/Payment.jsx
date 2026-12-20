import { useState } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { ShieldCheck, CreditCard, Info } from 'lucide-react';
import { api } from '../services/api.js';
import { useFetch } from '../hooks/useFetch.js';
import { useToast } from '../context/ToastContext.jsx';
import { Button, Spinner, ErrorBox, Badge } from '../components/ui.jsx';
import { pkr } from '../utils/format.js';

// Simulated gateway. No card details are collected or stored.
export default function Payment() {
  const { id } = useParams();
  const nav = useNavigate();
  const toast = useToast();
  const [busy, setBusy] = useState('');
  const { data: order, loading, error, reload } = useFetch(() => api.get(`/orders/${id}`), [id]);
  if (loading) return <Spinner />;
  if (error) return <ErrorBox message={error} />;
  const pay = async (outcome) => {
    setBusy(outcome);
    try {
      const p = await api.post('/payments', { orderId: id, outcome });
      if (p.paymentStatus === 'paid') { toast(`Payment successful - ref ${p.transactionReference}`); nav(`/orders/${id}`); }
      else { toast(`Payment ${p.paymentStatus}`, 'error'); reload(true); }
    } catch (e) { toast(e.message, 'error'); } finally { setBusy(''); }
  };
  const payable = order.paymentStatus !== 'paid' && order.orderStatus === 'pending';
  return (
    <div className="mx-auto max-w-md px-4 py-12">
      <div className="card overflow-hidden">
        <div className="bg-ink p-6 text-white"><p className="flex items-center gap-2 text-sm text-white/70"><ShieldCheck className="size-4" />ZaikaPay sandbox</p><p className="mt-2 text-3xl font-extrabold">{pkr(order.total)}</p><p className="text-sm text-white/70">Order {order.orderNumber} - {order.restaurantId.name}</p></div>
        <div className="space-y-4 p-6">
          <div className="flex gap-2 rounded-xl bg-amber-50 p-3 text-sm text-amber-800"><Info className="size-4 shrink-0" />This is a simulated payment for demonstration. No money is charged and no card details are requested.</div>
          <div className="flex items-center justify-between text-sm"><span>Payment status</span><Badge status={order.paymentStatus === 'pending' ? 'x' : order.paymentStatus}>{order.paymentStatus === 'pending' ? 'Unpaid' : order.paymentStatus}</Badge></div>
          {payable ? (<>
            <Button className="w-full" loading={busy === 'success'} onClick={() => pay('success')}><CreditCard className="size-4" />Simulate successful payment</Button>
            <div className="grid grid-cols-2 gap-2">
              <Button variant="secondary" loading={busy === 'failed'} onClick={() => pay('failed')}>Simulate failure</Button>
              <Button variant="secondary" loading={busy === 'cancelled'} onClick={() => pay('cancelled')}>Cancel payment</Button>
            </div>
          </>) : <p className="text-sm text-stone-500">This order can no longer be paid online.</p>}
          <Link to={`/orders/${id}`} className="block text-center text-sm font-semibold text-brand-600">Go to order tracking</Link>
        </div>
      </div>
    </div>
  );
}
