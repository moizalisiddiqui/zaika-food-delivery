import { useEffect, useState } from 'react';
import { useSearchParams, Link } from 'react-router-dom';
import { Search, MapPin, Bike, ShoppingBag, Radio, SlidersHorizontal, Percent } from 'lucide-react';
import { api } from '../services/api.js';
import { useFetch } from '../hooks/useFetch.js';
import { useAuth } from '../context/AuthContext.jsx';
import RestaurantCard from '../components/RestaurantCard.jsx';
import { Skeleton, Empty, ErrorBox, Img } from '../components/ui.jsx';
import { pkr } from '../utils/format.js';

const HERO = 'https://images.unsplash.com/photo-1504674900247-0877df9cc836?auto=format&fit=crop&w=1600&q=70';
const AREAS = ['Gulberg, Lahore', 'DHA, Lahore', 'Model Town, Lahore', 'Johar Town, Lahore'];

export default function Home() {
  const [params, setParams] = useSearchParams();
  const { user } = useAuth();
  const [q, setQ] = useState(params.get('q') || '');
  const [area, setArea] = useState(localStorage.getItem('area') || AREAS[0]);
  const filters = { q: params.get('q') || '', cuisine: params.get('cuisine') || '', minRating: params.get('minRating') || '', sort: params.get('sort') || 'popular' };
  const set = (k, v) => { const p = new URLSearchParams(params); v ? p.set(k, v) : p.delete(k); setParams(p, { replace: true }); };
  const { data: list, loading, error, reload } = useFetch(() => api.get('/restaurants', { params: filters }), [params.toString()]);
  const { data: cuisines } = useFetch(() => api.get('/restaurants/cuisines'), []);
  const { data: dishes } = useFetch(() => api.get('/restaurants/dishes/popular'), []);
  useEffect(() => localStorage.setItem('area', area), [area]);
  const submit = (e) => { e.preventDefault(); set('q', q.trim()); document.getElementById('restaurants')?.scrollIntoView({ behavior: 'smooth' }); };

  return (
    <div>
      <section className="relative overflow-hidden">
        <Img src={HERO} alt="" className="absolute inset-0 h-full w-full" />
        <div className="absolute inset-0 bg-gradient-to-r from-black/80 via-black/55 to-black/10" />
        <div className="relative mx-auto max-w-7xl px-4 py-20 sm:py-28">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1 text-xs font-semibold text-white backdrop-blur"><Radio className="size-3.5" />Live order tracking</span>
          <h1 className="mt-4 max-w-2xl text-4xl font-extrabold leading-tight text-white sm:text-5xl">Lahore's favourite food, delivered hot to your door.</h1>
          <p className="mt-3 max-w-lg text-white/80">Order from top local restaurants and follow your rider in real time, from kitchen to doorstep.</p>
          <form onSubmit={submit} className="mt-8 flex max-w-2xl flex-col gap-2 rounded-2xl bg-white p-2 shadow-xl sm:flex-row">
            <label className="flex items-center gap-2 rounded-xl px-3 sm:w-56 sm:border-r sm:border-stone-200">
              <MapPin className="size-5 shrink-0 text-brand-500" />
              <select value={area} onChange={(e) => setArea(e.target.value)} className="w-full bg-transparent py-2 text-sm font-medium outline-none">{AREAS.map((a) => <option key={a}>{a}</option>)}</select>
            </label>
            <label className="flex flex-1 items-center gap-2 px-3"><Search className="size-5 text-stone-400" /><input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search restaurants, cuisines or dishes" className="w-full py-2 text-sm outline-none" /></label>
            <button className="rounded-xl bg-brand-500 px-6 py-3 text-sm font-semibold text-white hover:bg-brand-600">Find food</button>
          </form>
        </div>
      </section>

      <div className="mx-auto max-w-7xl px-4">
        <section className="relative -mt-8 grid gap-4 rounded-2xl bg-gradient-to-r from-brand-500 to-orange-400 p-6 text-white shadow-lg sm:grid-cols-[1fr_auto] sm:items-center">
          <div className="flex items-center gap-4"><span className="grid size-12 place-items-center rounded-xl bg-white/20"><Percent className="size-6" /></span>
            <div><p className="text-lg font-bold">10% off orders above Rs. 2,500</p><p className="text-sm text-white/85">Applied automatically at checkout, up to Rs. 500.</p></div></div>
          {!user && <Link to="/register" className="rounded-xl bg-white px-5 py-2.5 text-center text-sm font-bold text-brand-600">Create free account</Link>}
        </section>

        <section className="mt-12">
          <h2 className="text-xl font-bold">Popular categories</h2>
          <div className="mt-4 flex flex-wrap gap-2">
            {['', ...(cuisines || [])].map((c) => (
              <button key={c} onClick={() => set('cuisine', c)} className={`rounded-full border px-4 py-2 text-sm font-semibold transition ${filters.cuisine === c ? 'border-brand-500 bg-brand-500 text-white' : 'border-stone-200 bg-white hover:border-brand-500'}`}>{c || 'All'}</button>
            ))}
          </div>
        </section>

        <section id="restaurants" className="mt-10 scroll-mt-20">
          <div className="flex flex-wrap items-end justify-between gap-3">
            <div><h2 className="text-xl font-bold">{filters.q ? `Results for "${filters.q}"` : 'Restaurants near you'}</h2><p className="text-sm text-stone-500">Delivering to {area}</p></div>
            <div className="flex items-center gap-2 text-sm">
              <SlidersHorizontal className="size-4 text-stone-500" />
              <select value={filters.minRating} onChange={(e) => set('minRating', e.target.value)} className="input !w-auto !py-2"><option value="">Any rating</option><option value="4.5">4.5+</option><option value="4.7">4.7+</option></select>
              <select value={filters.sort} onChange={(e) => set('sort', e.target.value)} className="input !w-auto !py-2"><option value="popular">Most popular</option><option value="rating">Top rated</option><option value="time">Fastest delivery</option><option value="fee">Lowest delivery fee</option></select>
            </div>
          </div>
          {error ? <ErrorBox message={error} onRetry={reload} /> : (
            <div className="mt-5 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {loading ? [...Array(6)].map((_, i) => <Skeleton key={i} className="h-72" />) : list.map((r) => <RestaurantCard key={r._id} r={r} />)}
            </div>)}
          {!loading && !error && list.length === 0 && <Empty icon={Search} title="No restaurants found" text="Try a different search or clear filters." action={<button className="font-semibold text-brand-600" onClick={() => { setQ(''); setParams({}); }}>Clear filters</button>} />}
        </section>

        {dishes?.length > 0 && (
          <section className="mt-14">
            <h2 className="text-xl font-bold">Recommended dishes</h2>
            <div className="mt-4 grid grid-cols-2 gap-4 md:grid-cols-4">
              {dishes.map((d) => (
                <Link key={d._id} to={`/restaurants/${d.restaurantId?._id}`} className="card overflow-hidden transition hover:shadow-md">
                  <Img src={d.image} alt={d.name} className="h-32 w-full" />
                  <div className="p-3"><p className="truncate text-sm font-semibold">{d.name}</p><p className="truncate text-xs text-stone-500">{d.restaurantId?.name}</p><p className="mt-1 text-sm font-bold text-brand-600">{pkr(d.price)}</p></div>
                </Link>))}
            </div>
          </section>)}

        <section className="my-16">
          <h2 className="text-center text-2xl font-bold">How Zaika works</h2>
          <div className="mt-8 grid gap-5 sm:grid-cols-3">
            {[[Search, 'Choose', 'Browse local restaurants and pick your favourite dishes.'], [ShoppingBag, 'Order', 'Pay cash on delivery or with simulated online payment.'], [Bike, 'Track live', 'Watch the kitchen and your rider update in real time.']].map(([Icon, t, d], i) => (
              <div key={t} className="card p-6 text-center"><span className="mx-auto grid size-12 place-items-center rounded-xl bg-brand-50 text-brand-600"><Icon className="size-6" /></span><p className="mt-3 font-bold">{i + 1}. {t}</p><p className="mt-1 text-sm text-stone-500">{d}</p></div>))}
          </div>
        </section>
      </div>
    </div>
  );
}
