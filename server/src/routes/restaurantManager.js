import { Router } from 'express';
import { z } from 'zod';
import { Order, MenuItem, Restaurant } from '../models/index.js';
import { auth, requireRole, validate } from '../middleware/auth.js';
import { ApiError } from '../utils/errors.js';
import { transition } from '../services/orderService.js';
import { getIO } from '../sockets/index.js';
import { populateOrder } from './orders.js';

const r = Router();
r.use(auth, requireRole('restaurant'), async (req, _res, next) => {
  req.restaurant = await Restaurant.findOne({ _id: req.user.restaurantId, managerId: req.user._id });
  if (!req.restaurant) throw new ApiError(403, 'No restaurant is assigned to this account');
  next();
});
const startOfDay = (d = new Date()) => new Date(d.getFullYear(), d.getMonth(), d.getDate());
const menuChanged = (rid) => getIO()?.emit('menu:updated', { restaurantId: rid }); // public, non-sensitive

r.get('/dashboard', async (req, res) => {
  const rid = req.restaurant._id, today = startOfDay();
  const todays = await Order.find({ restaurantId: rid, createdAt: { $gte: today } });
  const weekStart = new Date(today.getTime() - 6 * 864e5);
  // Revenue = delivered orders (payment settled on delivery for COD, upfront for online).
  const weekly = await Order.aggregate([
    { $match: { restaurantId: rid, orderStatus: 'delivered', createdAt: { $gte: weekStart } } },
    { $group: { _id: { $dateToString: { format: '%Y-%m-%d', date: '$createdAt', timezone: '+05:00' } }, revenue: { $sum: '$total' }, orders: { $sum: 1 } } },
  ]);
  const days = [...Array(7)].map((_, i) => {
    const d = new Date(weekStart.getTime() + i * 864e5);
    const key = new Date(d.getTime() + 5 * 36e5).toISOString().slice(0, 10);
    const w = weekly.find((x) => x._id === key);
    return { date: key, revenue: w?.revenue || 0, orders: w?.orders || 0 };
  });
  const popularItems = await Order.aggregate([
    { $match: { restaurantId: rid, orderStatus: { $nin: ['rejected', 'cancelled'] } } }, { $unwind: '$items' },
    { $group: { _id: '$items.name', quantity: { $sum: '$items.quantity' }, revenue: { $sum: { $multiply: ['$items.price', '$items.quantity'] } } } },
    { $sort: { quantity: -1 } }, { $limit: 5 },
  ]);
  const count = (s) => todays.filter((o) => s.includes(o.orderStatus)).length;
  res.json({
    restaurant: req.restaurant,
    stats: {
      todaysOrders: todays.length, pending: count(['pending']), preparing: count(['confirmed', 'preparing']),
      completed: count(['delivered']), todaysRevenue: todays.filter((o) => o.orderStatus === 'delivered').reduce((s, o) => s + o.total, 0),
    },
    recentOrders: await Order.find({ restaurantId: rid }).sort({ createdAt: -1 }).limit(6),
    popularItems, weekly: days,
  });
});

r.get('/orders', async (req, res) => {
  const groups = { active: ['pending', 'confirmed', 'preparing', 'ready_for_pickup', 'rider_assigned', 'picked_up', 'on_the_way'], history: ['delivered', 'rejected', 'cancelled'] };
  const filter = { restaurantId: req.restaurant._id };
  if (groups[req.query.view]) filter.orderStatus = { $in: groups[req.query.view] };
  res.json(await Order.find(filter).sort({ createdAt: -1 }).limit(100).populate('riderId', 'name phone'));
});
r.get('/orders/:id', async (req, res) => {
  const order = await populateOrder(Order.findOne({ _id: req.params.id, restaurantId: req.restaurant._id }));
  if (!order) throw new ApiError(404, 'Order not found');
  res.json(order);
});
r.patch('/orders/:id/status', validate(z.object({ status: z.enum(['confirmed', 'rejected', 'preparing', 'ready_for_pickup']), note: z.string().trim().max(200).optional() })), async (req, res) => {
  const order = await Order.findOne({ _id: req.params.id, restaurantId: req.restaurant._id });
  if (!order) throw new ApiError(404, 'Order not found');
  const { status, note } = req.body;
  if (status === 'rejected' && !note) throw new ApiError(400, 'A rejection reason is required');
  if (status === 'confirmed' && order.paymentMethod === 'online' && order.paymentStatus !== 'paid') throw new ApiError(409, 'Awaiting online payment from customer');
  res.json(await transition(order._id, status, { id: req.user._id, role: 'restaurant' }, { note, set: status === 'rejected' ? { rejectionReason: note } : {} }));
});

const itemSchema = z.object({
  name: z.string().trim().min(2), description: z.string().trim().max(300).optional(), image: z.string().url().or(z.literal('')).optional(),
  category: z.string().trim().min(2), price: z.number().positive().max(100000), isAvailable: z.boolean().optional(), preparationTime: z.number().int().min(1).max(180).optional(),
});
r.get('/menu', async (req, res) => res.json(await MenuItem.find({ restaurantId: req.restaurant._id }).sort({ category: 1, name: 1 })));
r.post('/menu', validate(itemSchema), async (req, res) => {
  const item = await MenuItem.create({ ...req.body, restaurantId: req.restaurant._id });
  await Restaurant.updateOne({ _id: req.restaurant._id }, { $addToSet: { menuCategories: item.category } });
  menuChanged(req.restaurant._id);
  res.status(201).json(item);
});
r.put('/menu/:id', validate(itemSchema.partial()), async (req, res) => {
  const item = await MenuItem.findOneAndUpdate({ _id: req.params.id, restaurantId: req.restaurant._id }, req.body, { new: true, runValidators: true });
  if (!item) throw new ApiError(404, 'Menu item not found');
  if (req.body.category) await Restaurant.updateOne({ _id: req.restaurant._id }, { $addToSet: { menuCategories: item.category } });
  menuChanged(req.restaurant._id);
  res.json(item);
});
r.delete('/menu/:id', async (req, res) => {
  const item = await MenuItem.findOneAndDelete({ _id: req.params.id, restaurantId: req.restaurant._id });
  if (!item) throw new ApiError(404, 'Menu item not found');
  menuChanged(req.restaurant._id);
  res.json({ ok: true });
});

r.get('/profile', (req, res) => res.json(req.restaurant));
r.put('/profile', validate(z.object({
  name: z.string().trim().min(2), description: z.string().trim().max(500), cuisine: z.string().trim().min(2),
  logo: z.string().url().or(z.literal('')), coverImage: z.string().url().or(z.literal('')), address: z.string().trim().min(5),
  phone: z.string().trim().min(7), openingHours: z.string().trim().min(3), deliveryFee: z.number().min(0).max(2000),
  estimatedDeliveryTime: z.number().int().min(5).max(180), isOpen: z.boolean(),
}).partial().strict()), async (req, res) => {
  Object.assign(req.restaurant, req.body);
  await req.restaurant.save();
  menuChanged(req.restaurant._id);
  res.json(req.restaurant);
});
export default r;
