import { useEffect, useRef } from 'react';
import { getSocket } from '../services/socket.js';
import { useAuth } from '../context/AuthContext.jsx';

/** Subscribe to a socket event; handler always sees latest closure. Also fires `onReconnect` to resync via REST. */
export function useSocketEvent(event, handler, onReconnect) {
  const { user } = useAuth();
  const h = useRef(handler); h.current = handler;
  const r = useRef(onReconnect); r.current = onReconnect;
  useEffect(() => {
    const s = getSocket();
    if (!s) return;
    const fn = (p) => h.current(p);
    const rc = () => r.current?.();
    s.on(event, fn);
    s.io.on('reconnect', rc);
    // Fallback: while the socket is disconnected, resync over REST every 10s so screens never go stale.
    const poll = setInterval(() => { if (!s.connected) rc(); }, 10000);
    return () => { s.off(event, fn); s.io.off('reconnect', rc); clearInterval(poll); };
  }, [event, user]);
}

/** Join an order room (server checks access); rejoins after reconnect. */
export function useOrderRoom(orderId) {
  const { user } = useAuth();
  useEffect(() => {
    const s = getSocket();
    if (!s || !orderId) return;
    const join = () => s.emit('order:join', orderId);
    join();
    s.on('connect', join);
    return () => { s.off('connect', join); s.emit('order:leave', orderId); };
  }, [orderId, user]);
}
