import { Store, Home, Bike, Navigation } from 'lucide-react';
import { distanceKm } from '../utils/pricing.js';
const KEY = import.meta.env.VITE_GOOGLE_MAPS_API_KEY;
export const mapsLink = (from, to) => `https://www.google.com/maps/dir/?api=1${from ? `&origin=${from.lat},${from.lng}` : ''}&destination=${to.lat},${to.lng}`;

/** Google Maps embed when a key is configured; otherwise a simulated live map that still moves with real rider updates. */
export default function TrackingMap({ restaurant, destination, rider, height = 'h-72' }) {
  if (!restaurant || !destination) return null;
  const dist = distanceKm(rider || restaurant, destination);
  const eta = Math.max(1, Math.round((dist / 25) * 60)); // ~25 km/h city average
  const info = <div className="flex flex-wrap items-center justify-between gap-2 border-t border-stone-100 px-4 py-3 text-sm">
    <span className="text-stone-600">{rider ? 'Rider is' : 'Restaurant is'} <b>{dist.toFixed(1)} km</b> away - about <b>{eta} min</b></span>
    <a href={mapsLink(rider, destination)} target="_blank" rel="noreferrer" className="flex items-center gap-1 font-semibold text-brand-600"><Navigation className="size-4" />Open in Google Maps</a>
  </div>;
  if (KEY) {
    const o = rider || restaurant;
    return <div className="card overflow-hidden"><iframe title="map" className={`w-full ${height}`} loading="lazy" src={`https://www.google.com/maps/embed/v1/directions?key=${KEY}&origin=${o.lat},${o.lng}&destination=${destination.lat},${destination.lng}&mode=driving`} />{info}</div>;
  }
  const pts = [restaurant, destination, rider].filter(Boolean);
  const pad = 0.004, minLat = Math.min(...pts.map((p) => p.lat)) - pad, maxLat = Math.max(...pts.map((p) => p.lat)) + pad;
  const minLng = Math.min(...pts.map((p) => p.lng)) - pad, maxLng = Math.max(...pts.map((p) => p.lng)) + pad;
  const pos = (p) => ({ left: `${((p.lng - minLng) / (maxLng - minLng)) * 88 + 6}%`, top: `${(1 - (p.lat - minLat) / (maxLat - minLat)) * 80 + 10}%` });
  const pin = (p, Icon, cls, label) => (
    <div className="absolute -translate-x-1/2 -translate-y-1/2 text-center transition-all duration-1000" style={pos(p)}>
      <span className={`mx-auto grid size-10 place-items-center rounded-full border-4 border-white shadow-lg ${cls}`}><Icon className="size-4" /></span>
      <span className="mt-1 inline-block rounded bg-white/90 px-1.5 text-[11px] font-semibold shadow">{label}</span>
    </div>);
  const a = pos(restaurant), b = pos(destination);
  return (
    <div className="card overflow-hidden">
      <div className={`relative ${height} bg-[#eef1ea]`} style={{ backgroundImage: 'linear-gradient(#dfe4d8 1px,transparent 1px),linear-gradient(90deg,#dfe4d8 1px,transparent 1px)', backgroundSize: '32px 32px' }}>
        <svg className="absolute inset-0 h-full w-full"><line x1={a.left} y1={a.top} x2={b.left} y2={b.top} stroke="#f2552c" strokeWidth="3" strokeDasharray="8 6" opacity=".6" /></svg>
        {pin(restaurant, Store, 'bg-ink text-white', 'Restaurant')}
        {pin(destination, Home, 'bg-emerald-600 text-white', 'You')}
        {rider && pin(rider, Bike, 'bg-brand-500 text-white animate-pulse', 'Rider')}
        <span className="absolute left-3 top-3 rounded-full bg-white/90 px-2.5 py-1 text-[11px] font-semibold text-stone-600">Simulated map (demo mode)</span>
      </div>
      {info}
    </div>
  );
}
