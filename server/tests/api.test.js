import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import request from 'supertest';
process.env.JWT_SECRET = 'test-secret';
process.env.NODE_ENV = 'test';
const { createApp } = await import('../src/app.js');
const { connectDB, disconnectDB } = await import('../src/config/db.js');
const { seedDatabase, DEMO_PASSWORD } = await import('../src/seed.js');

let app, seed, tokens = {};
const login = async (email) => (await request(app).post('/api/auth/login').send({ email, password: DEMO_PASSWORD })).body.token;
const as = (role) => ({ Authorization: `Bearer ${tokens[role]}` });

beforeAll(async () => {
  await connectDB('');
  seed = await seedDatabase();
  app = createApp();
  for (const [k, e] of Object.entries({ customer: 'customer@demo.com', restaurant: 'restaurant@demo.com', restaurant2: 'restaurant2@demo.com', rider: 'rider@demo.com', rider2: 'rider2@demo.com' })) tokens[k] = await login(e);
}, 120000);
afterAll(disconnectDB);

describe('Authentication', () => {
  it('registers a customer and ignores a submitted role', async () => {
    const res = await request(app).post('/api/auth/register').send({ name: 'Test User', email: 'new@test.com', phone: '0300-9999999', password: 'Passw0rd!', address: 'Some street, Lahore', role: 'rider' });
    expect(res.status).toBe(201);
    expect(res.body.user.role).toBe('customer');
    expect(res.body.user.passwordHash).toBeUndefined();
  });
  it('rejects duplicate email and weak password', async () => {
    const dup = await request(app).post('/api/auth/register').send({ name: 'X Y', email: 'customer@demo.com', phone: '0300-9999999', password: 'Passw0rd!', address: 'Some street' });
    expect(dup.status).toBe(409);
    const weak = await request(app).post('/api/auth/register').send({ name: 'X Y', email: 'w@test.com', phone: '0300-9999999', password: 'short', address: 'Some street' });
    expect(weak.status).toBe(400);
  });
  it('rejects bad credentials and missing token', async () => {
    expect((await request(app).post('/api/auth/login').send({ email: 'customer@demo.com', password: 'wrong' })).status).toBe(401);
    expect((await request(app).get('/api/auth/me')).status).toBe(401);
  });
  it('enforces roles', async () => {
    expect((await request(app).get('/api/restaurant/dashboard').set(as('customer'))).status).toBe(403);
    expect((await request(app).get('/api/rider/assignments').set(as('restaurant'))).status).toBe(403);
  });
});

describe('Restaurants', () => {
  it('lists, searches and sorts', async () => {
    expect((await request(app).get('/api/restaurants')).body).toHaveLength(5);
    const q = await request(app).get('/api/restaurants?q=ramen');
    expect(q.body.map((r) => r.name)).toEqual(['Tokyo Bento']);
    const fee = (await request(app).get('/api/restaurants?sort=fee')).body.map((r) => r.deliveryFee);
    expect(fee).toEqual([...fee].sort((a, b) => a - b));
  });
});

describe('Order lifecycle', () => {
  let restaurant, menu, orderId;
  beforeAll(async () => {
    restaurant = seed.restaurants[0];
    menu = (await request(app).get(`/api/restaurants/${restaurant._id}/menu`)).body;
  });
  const body = (extra = {}) => ({ restaurantId: String(restaurant._id), items: [{ menuItemId: menu.find((m) => m.isAvailable)._id, quantity: 2, price: 1 }], customerName: 'Ayesha', customerPhone: '0300-1234567', deliveryAddress: 'House 12, Gulberg', paymentMethod: 'cod', ...extra });

  it('computes totals on the server, ignoring client prices', async () => {
    const res = await request(app).post('/api/orders').set(as('customer')).send(body({ idempotencyKey: 'k1', total: 1 }));
    expect(res.status).toBe(201);
    const item = menu.find((m) => m.isAvailable);
    expect(res.body.subtotal).toBe(item.price * 2);
    expect(res.body.total).toBe(res.body.subtotal - res.body.discount + res.body.tax + res.body.deliveryFee);
    orderId = res.body._id;
  });
  it('deduplicates repeated submissions', async () => {
    const again = await request(app).post('/api/orders').set(as('customer')).send(body({ idempotencyKey: 'k1' }));
    expect(again.status).toBe(200);
    expect(again.body._id).toBe(orderId);
  });
  it('blocks unavailable items and non-customers', async () => {
    const unavailable = menu.find((m) => !m.isAvailable);
    expect((await request(app).post('/api/orders').set(as('customer')).send(body({ items: [{ menuItemId: unavailable._id, quantity: 1 }] }))).status).toBe(409);
    expect((await request(app).post('/api/orders').set(as('rider')).send(body())).status).toBe(403);
  });
  it('prevents other restaurants and riders from touching the order', async () => {
    expect((await request(app).patch(`/api/restaurant/orders/${orderId}/status`).set(as('restaurant2')).send({ status: 'confirmed' })).status).toBe(404);
    expect((await request(app).get(`/api/orders/${orderId}`).set(as('rider'))).status).toBe(404);
  });
  it('rejects invalid transitions', async () => {
    const res = await request(app).patch(`/api/restaurant/orders/${orderId}/status`).set(as('restaurant')).send({ status: 'ready_for_pickup' });
    expect(res.status).toBe(409);
  });
  it('runs restaurant -> rider assignment -> delivery', async () => {
    for (const status of ['confirmed', 'preparing', 'ready_for_pickup']) {
      expect((await request(app).patch(`/api/restaurant/orders/${orderId}/status`).set(as('restaurant')).send({ status })).status).toBe(200);
    }
    let order = (await request(app).get(`/api/orders/${orderId}`).set(as('customer'))).body;
    expect(order.orderStatus).toBe('rider_assigned'); // the online demo rider was auto-assigned
    expect(order.riderId.name).toBe('Bilal Ahmed');
    expect((await request(app).patch(`/api/rider/orders/${orderId}/status`).set(as('rider')).send({ status: 'picked_up' })).status).toBe(409); // must accept first
    expect((await request(app).post(`/api/rider/assignments/${orderId}/accept`).set(as('rider'))).status).toBe(200);
    expect((await request(app).patch(`/api/rider/orders/${orderId}/status`).set(as('rider2')).send({ status: 'picked_up' })).status).toBe(404);
    expect((await request(app).post('/api/rider/location').set(as('rider')).send({ lat: 31.52, lng: 74.36 })).status).toBe(200);
    for (const status of ['picked_up', 'on_the_way', 'delivered']) {
      expect((await request(app).patch(`/api/rider/orders/${orderId}/status`).set(as('rider')).send({ status })).status).toBe(200);
    }
    order = (await request(app).get(`/api/orders/${orderId}`).set(as('customer'))).body;
    expect(order.orderStatus).toBe('delivered');
    expect(order.paymentStatus).toBe('paid');
    expect(order.statusHistory.map((h) => h.to)).toEqual(['pending', 'confirmed', 'preparing', 'ready_for_pickup', 'rider_assigned', 'picked_up', 'on_the_way', 'delivered']);
    const notes = (await request(app).get('/api/notifications').set(as('customer'))).body;
    expect(notes.some((n) => n.relatedOrderId === orderId)).toBe(true);
  });
  it('leaves order awaiting a rider when none is online, then assigns when one goes online', async () => {
    await request(app).patch('/api/rider/availability').set(as('rider')).send({ isOnline: false });
    const o = (await request(app).post('/api/orders').set(as('customer')).send(body())).body;
    for (const status of ['confirmed', 'preparing', 'ready_for_pickup']) await request(app).patch(`/api/restaurant/orders/${o._id}/status`).set(as('restaurant')).send({ status });
    expect((await request(app).get(`/api/orders/${o._id}`).set(as('customer'))).body.orderStatus).toBe('ready_for_pickup');
    await request(app).patch('/api/rider/availability').set(as('rider2')).send({ isOnline: true });
    expect((await request(app).get(`/api/orders/${o._id}`).set(as('customer'))).body.riderId.name).toBe('Usman Tariq');
  });
});

describe('Payments and cancellation', () => {
  it('simulates online payment and blocks confirmation until paid', async () => {
    const r = seed.restaurants[1];
    const menu = (await request(app).get(`/api/restaurants/${r._id}/menu`)).body;
    const o = (await request(app).post('/api/orders').set(as('customer')).send({ restaurantId: String(r._id), items: [{ menuItemId: menu[0]._id, quantity: 1 }], customerName: 'Ayesha', customerPhone: '0300-1234567', deliveryAddress: 'House 12, Gulberg', paymentMethod: 'online' })).body;
    const t2 = await login('restaurant2@demo.com');
    expect((await request(app).patch(`/api/restaurant/orders/${o._id}/status`).set({ Authorization: `Bearer ${t2}` }).send({ status: 'confirmed' })).status).toBe(409);
    expect((await request(app).post('/api/payments').set(as('customer')).send({ orderId: o._id, outcome: 'bogus' })).status).toBe(400);
    expect((await request(app).post('/api/payments').set(as('customer')).send({ orderId: o._id, outcome: 'failed' })).body.paymentStatus).toBe('failed');
    expect((await request(app).post('/api/payments').set(as('customer')).send({ orderId: o._id, outcome: 'success' })).body.paymentStatus).toBe('paid');
    expect((await request(app).post('/api/payments').set(as('customer')).send({ orderId: o._id, outcome: 'success' })).status).toBe(409);
    expect((await request(app).patch(`/api/restaurant/orders/${o._id}/status`).set({ Authorization: `Bearer ${t2}` }).send({ status: 'confirmed' })).status).toBe(200);
    expect((await request(app).post(`/api/orders/${o._id}/cancel`).set(as('customer'))).status).toBe(409); // too late to cancel
  });
  it('restaurant dashboard metrics come from stored orders', async () => {
    const d = (await request(app).get('/api/restaurant/dashboard').set(as('restaurant'))).body;
    expect(d.weekly).toHaveLength(7);
    expect(d.weekly.reduce((s, x) => s + x.revenue, 0)).toBeGreaterThan(0);
    expect(d.popularItems.length).toBeGreaterThan(0);
  });
});
