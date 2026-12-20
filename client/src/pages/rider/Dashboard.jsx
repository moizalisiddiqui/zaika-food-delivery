import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { Bike, PackageCheck, Wallet, CalendarCheck, Store, MapPin, Phone, Navigation, Inbox, Power } from 'lucide-react';
import { api } from '../../services/api.js';
import { useFetch } from '../../hooks/useFetch.js';
import { useSocketEvent } from '../../hooks/useSocket.js';
import { useAuth } from '../../context/AuthContext.jsx';
import { useToast } from '../../context/ToastContext.jsx';
import { Button, Stat, Spinner, Badge, Empty } from '../../components/ui.jsx';
import TrackingMap, { mapsLink } from '../../components/TrackingMap.jsx';
import { pkr, dateTime } from '../../utils/format.js';

const STEP = { rider_assigned: ['picked_up', 'Mark picked up'], picked_up: ['on_the_way', 'Start delivery'], on_the_way: ['delivered', 'Mark delivered'] };

/** Sends rider location every 3s: device GPS when enabled, otherwise simulated movement toward the current target. */
function useLocationReporter(order, useGps) {
  const pos = useRef(null);
  const [loc, setLoc] = useState(null);
  useEffect(() => {
    if (!order) return;
    const target = order.orderStatus === 'rider_assigned' ? order.restaurantId.coordinates : order.deliveryCoordinates;
    pos.current ||= order.riderId?.rider?.location || { lat: target.lat - 0.01, lng: target.lng - 0.01 };
    const send = (p) => { setLoc(p); api.post('/rider/location', p).catch(() => {}); };
    if (useGps && navigator.geolocation) {
      const w = navigator.geolocation.watchPosition((g) => send({ lat: g.coords.latitude, lng: g.coords.longitude }), () => {}, { enableHighAccuracy: true });
      return () => navigator.geolocation.clearWatch(w);
    }
    const t = setInterval(() => {
      const p = pos.current, k = 0.15; // move 15% of the remaining distance each tick
      pos.current = { lat: p.lat + (target.lat - p.lat) * k, lng: p.lng + (target.lng - p.lng) * k };
      send(pos.current);
    }, 3000);
    return () => clearInterval(t);
  }, [order?._id, order?.orderStatus, useGps]); // eslint-disable-line
  return loc;
}

function ActiveDelivery({ o, onChange, useGps }) {
  const toast = useToast();
  const [busy, setBusy] = useState(false);
  const loc = useLocationReporter(o.riderAccepted ? o : null, useGps);
  const act = async (fn, msg) => { setBusy(true); try { await fn(); toast(msg); onChange(); } catch (e) { toast(e.message, 'error'); } finally { setBusy(false); } };
  const r = o.restaurantId;
  const toRestaurant = o.orderStatus === 'rider_assigned';
  return (
    <div className="card fade-in overflow-hidden">
      <div className="flex items-center justify-between border-b border-stone-100 p-5"><div><p className="font-bold">{o.orderNumber}</p><p className="text-sm text-stone-500">{o.items.reduce((s, i) => s + i.quantity, 0)} items - {pkr(o.total)} {o.paymentMethod === 'cod' && o.paymentStatus !== 'paid' ? '(collect cash)' : '(prepaid)'}</p></div><Badge status={o.orderStatus} /></div>
      <div className="grid gap-5 p-5 md:grid-cols-2">
        <div className="space-y-4 text-sm">
          <div className={`rounded-xl p-3 ${toRestaurant ? 'bg-brand-50 ring-1 ring-brand-200' : 'bg-stone-50'}`}>
            <p className="flex items-center gap-2 font-semibold"><Store className="size-4" />Pickup: {r.name}</p><p className="text-stone-600">{r.address}</p>
            <a className="mt-1 inline-flex items-center gap-1 font-semibold text-brand-600" target="_blank" rel="noreferrer" href={mapsLink(null, r.coordinates)}><Navigation className="size-3.5" />Navigate</a>
          </div>
          <div className={`rounded-xl p-3 ${!toRestaurant ? 'bg-brand-50 ring-1 ring-brand-200' : 'bg-stone-50'}`}>
            <p className="flex items-center gap-2 font-semibold"><MapPin className="size-4" />Drop-off: {o.customerName}</p><p className="text-stone-600">{o.deliveryAddress}</p>
            {o.deliveryInstructions && <p className="text-stone-500">"{o.deliveryInstructions}"</p>}
            <div className="mt-1 flex gap-4"><a href={`tel:${o.customerPhone}`} className="inline-flex items-center gap-1 font-semibold text-brand-600"><Phone className="size-3.5" />{o.customerPhone}</a>
              <a className="inline-flex items-center gap-1 font-semibold text-brand-600" target="_blank" rel="noreferrer" href={mapsLink(null, o.deliveryCoordinates)}><Navigation className="size-3.5" />Navigate</a></div>
          </div>
          <div>{o.items.map((i) => <p key={i._id} className="text-stone-600">{i.quantity} x {i.name}</p>)}</div>
          {!o.riderAccepted
            ? <Button className="w-full" loading={busy} onClick={() => act(() => api.post(`/rider/assignments/${o._id}/accept`), 'Delivery accepted')}>Accept delivery</Button>
            : <Button className="w-full" loading={busy} onClick={() => act(() => api.patch(`/rider/orders/${o._id}/status`, { status: STEP[o.orderStatus][0] }), 'Status updated')}>{STEP[o.orderStatus][1]}</Button>}
        </div>
        <TrackingMap restaurant={r.coordinates} destination={o.deliveryCoordinates} rider={loc || o.riderId?.rider?.location} height="h-64" />
      </div>
    </div>
  );
}

export default function RiderDashboard() {
  const { setUser } = useAuth();
  const toast = useToast();
  const [useGps, setUseGps] = useState(false);
  const dash = useFetch(() => api.get('/rider/dashboard'), []);
  const active = useFetch(() => api.get('/rider/assignments'), []);
  const history = useFetch(() => api.get('/rider/history'), []);
  const refresh = () => { dash.reload(true); active.reload(true); history.reload(true); };
  useSocketEvent('order:assigned', (o) => { toast(`New delivery: ${o.orderNumber}`, 'info'); refresh(); }, refresh);
  useSocketEvent('order:updated', refresh);
  if (dash.loading) return <Spinner />;
  const { rider, stats } = dash.data;
  const online = rider.rider?.isOnline;
  const toggle = async () => {
    try { const u = await api.patch('/rider/availability', { isOnline: !online }); setUser(u); toast(u.rider.isOnline ? 'You are online - new orders will be assigned to you' : 'You are offline'); refresh(); }
    catch (e) { toast(e.message, 'error'); }
  };
  return (
    <div className="mx-auto max-w-6xl px-4 py-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div><h1 className="text-2xl font-extrabold">Hi, {rider.name.split(' ')[0]}</h1><p className="text-stone-500">{rider.rider?.vehicleType} - {rider.rider?.vehicleNumber} - <Link to="/profile" className="font-semibold text-brand-600">Edit profile</Link></p></div>
        <div className="flex items-center gap-3">
          <label className="flex items-center gap-2 text-sm text-stone-600"><input type="checkbox" checked={useGps} onChange={(e) => setUseGps(e.target.checked)} />Use device GPS (otherwise simulated)</label>
          <button onClick={toggle} className={`flex items-center gap-2 rounded-full px-5 py-2.5 text-sm font-bold transition ${online ? 'bg-emerald-500 text-white shadow-lg shadow-emerald-500/30' : 'bg-stone-200 text-stone-700'}`}><Power className="size-4" />{online ? 'Online' : 'Offline'}</button>
        </div>
      </div>
      <div className="mt-6 grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
        <Stat icon={Bike} label="Active deliveries" value={stats.active} /><Stat icon={CalendarCheck} label="Delivered today" value={stats.today} tone="n" />
        <Stat icon={PackageCheck} label="Total delivered" value={stats.completed} tone="n" /><Stat icon={Wallet} label="Today's earnings (simulated)" value={pkr(stats.todaysEarnings)} />
      </div>
      <h2 className="mb-3 mt-8 text-lg font-bold">Current assignment</h2>
      {active.loading ? <Spinner /> : active.data?.length ? active.data.map((o) => <ActiveDelivery key={o._id} o={o} onChange={refresh} useGps={useGps} />)
        : <div className="card"><Empty icon={Inbox} title={online ? 'Waiting for orders...' : 'You are offline'} text={online ? 'Orders are assigned automatically when a restaurant marks food ready.' : 'Go online to start receiving deliveries.'} /></div>}
      <h2 className="mb-3 mt-8 text-lg font-bold">Delivery history</h2>
      <div className="card divide-y divide-stone-100">
        {history.data?.length ? history.data.map((o) => <div key={o._id} className="flex items-center gap-3 p-4 text-sm"><span className="font-semibold">{o.orderNumber}</span><span className="text-stone-500">{o.restaurantId?.name}</span><span className="ml-auto text-stone-500">{dateTime(o.updatedAt)}</span><span className="font-semibold">{pkr(o.deliveryFee * 0.8)}</span></div>)
          : <p className="p-6 text-center text-sm text-stone-500">No completed deliveries yet</p>}
      </div>
    </div>
  );
}
