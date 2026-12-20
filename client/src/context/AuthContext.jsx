import { createContext, useContext, useEffect, useState } from 'react';
import { api } from '../services/api.js';
import { connectSocket, disconnectSocket } from '../services/socket.js';
const Ctx = createContext(null);
export const HOME_BY_ROLE = { customer: '/', restaurant: '/restaurant', rider: '/rider' };

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [ready, setReady] = useState(false);
  const start = (token, u) => { localStorage.setItem('token', token); connectSocket(token); setUser(u); };
  useEffect(() => { // restore session after refresh
    const token = localStorage.getItem('token');
    if (!token) return setReady(true);
    api.get('/auth/me').then((r) => { connectSocket(token); setUser(r.user); }).catch(() => localStorage.removeItem('token')).finally(() => setReady(true));
  }, []);
  const login = async (email, password) => { const r = await api.post('/auth/login', { email, password }); start(r.token, r.user); return r.user; };
  const register = async (data) => { const r = await api.post('/auth/register', data); start(r.token, r.user); return r.user; };
  const logout = () => { api.post('/auth/logout').catch(() => {}); localStorage.removeItem('token'); disconnectSocket(); setUser(null); };
  return <Ctx.Provider value={{ user, setUser, ready, login, register, logout }}>{children}</Ctx.Provider>;
}
export const useAuth = () => useContext(Ctx);
