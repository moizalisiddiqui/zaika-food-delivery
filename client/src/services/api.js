import axios from 'axios';
import { API_URL } from './config.js';
// The ngrok header skips ngrok's browser warning page when the API is reached through a tunnel; harmless otherwise.
export const api = axios.create({ baseURL: API_URL, timeout: 70000 /* free hosts can take ~1 min to wake */, headers: { 'ngrok-skip-browser-warning': '1' } });
api.interceptors.request.use((cfg) => {
  const t = localStorage.getItem('token');
  if (t) cfg.headers.Authorization = `Bearer ${t}`;
  return cfg;
});
api.interceptors.response.use((r) => r.data, (err) => {
  if (err.response?.status === 401 && localStorage.getItem('token') && !err.config.url.includes('/auth/login')) {
    localStorage.removeItem('token');
    window.location.assign('/login');
  }
  return Promise.reject(new Error(err.response?.data?.error || 'Network error - is the server running?'));
});
