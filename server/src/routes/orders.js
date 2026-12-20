import { Router } from 'express';
import { z } from 'zod';
import { Order, Restaurant, MenuItem, Payment } from '../models/index.js';
import { auth, requireRole, validate } from '../middleware/auth.js';
import { ApiError } from '../utils/errors.js';
import { calcTotals } from '../utils/pricing.js';
import { canAccessOrder, transition, notify } from '../services/orderService.js';
import { emitTo } from '../sockets/index.js';
import { phoneRule } from './auth.js';

const r = Router();
r.use(auth);
const genOrderNumber = () => `ZK-${Date.now().toString(36).toUpperCase().slice(-6)}${Math.floor(Math.random() * 90 + 10)}`;
export const populateOrder = (q) => q.populate('restaurantId', 'name logo address coordinates phone').populate('riderId', 'name phone rider.vehicleType rider.vehicleNumber rider.location').populate('customerId', 'name phone');

r.post('/', requireRole('customer'), validate(z.object({
  restaurantId: z.string(),
  items: z.array(z.object({ menuItemId: z.string(), quantity: z.number().int().min(1).max(20) })).min(1),
  customerName: z.string().trim().min(2),
  customerPhone: phoneRule,
  deliveryAddress: z.string().trim().min(5),
  deliveryInstructions: z.string().trim().max(300).optional(),
  deliveryCoordinates: z.object({ lat: z.number(), lng: z.number() }).optional(),
  paymentMethod: z.enum(['cod', 'online']),
  idempotencyKey: z.string().max(64).optional(),
})), async (req, res) => {
  const b = req.body;
  if (b.idempotencyKey) {
    const existing = await Order.findOne({ customerId: req.user._id, idempotencyKey: b.idempotencyKey });
    if (existing) return res.status(200).json(existing); // duplicate submission returns the original order
  }
  const restaurant = await Restaurant.findById(b.restaurantId);
  if (!restaurant) throw new ApiError(404, 'Restaurant not found');
  if (!restaurant.isOpen) throw new ApiError(409, 'This restaurant is currently closed');
  const menu = await MenuItem.find({ _id: { $in: b.items.map((i) => i.menuItemId) }, restaurantId: restaurant._id });
  const items = b.items.map((i) => {
    const m = menu.find((x) => String(x._id) === i.menuItemId);
    if (!m) throw new ApiError(400, 'An item in your cart no longer exists');
    if (!m.isAvailable) throw new ApiError(409, `${m.name} is currently unavailable`);
    return { menuItemId: m._id, name: m.name, price: m.price, quantity: i.quantity, image: m.image };
  });
  // Prices always come from the database, never from the client.
  const totals = calcTotals(items.reduce((s, i) => s + i.price * i.quantity, 0), restaurant.deliveryFee);
  const c = restaurant.coordinates || { lat: 31.52, lng: 74.35 };
  const order = await Order.create({
    ...b, ...totals, items, orderNumber: genOrderNumber(), customerId: req.user._id, restaurantId: restaurant._id,
    // Simulated customer location (~2-3 km from the restaurant) when the browser does not provide one.
    deliveryCoordinates: b.deliveryCoordinates || { lat: c.lat + 0.018, lng: c.lng + 0.016 },
    estimatedDeliveryTime: new Date(Date.now() + restaurant.estimatedDeliveryTime * 60000),
    statusHistory: [{ from: null, to: 'pending', by: req.user._id, role: 'customer' }],
  });
  await Payment.create({ orderId: order._id, paymentMethod: order.paymentMethod, amount: order.total });
  await Restaurant.updateOne({ _id: restaurant._id }, { $inc: { popularity: 1 } });
  emitTo(`restaurant:${restaurant._id}`, 'order:new', { _id: order._id, orderNumber: order.orderNumber, total: order.total });
  if (restaurant.managerId) await notify(restaurant.managerId, 'New order', `Order ${order.orderNumber} - PKR ${order.total}`, order._id, 'new_order');
  res.status(201).json(order);
});

r.get('/', requireRole('customer'), async (req, res) => {
  res.json(await Order.find({ customerId: req.user._id }).sort({ createdAt: -1 }).populate('restaurantId', 'name logo'));
});

r.get('/:id', async (req, res) => {
  const order = await populateOrder(Order.findById(req.params.id));
  if (!order || !canAccessOrder(req.user, order)) throw new ApiError(404, 'Order not found');
  res.json(order);
});

r.post('/:id/cancel', requireRole('customer'), async (req, res) => {
  const order = await Order.findById(req.params.id);
  if (!order || !canAccessOrder(req.user, order)) throw new ApiError(404, 'Order not found');
  if (order.orderStatus !== 'pending') throw new ApiError(409, 'Order can only be cancelled before the restaurant confirms it');
  res.json(await transition(order._id, 'cancelled', { id: req.user._id, role: 'customer' }, { note: req.body?.reason }));
});
export default r;
