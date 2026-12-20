import { Router } from 'express';
import { z } from 'zod';
import { Order, RiderLocation } from '../models/index.js';
import { auth, requireRole, validate } from '../middleware/auth.js';
import { ApiError } from '../utils/errors.js';
import { transition, emitOrderUpdate, retryPendingAssignments, ACTIVE_RIDER_STATUSES } from '../services/orderService.js';
import { emitTo } from '../sockets/index.js';
import { populateOrder } from './orders.js';

const r = Router();
r.use(auth, requireRole('rider'));
const RIDER_SHARE = 0.8; // simulated earnings: 80% of delivery fee

r.get('/dashboard', async (req, res) => {
  const me = req.user._id, today = new Date(new Date().setHours(0, 0, 0, 0));
  const delivered = await Order.find({ riderId: me, orderStatus: 'delivered' }).select('deliveryFee updatedAt');
  const todays = delivered.filter((o) => o.updatedAt >= today);
  res.json({
    rider: req.user,
    stats: {
      active: await Order.countDocuments({ riderId: me, orderStatus: { $in: ACTIVE_RIDER_STATUSES } }),
      completed: delivered.length, today: todays.length,
      todaysEarnings: Math.round(todays.reduce((s, o) => s + o.deliveryFee * RIDER_SHARE, 0)),
      totalEarnings: Math.round(delivered.reduce((s, o) => s + o.deliveryFee * RIDER_SHARE, 0)),
    },
  });
});
r.get('/assignments', async (req, res) => {
  res.json(await populateOrder(Order.find({ riderId: req.user._id, orderStatus: { $in: ACTIVE_RIDER_STATUSES } }).sort({ updatedAt: -1 })));
});
r.get('/history', async (req, res) => {
  res.json(await Order.find({ riderId: req.user._id, orderStatus: 'delivered' }).sort({ updatedAt: -1 }).limit(50).populate('restaurantId', 'name'));
});
r.patch('/availability', validate(z.object({ isOnline: z.boolean() })), async (req, res) => {
  req.user.rider.isOnline = req.body.isOnline;
  await req.user.save();
  if (req.body.isOnline) await retryPendingAssignments(); // pick up orders waiting for a rider
  res.json(req.user);
});
r.post('/assignments/:id/accept', async (req, res) => {
  const order = await Order.findOneAndUpdate({ _id: req.params.id, riderId: req.user._id, orderStatus: 'rider_assigned', riderAccepted: false }, { riderAccepted: true }, { new: true });
  if (!order) throw new ApiError(409, 'Assignment not available');
  emitOrderUpdate(order);
  res.json(order);
});
r.patch('/orders/:id/status', validate(z.object({ status: z.enum(['picked_up', 'on_the_way', 'delivered']) })), async (req, res) => {
  const order = await Order.findOne({ _id: req.params.id, riderId: req.user._id });
  if (!order) throw new ApiError(404, 'Order not found');
  if (!order.riderAccepted) throw new ApiError(409, 'Accept the assignment first');
  res.json(await transition(order._id, req.body.status, { id: req.user._id, role: 'rider' }));
});
r.post('/location', validate(z.object({ lat: z.number().min(-90).max(90), lng: z.number().min(-180).max(180) })), async (req, res) => {
  const coords = { lat: req.body.lat, lng: req.body.lng };
  req.user.rider.location = coords;
  await req.user.save();
  const active = await Order.find({ riderId: req.user._id, orderStatus: { $in: ACTIVE_RIDER_STATUSES } }).select('_id');
  for (const o of active) {
    await RiderLocation.findOneAndUpdate({ riderId: req.user._id, orderId: o._id }, { coordinates: coords }, { upsert: true });
    emitTo(`order:${o._id}`, 'rider:location', { orderId: o._id, ...coords }); // only sockets authorised for this order
  }
  res.json({ ok: true, coordinates: coords });
});
export default r;
