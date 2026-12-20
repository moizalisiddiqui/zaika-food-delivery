import { Router } from 'express';
import { z } from 'zod';
import { Order, Payment } from '../models/index.js';
import { auth, requireRole, validate } from '../middleware/auth.js';
import { ApiError } from '../utils/errors.js';
import { canAccessOrder, emitOrderUpdate, notify } from '../services/orderService.js';

// SIMULATED payment gateway: no real money moves and no card data is accepted or stored.
const r = Router();
r.use(auth);
r.post('/', requireRole('customer'), validate(z.object({ orderId: z.string(), outcome: z.enum(['success', 'failed', 'cancelled']) })), async (req, res) => {
  const order = await Order.findById(req.body.orderId);
  if (!order || !canAccessOrder(req.user, order)) throw new ApiError(404, 'Order not found');
  if (order.paymentMethod !== 'online') throw new ApiError(400, 'This order is Cash on Delivery');
  if (order.paymentStatus === 'paid') throw new ApiError(409, 'Order is already paid');
  if (order.orderStatus !== 'pending') throw new ApiError(409, 'Order can no longer be paid');
  const status = { success: 'paid', failed: 'failed', cancelled: 'cancelled' }[req.body.outcome];
  const payment = await Payment.findOneAndUpdate({ orderId: order._id }, {
    paymentStatus: status, transactionReference: `SIM-${Date.now().toString(36).toUpperCase()}`, ...(status === 'paid' && { paidAt: new Date() }),
  }, { new: true, upsert: true });
  order.paymentStatus = status;
  await order.save();
  emitOrderUpdate(order);
  await notify(req.user._id, 'Payment ' + (status === 'paid' ? 'successful' : status), `Order ${order.orderNumber}: PKR ${order.total} (simulated)`, order._id, 'payment');
  res.json(payment);
});
r.get('/:orderId', async (req, res) => {
  const order = await Order.findById(req.params.orderId);
  if (!order || !canAccessOrder(req.user, order)) throw new ApiError(404, 'Payment not found');
  res.json(await Payment.findOne({ orderId: order._id }));
});
export default r;
