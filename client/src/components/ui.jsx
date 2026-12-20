import { useState } from 'react';
import { Loader2, UtensilsCrossed, X } from 'lucide-react';
import { STATUS } from '../utils/format.js';

const VARIANTS = {
  primary: 'bg-brand-500 text-white hover:bg-brand-600 shadow-sm shadow-brand-500/20',
  secondary: 'bg-white text-ink border border-stone-300 hover:bg-stone-50',
  ghost: 'text-stone-600 hover:bg-stone-100',
  danger: 'bg-red-600 text-white hover:bg-red-700',
  dark: 'bg-ink text-white hover:bg-stone-800',
};
export function Button({ variant = 'primary', loading, className = '', children, size = 'md', ...p }) {
  const sz = size === 'sm' ? 'px-3 py-1.5 text-sm' : 'px-4 py-2.5 text-sm';
  return (
    <button {...p} disabled={loading || p.disabled} className={`inline-flex items-center justify-center gap-2 rounded-xl font-semibold transition active:scale-[.98] disabled:cursor-not-allowed disabled:opacity-50 ${sz} ${VARIANTS[variant]} ${className}`}>
      {loading && <Loader2 className="size-4 animate-spin" />}{children}
    </button>
  );
}
export function Field({ label, error, children }) {
  return <label className="block"><span className="label">{label}</span>{children}{error && <span className="mt-1 block text-xs text-red-600">{error}</span>}</label>;
}
export const Badge = ({ status, children }) => {
  const [text, cls] = STATUS[status] || [status, 'bg-stone-100 text-stone-700'];
  return <span className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold ${cls}`}>{children || text}</span>;
};
export const Spinner = () => <div className="flex justify-center py-16"><Loader2 className="size-8 animate-spin text-brand-500" /></div>;
export const Skeleton = ({ className = '' }) => <div className={`animate-pulse rounded-xl bg-stone-200 ${className}`} />;
export const ErrorBox = ({ message, onRetry }) => (
  <div className="card mx-auto my-10 max-w-md p-6 text-center"><p className="text-red-600">{message}</p>{onRetry && <Button variant="secondary" className="mt-3" onClick={() => onRetry()}>Try again</Button>}</div>
);
export function Empty({ icon: Icon = UtensilsCrossed, title, text, action }) {
  return (
    <div className="flex flex-col items-center px-4 py-14 text-center">
      <div className="mb-4 grid size-16 place-items-center rounded-2xl bg-brand-50"><Icon className="size-8 text-brand-500" /></div>
      <h3 className="font-semibold">{title}</h3>{text && <p className="mt-1 max-w-sm text-sm text-stone-500">{text}</p>}{action && <div className="mt-4">{action}</div>}
    </div>
  );
}
export function Img({ src, alt, className = '' }) {
  const [failed, setFailed] = useState(!src);
  if (failed) return <div className={`grid place-items-center bg-gradient-to-br from-brand-100 to-amber-100 ${className}`}><UtensilsCrossed className="size-1/4 max-h-10 text-brand-500/60" /></div>;
  return <img src={src} alt={alt} loading="lazy" onError={() => setFailed(true)} className={`object-cover ${className}`} />;
}
export function Modal({ open, onClose, title, children }) {
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 grid place-items-center bg-black/40 p-4" onClick={onClose}>
      <div className="card fade-in max-h-[90vh] w-full max-w-lg overflow-y-auto p-6" onClick={(e) => e.stopPropagation()}>
        <div className="mb-4 flex items-center justify-between"><h3 className="text-lg font-bold">{title}</h3><button onClick={onClose}><X className="size-5 text-stone-400" /></button></div>
        {children}
      </div>
    </div>
  );
}
export function Confirm({ open, title, text, onConfirm, onClose, confirmLabel = 'Confirm', variant = 'primary' }) {
  return (
    <Modal open={open} onClose={onClose} title={title}>
      <p className="text-sm text-stone-600">{text}</p>
      <div className="mt-6 flex justify-end gap-2"><Button variant="secondary" onClick={onClose}>Cancel</Button><Button variant={variant} onClick={() => { onConfirm(); onClose(); }}>{confirmLabel}</Button></div>
    </Modal>
  );
}
export const Stat = ({ icon: Icon, label, value, tone = 'brand' }) => (
  <div className="card flex flex-col items-start gap-2 p-4 sm:flex-row sm:items-center sm:gap-4 sm:p-5">
    <div className={`grid size-11 place-items-center rounded-xl ${tone === 'brand' ? 'bg-brand-50 text-brand-600' : 'bg-stone-100 text-stone-700'}`}><Icon className="size-5" /></div>
    <div><p className="text-xs font-medium text-stone-500">{label}</p><p className="text-xl font-bold">{value}</p></div>
  </div>
);
export const Tabs = ({ tabs, value, onChange }) => (
  <div className="flex gap-1 overflow-x-auto rounded-xl bg-stone-100 p-1">
    {tabs.map(([k, label]) => <button key={k} onClick={() => onChange(k)} className={`whitespace-nowrap rounded-lg px-4 py-2 text-sm font-semibold transition ${value === k ? 'bg-white shadow-sm' : 'text-stone-500 hover:text-ink'}`}>{label}</button>)}
  </div>
);
