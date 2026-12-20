import { useState } from 'react';
import { ShoppingBag, Clock, ChefHat, CheckCircle2, Wallet } from 'lucide-react';
import { api } from '../../services/api.js';
import { useFetch } from '../../hooks/useFetch.js';
import { useSocketEvent } from '../../hooks/useSocket.js';
import { useToast } from '../../context/ToastContext.jsx';
import { Spinner, ErrorBox, Stat, Tabs, Badge } from '../../components/ui.jsx';
import { pkr, time } from '../../utils/format.js';
import Orders from './Orders.jsx';
import Menu from './Menu.jsx';
import Settings from './Settings.jsx';

function Overview() {
  const { data, loading, error, reload } = useFetch(() => api.get('/restaurant/dashboard'), []);
  useSocketEvent('order:new', () => reload(true), () => reload(true));
  useSocketEvent('order:updated', () => reload(true));
  if (loading) return <Spinner />;
  if (error) return <ErrorBox message={error} onRetry={reload} />;
  const { stats: s, weekly, popularItems, recentOrders } = data;
  const max = Math.max(1, ...weekly.map((d) => d.revenue));
  return (
    <div className="space-y-6">
      <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-5">
        <Stat icon={ShoppingBag} label="Today's orders" value={s.todaysOrders} /><Stat icon={Clock} label="Pending" value={s.pending} tone="n" />
        <Stat icon={ChefHat} label="In kitchen" value={s.preparing} tone="n" /><Stat icon={CheckCircle2} label="Completed today" value={s.completed} tone="n" />
        <Stat icon={Wallet} label="Today's revenue" value={pkr(s.todaysRevenue)} />
      </div>
      <div className="grid gap-6 lg:grid-cols-[1fr_320px]">
        <div className="card p-6">
          <h2 className="font-bold">Revenue - last 7 days</h2><p className="text-sm text-stone-500">Delivered orders: {pkr(weekly.reduce((a, d) => a + d.revenue, 0))}</p>
          <div className="mt-6 flex h-52 items-end gap-3">
            {weekly.map((d) => (
              <div key={d.date} className="group flex flex-1 flex-col items-center gap-2">
                <span className="text-[11px] font-semibold text-stone-500 opacity-0 group-hover:opacity-100">{pkr(d.revenue)}</span>
                <div className="w-full rounded-t-lg bg-brand-500/85 transition group-hover:bg-brand-600" style={{ height: `${(d.revenue / max) * 160 + 4}px` }} />
                <span className="text-xs text-stone-500">{new Date(d.date).toLocaleDateString('en', { weekday: 'short' })}</span>
              </div>))}
          </div>
        </div>
        <div className="card p-6"><h2 className="mb-3 font-bold">Popular items</h2>
          {popularItems.length === 0 ? <p className="text-sm text-stone-500">No sales yet</p> : popularItems.map((p, i) => (
            <div key={p._id} className="flex items-center gap-3 py-2 text-sm"><span className="grid size-7 place-items-center rounded-lg bg-brand-50 text-xs font-bold text-brand-600">{i + 1}</span><span className="flex-1 truncate font-medium">{p._id}</span><span className="text-stone-500">{p.quantity} sold</span></div>))}
        </div>
      </div>
      <div className="card p-6"><h2 className="mb-3 font-bold">Recent activity</h2>
        {recentOrders.map((o) => <div key={o._id} className="flex items-center gap-3 border-b border-stone-100 py-2.5 text-sm last:border-0"><span className="font-semibold">{o.orderNumber}</span><span className="text-stone-500">{time(o.createdAt)}</span><span className="ml-auto">{pkr(o.total)}</span><Badge status={o.orderStatus} /></div>)}
      </div>
    </div>
  );
}

export default function RestaurantDashboard() {
  const [tab, setTab] = useState('overview');
  const toast = useToast();
  useSocketEvent('order:new', (o) => toast(`New order ${o.orderNumber} - ${pkr(o.total)}`, 'info'));
  return (
    <div className="mx-auto max-w-7xl px-4 py-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div><h1 className="text-2xl font-extrabold">Restaurant dashboard</h1><p className="text-stone-500">Manage orders, menu and your store.</p></div>
        <Tabs tabs={[['overview', 'Overview'], ['orders', 'Orders'], ['menu', 'Menu'], ['settings', 'Store settings']]} value={tab} onChange={setTab} />
      </div>
      <div className="mt-6">{{ overview: <Overview />, orders: <Orders />, menu: <Menu />, settings: <Settings /> }[tab]}</div>
    </div>
  );
}
