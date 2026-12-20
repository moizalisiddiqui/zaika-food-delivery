import { useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { Phone, Bike, MapPin, Clock, XCircle, CreditCard } from 'lucide-react';
import { api } from '../services/api.js';
import { useFetch } from '../hooks/useFetch.js';
import { useSocketEvent, useOrderRoom } from '../hooks/useSocket.js';
import { useAuth } from '../context/AuthContext.jsx';
import { useToast } from '../context/ToastContext.jsx';
import StatusTimeline from '../components/StatusTimeline.jsx';
import TrackingMap from '../components/TrackingMap.jsx';
import OrderSummary from '../components/OrderSummary.jsx';
import { Spinner, ErrorBox, Badge, Button, Confirm } from '../components/ui.jsx';
import { pkr, time, dateTime, STATUS, PAY_LABEL } from '../utils/format.js';

export default function Tracking() {
  const { id } = useParams();
  const { user } = useAuth();
  const toast = useToast();
  const [confirm, setConfirm] = useState(false);
  const [riderLoc, setRiderLoc] = useState(null);
  const { data: o, loading, error, reload } = useFetch(() => api.get(`/orders/${id}`), [id]);
  useOrderRoom(id);
  useSocketEvent('order:updated', (p) => { if (p._id === id) { reload(true); toast(`Order is now: ${STATUS[p.orderStatus][0]}`, 'info'); } }, () => reload(true));
  useSocketEvent('rider:location', (p) => p.orderId === id && setRiderLoc({ lat: p.lat, lng: p.lng }));
  if (loading) return <Spinner />;
  if (error) return <ErrorBox message={error} onRetry={reload} />;
  const cancel = async () => { try { await api.post(`/orders/${id}/cancel`); reload(true); toast('Order cancelled'); } catch (e) { toast(e.message, 'error'); } };
  const ended = ['rejected', 'cancelled'].includes(o.orderStatus);
  const rider = riderLoc || o.riderId?.rider?.location;
  const showRider = ['rider_assigned', 'picked_up', 'on_the_way'].includes(o.orderStatus);

  return (
    <div className="mx-auto max-w-6xl px-4 py-8">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div><p className="text-sm text-stone-500">Order {o.orderNumber} - {dateTime(o.createdAt)}</p><h1 className="text-2xl font-extrabold">{o.restaurantId.name}</h1></div>
        <div className="flex items-center gap-2"><Badge status={o.orderStatus} /><Badge status={o.paymentStatus === 'pending' ? 'x' : o.paymentStatus}>{o.paymentMethod === 'cod' ? 'COD' : 'Online'}: {PAY_LABEL[o.paymentStatus]}</Badge></div>
      </div>
      {user.role === 'customer' && o.paymentMethod === 'online' && o.paymentStatus !== 'paid' && o.orderStatus === 'pending' && (
        <div className="card mt-4 flex flex-wrap items-center justify-between gap-3 border-amber-300 bg-amber-50 p-4"><p className="text-sm font-medium text-amber-900">Payment pending - the restaurant will confirm once payment succeeds.</p><Link to={`/orders/${id}/pay`}><Button size="sm"><CreditCard className="size-4" />Pay now</Button></Link></div>)}
      <div className="mt-6 grid gap-6 lg:grid-cols-[1fr_340px]">
        <div className="space-y-6">
          {ended ? (
            <div className="card flex items-center gap-4 p-6"><XCircle className="size-10 text-red-500" /><div><p className="text-lg font-bold">Order {o.orderStatus}</p>{o.rejectionReason && <p className="text-sm text-stone-600">Reason: {o.rejectionReason}</p>}{o.paymentStatus === 'refunded' && <p className="text-sm text-stone-600">Your simulated payment has been refunded.</p>}</div></div>
          ) : (<>
            <div className="card flex items-center gap-4 p-5">
              <span className="grid size-12 place-items-center rounded-xl bg-brand-50 text-brand-600"><Clock className="size-6" /></span>
              <div><p className="text-sm text-stone-500">{o.orderStatus === 'delivered' ? 'Delivered at' : 'Estimated arrival'}</p><p className="text-xl font-bold">{time(o.orderStatus === 'delivered' ? o.updatedAt : o.estimatedDeliveryTime)}</p></div>
            </div>
            <TrackingMap restaurant={o.restaurantId.coordinates} destination={o.deliveryCoordinates} rider={showRider ? rider : null} />
          </>)}
          {o.riderId && (
            <div className="card flex items-center gap-4 p-5">
              <span className="grid size-12 place-items-center rounded-full bg-ink text-white"><Bike className="size-5" /></span>
              <div className="flex-1"><p className="font-semibold">{o.riderId.name}</p><p className="text-sm text-stone-500">{o.riderId.rider?.vehicleType} - {o.riderId.rider?.vehicleNumber}</p></div>
              <a href={`tel:${o.riderId.phone}`} className="flex items-center gap-1.5 rounded-xl border border-stone-200 px-3 py-2 text-sm font-semibold"><Phone className="size-4" />{o.riderId.phone}</a>
            </div>)}
          <div className="card p-6">
            <h2 className="mb-3 font-bold">Items</h2>
            {o.items.map((i) => <div key={i._id} className="flex justify-between py-1 text-sm"><span>{i.quantity} x {i.name}</span><span>{pkr(i.price * i.quantity)}</span></div>)}
            <div className="mt-3 border-t border-stone-100 pt-3"><OrderSummary t={o} /></div>
            <p className="mt-4 flex items-start gap-2 text-sm text-stone-600"><MapPin className="mt-0.5 size-4 shrink-0" />{o.deliveryAddress}{o.deliveryInstructions && ` - "${o.deliveryInstructions}"`}</p>
          </div>
        </div>
        <div className="space-y-4">
          <div className="card p-6"><h2 className="mb-4 font-bold">Order progress</h2>{ended ? <p className="text-sm text-stone-500">This order is closed.</p> : <StatusTimeline order={o} />}</div>
          {user.role === 'customer' && o.orderStatus === 'pending' && <Button variant="secondary" className="w-full text-red-600" onClick={() => setConfirm(true)}>Cancel order</Button>}
        </div>
      </div>
      <Confirm open={confirm} onClose={() => setConfirm(false)} title="Cancel this order?" text="You can cancel only before the restaurant confirms it." confirmLabel="Cancel order" variant="danger" onConfirm={cancel} />
    </div>
  );
}
