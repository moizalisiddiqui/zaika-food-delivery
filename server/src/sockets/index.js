import { Server } from 'socket.io';
import { verifyToken } from '../middleware/auth.js';
import { Order } from '../models/index.js';
import { canAccessOrder } from '../services/orderService.js';

let io = null;
export const getIO = () => io;
/** Emits safely (no-op when sockets are not initialised, e.g. in tests). */
export const emitTo = (rooms, event, payload) => { if (io) io.to(rooms).emit(event, payload); };

export function initSocket(httpServer, origin) {
  io = new Server(httpServer, { cors: { origin } });
  io.use(async (socket, next) => {
    try { socket.user = await verifyToken(socket.handshake.auth?.token); next(); }
    catch { next(new Error('unauthorized')); }
  });
  io.on('connection', (socket) => {
    const u = socket.user;
    socket.join(`user:${u._id}`);
    if (u.role === 'restaurant' && u.restaurantId) socket.join(`restaurant:${u.restaurantId}`);
    // Order rooms are joined only after an ownership check.
    socket.on('order:join', async (orderId, ack) => {
      try {
        const order = await Order.findById(String(orderId));
        if (!order || !canAccessOrder(u, order)) return ack?.({ ok: false });
        socket.join(`order:${order._id}`);
        ack?.({ ok: true });
      } catch { ack?.({ ok: false }); }
    });
    socket.on('order:leave', (orderId) => socket.leave(`order:${orderId}`));
  });
  return io;
}
