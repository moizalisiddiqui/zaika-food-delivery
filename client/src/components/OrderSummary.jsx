import { pkr } from '../utils/format.js';
export default function OrderSummary({ t }) {
  const row = (l, v, cls = '') => <div className={`flex justify-between ${cls}`}><span>{l}</span><span>{v}</span></div>;
  return (
    <div className="space-y-1.5 text-sm text-stone-600">
      {row('Subtotal', pkr(t.subtotal))}{row('Delivery fee', pkr(t.deliveryFee))}{row('Tax (5%)', pkr(t.tax))}
      {t.discount > 0 && row('Discount', `- ${pkr(t.discount)}`, 'text-emerald-600')}
      {row('Total', pkr(t.total), 'border-t border-stone-200 pt-2 text-base font-bold text-ink')}
    </div>
  );
}
