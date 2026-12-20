// API location:
//  - VITE_API_URL set (e.g. Vercel build)       -> that URL
//  - production build served by our own server  -> same address as the page (release package)
//  - dev server (npm run dev)                   -> port 5000 on the host that served the page, so other
//                                                  devices on the same Wi-Fi work via http://<your-ip>:5173
const fallback = import.meta.env.PROD ? `${window.location.origin}/api` : `${window.location.protocol}//${window.location.hostname}:5000/api`;
export const API_URL = (import.meta.env.VITE_API_URL || fallback).replace(/\/$/, '');
export const SOCKET_URL = import.meta.env.VITE_SOCKET_URL || API_URL.replace(/\/api$/, '');
