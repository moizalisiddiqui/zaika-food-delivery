import { createContext, useCallback, useContext, useState } from 'react';
import { CheckCircle2, AlertCircle, Info, X } from 'lucide-react';
const Ctx = createContext(null);
const ICONS = { success: [CheckCircle2, 'text-emerald-600'], error: [AlertCircle, 'text-red-600'], info: [Info, 'text-brand-600'] };
export function ToastProvider({ children }) {
  const [toasts, setToasts] = useState([]);
  const toast = useCallback((message, type = 'success') => {
    const id = Math.random();
    setToasts((t) => [...t.slice(-3), { id, message, type }]);
    setTimeout(() => setToasts((t) => t.filter((x) => x.id !== id)), 4000);
  }, []);
  return (
    <Ctx.Provider value={toast}>
      {children}
      <div className="fixed bottom-4 right-4 z-[60] flex w-80 flex-col gap-2">
        {toasts.map((t) => { const [Icon, c] = ICONS[t.type]; return (
          <div key={t.id} className="card fade-in flex items-start gap-3 p-3.5 text-sm shadow-lg">
            <Icon className={`mt-0.5 size-5 shrink-0 ${c}`} /><p className="flex-1">{t.message}</p>
            <button onClick={() => setToasts((x) => x.filter((y) => y.id !== t.id))}><X className="size-4 text-stone-400" /></button>
          </div>); })}
      </div>
    </Ctx.Provider>
  );
}
export const useToast = () => useContext(Ctx);
