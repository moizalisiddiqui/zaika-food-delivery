import { Check, ClipboardList, ChefHat, Package, UserCheck, ShoppingBag, Bike, Home, BadgeCheck } from 'lucide-react';
import { STATUS, TIMELINE, time } from '../utils/format.js';
const ICONS = [ClipboardList, BadgeCheck, ChefHat, Package, UserCheck, ShoppingBag, Bike, Home];
export default function StatusTimeline({ order }) {
  const idx = TIMELINE.indexOf(order.orderStatus);
  const at = (s) => order.statusHistory?.find((h) => h.to === s)?.at;
  return (
    <ol className="space-y-0">
      {TIMELINE.map((s, i) => {
        const Icon = ICONS[i], done = i < idx || order.orderStatus === 'delivered', current = i === idx && order.orderStatus !== 'delivered';
        return (
          <li key={s} className="relative flex gap-3 pb-5 last:pb-0">
            {i < TIMELINE.length - 1 && <span className={`absolute left-[17px] top-9 h-[calc(100%-32px)] w-0.5 ${i < idx ? 'bg-brand-500' : 'bg-stone-200'}`} />}
            <span className={`relative grid size-9 shrink-0 place-items-center rounded-full ${done ? 'bg-brand-500 text-white' : current ? 'bg-brand-100 text-brand-600 ring-4 ring-brand-50' : 'bg-stone-100 text-stone-400'}`}>
              {done ? <Check className="size-4" /> : <Icon className={`size-4 ${current ? 'animate-pulse' : ''}`} />}
            </span>
            <div className="pt-1.5"><p className={`text-sm font-semibold ${!done && !current ? 'text-stone-400' : ''}`}>{STATUS[s][0]}</p>{at(s) && <p className="text-xs text-stone-500">{time(at(s))}</p>}</div>
          </li>);
      })}
    </ol>
  );
}
