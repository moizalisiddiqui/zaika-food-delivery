import { Link } from 'react-router-dom';
import { Star, Clock, Bike, Flame } from 'lucide-react';
import { Img } from './ui.jsx';
import { pkr } from '../utils/format.js';
export default function RestaurantCard({ r }) {
  return (
    <Link to={`/restaurants/${r._id}`} className="card group overflow-hidden transition hover:-translate-y-0.5 hover:shadow-lg">
      <div className="relative h-44 overflow-hidden">
        <Img src={r.coverImage} alt={r.name} className={`h-full w-full transition duration-500 group-hover:scale-105 ${!r.isOpen ? 'grayscale' : ''}`} />
        {r.isFeatured && <span className="absolute left-3 top-3 flex items-center gap-1 rounded-full bg-white/95 px-2.5 py-1 text-xs font-bold text-brand-600"><Flame className="size-3.5" />Popular</span>}
        {!r.isOpen && <span className="absolute inset-0 grid place-items-center bg-black/50 font-semibold text-white">Currently closed</span>}
      </div>
      <div className="p-4">
        <div className="flex items-start justify-between gap-2">
          <div><h3 className="font-bold">{r.name}</h3><p className="text-sm text-stone-500">{r.cuisine}</p></div>
          <span className="flex items-center gap-1 rounded-lg bg-emerald-50 px-2 py-1 text-sm font-bold text-emerald-700"><Star className="size-3.5 fill-current" />{r.rating.toFixed(1)}</span>
        </div>
        <div className="mt-3 flex gap-4 text-sm text-stone-600">
          <span className="flex items-center gap-1"><Clock className="size-4" />{r.estimatedDeliveryTime} min</span>
          <span className="flex items-center gap-1"><Bike className="size-4" />{pkr(r.deliveryFee)}</span>
        </div>
      </div>
    </Link>
  );
}
