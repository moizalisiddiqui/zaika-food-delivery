import { Order, User, Payment, Notification, Restaurant } from '../models/index.js';
import { ApiError, idOf } from '../utils/errors.js';
import { distanceKm } from '../utils/pricing.js';
import { emitTo } from '../sockets/index.js';

/** Central order state machine: allowed next states, and which role may move an order INTO each state. */
export const TRANSITIONS = {
  pending: ['confirmed', 'rejected', 'cancelled'],
  confirmed: ['preparing', 'rejected'],
  preparing: ['ready_for_pickup'],
  ready_for_pickup: ['rider_assigned'],
  rider_assigned: ['picked_up'],
  picked_up: ['on_the_way'],
  on_the_way: ['delivered'],
};
const ROLE_TARGETS = {
  restaurant: ['confirmed', 'rejected', 'preparing', 'ready_for_pickup'],
  rider: ['picked_up', 'on_the_way', 'delivered'],
  customer: ['cancelled'],
  system: ['rider_assigned'],
};
export const ACTIVE_RIDER_STATUSES = ['rider_assigned', 'picked_up', 'on_the_way'];
const LABELS = {
  confirmed: 'Restaurant confirmed your order', rejected: 'Your order was rejected', preparing: 'Your food is being prepared',
  ready_for_pickup: 'Your order is ready for pickup', rider_assigned: 'A rider has been assigned', picked_up: 'Rider picked up your order',
  on_the_way: 'Your order is on the way', delivered: 'Order delivered. Enjoy your meal!', cancelled: 'Order cancelled',
};

export function canAccessOrder(user, order) {
  if (user.role === 'customer') return idOf(order.customerId) === idOf(user._id);
  if (user.role === 'restaurant') return idOf(order.restaurantId) === idOf(user.restaurantId);
  if (user.role === 'rider') return order.riderId != null && idOf(order.riderId) === idOf(user._id);
  return false;
}

export async function notify(userId, title, message, relatedOrderId, type = 'order') {
  const n = await Notification.create({ userId, title, message, relatedOrderId, type });
  emitTo(`user:${userId}`, 'notification', n);
}

export function emitOrderUpdate(order) {
  const rooms = [`order:${order._id}`, `user:${idOf(order.customerId)}`, `restaurant:${idOf(order.restaurantId)}`];
  if (order.riderId) rooms.push(`user:${idOf(order.riderId)}`);
  emitTo(rooms, 'order:updated', { _id: order._id, orderNumber: order.orderNumber, orderStatus: order.orderStatus, paymentStatus: order.paymentStatus, riderId: order.riderId, riderAccepted: order.riderAccepted });
}

/** Validates and applies a status change atomically (guards against duplicate/concurrent updates). */
export async function transition(orderId, to, actor, { note, set = {} } = {}) {
  const order = await Order.findById(orderId);
  if (!order) throw new ApiError(404, 'Order not found');
  const from = order.orderStatus;
  if (!TRANSITIONS[from]?.includes(to)) throw new ApiError(409, `Cannot change order from "${from}" to "${to}"`);
  if (!ROLE_TARGETS[actor.role]?.includes(to)) throw new ApiError(403, 'You cannot set this status');
  const updated = await Order.findOneAndUpdate(
    { _id: orderId, orderStatus: from },
    { $set: { orderStatus: to, ...set }, $push: { statusHistory: { from, to, by: actor.id, role: actor.role, note } } },
    { new: true },
  );
  if (!updated) throw new ApiError(409, 'Order was already updated, please refresh');
  await afterChange(updated, to);
  return updated;
}

async function afterChange(order, to) {
  if (to === 'delivered' && order.paymentMethod === 'cod') {
    order.paymentStatus = 'paid';
    await order.save();
    await Payment.updateOne({ orderId: order._id }, { paymentStatus: 'paid', paidAt: new Date(), transactionReference: `COD-${order.orderNumber}` });
  }
  if (['cancelled', 'rejected'].includes(to) && order.paymentStatus === 'paid') {
    order.paymentStatus = 'refunded';
    await order.save();
    await Payment.updateOne({ orderId: order._id }, { paymentStatus: 'refunded' });
  }
  emitOrderUpdate(order);
  if (LABELS[to]) await notify(order.customerId, `Order ${order.orderNumber}`, LABELS[to], order._id);
  if (to === 'cancelled') {
    const r = await Restaurant.findById(order.restaurantId);
    if (r?.managerId) await notify(r.managerId, `Order ${order.orderNumber}`, 'Customer cancelled the order', order._id);
  }
  if (to === 'ready_for_pickup') await assignRider(order);
  if (to === 'delivered') await retryPendingAssignments();
}

/** Simple assignment: online riders without an active delivery, nearest to the restaurant first. */
export async function assignRider(order) {
  const restaurant = await Restaurant.findById(order.restaurantId);
  const busy = await Order.distinct('riderId', { orderStatus: { $in: ACTIVE_RIDER_STATUSES } });
  const riders = await User.find({ role: 'rider', isActive: true, 'rider.isOnline': true, _id: { $nin: busy } });
  if (!riders.length) return null; // stays ready_for_pickup until a rider becomes available
  riders.sort((a, b) => distanceKm(a.rider.location, restaurant?.coordinates) - distanceKm(b.rider.location, restaurant?.coordinates));
  for (const rider of riders) {
    try {
      const updated = await transition(order._id, 'rider_assigned', { id: null, role: 'system' }, { set: { riderId: rider._id, riderAccepted: false }, note: `Assigned to ${rider.name}` });
      emitTo(`user:${rider._id}`, 'order:assigned', { _id: updated._id, orderNumber: updated.orderNumber });
      await notify(rider._id, 'New delivery assigned', `Order ${updated.orderNumber} from ${restaurant?.name}`, updated._id, 'assignment');
      return updated;
    } catch { return null; } // already assigned by a concurrent call
  }
  return null;
}

export async function retryPendingAssignments() {
  const waiting = await Order.find({ orderStatus: 'ready_for_pickup' }).sort({ updatedAt: 1 });
  for (const o of waiting) if (!(await assignRider(o))) break;
}
