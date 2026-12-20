import { useEffect, useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { Bell, ShoppingBag, LogOut, User, Bike, Store, ChefHat } from 'lucide-react';
import { useAuth } from '../context/AuthContext.jsx';
import { useCart } from '../context/CartContext.jsx';
import { useToast } from '../context/ToastContext.jsx';
import { useSocketEvent } from '../hooks/useSocket.js';
import { api } from '../services/api.js';
import { time } from '../utils/format.js';

export const Logo = () => (
  <Link to="/" className="flex items-center gap-2"><span className="grid size-9 place-items-center rounded-xl bg-brand-500 text-white"><ChefHat className="size-5" /></span><span className="text-xl font-extrabold tracking-tight">zaika</span></Link>
);

function Notifications() {
  const [items, setItems] = useState([]);
  const [open, setOpen] = useState(false);
  const toast = useToast();
  const load = () => api.get('/notifications').then(setItems).catch(() => {});
  useEffect(() => { load(); }, []);
  useSocketEvent('notification', (n) => { setItems((x) => [n, ...x]); toast(`${n.title}: ${n.message}`, 'info'); }, load);
  const unread = items.filter((n) => !n.isRead).length;
  const toggle = () => { setOpen(!open); if (!open && unread) api.patch('/notifications/read-all').then(() => setItems((x) => x.map((n) => ({ ...n, isRead: true })))); };
  return (
    <div className="relative">
      <button onClick={toggle} className="relative rounded-xl p-2 hover:bg-stone-100" aria-label="Notifications">
        <Bell className="size-5" />{unread > 0 && <span className="absolute right-1 top-1 grid size-4 place-items-center rounded-full bg-brand-500 text-[10px] font-bold text-white">{unread}</span>}
      </button>
      {open && (
        <div className="card absolute right-0 z-40 mt-2 max-h-96 w-80 overflow-y-auto p-2 shadow-xl">
          {items.length === 0 ? <p className="p-4 text-center text-sm text-stone-500">No notifications yet</p> : items.map((n) => (
            <Link key={n._id} to={n.relatedOrderId ? `/orders/${n.relatedOrderId}` : '#'} onClick={() => setOpen(false)} className="block rounded-lg p-2.5 hover:bg-stone-50">
              <p className="text-sm font-semibold">{n.title}</p><p className="text-sm text-stone-600">{n.message}</p><p className="text-xs text-stone-400">{time(n.createdAt)}</p>
            </Link>))}
        </div>)}
    </div>
  );
}

export default function Navbar() {
  const { user, logout } = useAuth();
  const { count } = useCart();
  const nav = useNavigate();
  const link = ({ isActive }) => `flex items-center gap-1.5 rounded-xl px-3 py-2 text-sm font-semibold ${isActive ? 'bg-brand-50 text-brand-700' : 'text-stone-600 hover:bg-stone-100'}`;
  return (
    <header className="sticky top-0 z-30 border-b border-stone-200/70 bg-white/90 backdrop-blur">
      <div className="mx-auto flex h-16 max-w-7xl items-center gap-3 px-4">
        <Logo />
        <div className="ml-auto flex items-center gap-1">
          {user?.role === 'restaurant' && <NavLink to="/restaurant" className={link}><Store className="size-4" /><span className="hidden sm:inline">Dashboard</span></NavLink>}
          {user?.role === 'rider' && <NavLink to="/rider" className={link}><Bike className="size-4" /><span className="hidden sm:inline">Deliveries</span></NavLink>}
          {(!user || user.role === 'customer') && (
            <Link to="/checkout" className="relative rounded-xl p-2 hover:bg-stone-100" aria-label="Cart">
              <ShoppingBag className="size-5" />{count > 0 && <span className="absolute right-0.5 top-0.5 grid size-4 place-items-center rounded-full bg-brand-500 text-[10px] font-bold text-white">{count}</span>}
            </Link>)}
          {user ? (<>
            <Notifications />
            <NavLink to="/profile" className={link}><User className="size-4" /><span className="hidden sm:inline">{user.name.split(' ')[0]}</span></NavLink>
            <button onClick={() => { logout(); nav('/'); }} className="rounded-xl p-2 text-stone-500 hover:bg-stone-100" aria-label="Log out"><LogOut className="size-5" /></button>
          </>) : (<>
            <Link to="/login" className="rounded-xl px-3 py-2 text-sm font-semibold hover:bg-stone-100">Sign in</Link>
            <Link to="/register" className="rounded-xl bg-brand-500 px-4 py-2 text-sm font-semibold text-white hover:bg-brand-600">Sign up</Link>
          </>)}
        </div>
      </div>
    </header>
  );
}
