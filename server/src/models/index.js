import mongoose from 'mongoose';
const { Schema, model, Types } = mongoose;
const point = { lat: Number, lng: Number };
const ref = (name, extra = {}) => ({ type: Types.ObjectId, ref: name, ...extra });

const userSchema = new Schema({
  name: { type: String, required: true, trim: true, maxlength: 80 },
  email: { type: String, required: true, unique: true, lowercase: true, trim: true },
  phone: { type: String, required: true },
  passwordHash: { type: String, required: true, select: false },
  role: { type: String, enum: ['customer', 'restaurant', 'rider'], default: 'customer' },
  profileImage: String,
  addresses: [{ label: String, address: String }],
  restaurantId: ref('Restaurant'), // managers only
  rider: { isOnline: { type: Boolean, default: false }, vehicleType: String, vehicleNumber: String, location: point },
  isActive: { type: Boolean, default: true },
}, { timestamps: true });
userSchema.set('toJSON', { transform: (_d, r) => { delete r.passwordHash; return r; } });

const restaurantSchema = new Schema({
  name: { type: String, required: true, trim: true },
  description: String,
  cuisine: { type: String, required: true, index: true },
  logo: String,
  coverImage: String,
  address: { type: String, required: true },
  coordinates: point,
  phone: String,
  managerId: ref('User', { unique: true, sparse: true }),
  menuCategories: [String],
  openingHours: { type: String, default: '11:00 AM - 11:00 PM' },
  deliveryFee: { type: Number, min: 0, default: 99 },
  estimatedDeliveryTime: { type: Number, min: 5, default: 35 }, // minutes
  rating: { type: Number, min: 0, max: 5, default: 4.5 },
  popularity: { type: Number, default: 0 },
  isFeatured: { type: Boolean, default: false },
  isOpen: { type: Boolean, default: true },
}, { timestamps: true });

const menuItemSchema = new Schema({
  restaurantId: ref('Restaurant', { required: true, index: true }),
  name: { type: String, required: true, trim: true },
  description: String,
  image: String,
  category: { type: String, required: true },
  price: { type: Number, required: true, min: 1 },
  isAvailable: { type: Boolean, default: true },
  preparationTime: { type: Number, default: 15 },
}, { timestamps: true });

export const ORDER_STATUSES = ['pending', 'confirmed', 'preparing', 'ready_for_pickup', 'rider_assigned', 'picked_up', 'on_the_way', 'delivered', 'rejected', 'cancelled'];
const orderSchema = new Schema({
  orderNumber: { type: String, required: true, unique: true },
  customerId: ref('User', { required: true, index: true }),
  restaurantId: ref('Restaurant', { required: true, index: true }),
  riderId: ref('User', { index: true, default: null }),
  riderAccepted: { type: Boolean, default: false },
  items: [{ menuItemId: ref('MenuItem'), name: String, price: Number, quantity: Number, image: String }], // snapshots
  customerName: String,
  customerPhone: { type: String, required: true },
  deliveryAddress: { type: String, required: true },
  deliveryCoordinates: point,
  deliveryInstructions: String,
  subtotal: Number, deliveryFee: Number, tax: Number, discount: Number, total: Number,
  paymentMethod: { type: String, enum: ['cod', 'online'], required: true },
  paymentStatus: { type: String, enum: ['pending', 'paid', 'failed', 'cancelled', 'refunded'], default: 'pending' },
  orderStatus: { type: String, enum: ORDER_STATUSES, default: 'pending', index: true },
  statusHistory: [{ from: String, to: String, by: ref('User'), role: String, note: String, at: { type: Date, default: Date.now } }],
  rejectionReason: String,
  estimatedDeliveryTime: Date,
  idempotencyKey: String,
}, { timestamps: true });
orderSchema.index({ customerId: 1, idempotencyKey: 1 }, { unique: true, partialFilterExpression: { idempotencyKey: { $type: 'string' } } });

const paymentSchema = new Schema({
  orderId: ref('Order', { required: true, unique: true }),
  paymentMethod: String,
  amount: Number,
  paymentStatus: { type: String, enum: ['pending', 'paid', 'failed', 'cancelled', 'refunded'], default: 'pending' },
  transactionReference: String,
  paidAt: Date,
}, { timestamps: true });

const riderLocationSchema = new Schema({ riderId: ref('User', { index: true }), orderId: ref('Order', { index: true }), coordinates: point }, { timestamps: true });

const notificationSchema = new Schema({
  userId: ref('User', { required: true, index: true }),
  title: String, message: String, type: { type: String, default: 'order' },
  relatedOrderId: ref('Order'),
  isRead: { type: Boolean, default: false },
}, { timestamps: true });

export const User = model('User', userSchema);
export const Restaurant = model('Restaurant', restaurantSchema);
export const MenuItem = model('MenuItem', menuItemSchema);
export const Order = model('Order', orderSchema);
export const Payment = model('Payment', paymentSchema);
export const RiderLocation = model('RiderLocation', riderLocationSchema);
export const Notification = model('Notification', notificationSchema);
