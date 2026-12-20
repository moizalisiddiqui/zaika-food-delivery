import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import rateLimit from 'express-rate-limit';
import authRoutes from './routes/auth.js';
import profileRoutes from './routes/profile.js';
import restaurantRoutes from './routes/restaurants.js';
import orderRoutes from './routes/orders.js';
import paymentRoutes from './routes/payments.js';
import notificationRoutes from './routes/notifications.js';
import managerRoutes from './routes/restaurantManager.js';
import riderRoutes from './routes/rider.js';
import { errorHandler } from './middleware/auth.js';
import { corsOrigin } from './config/env.js';

export function createApp() {
  const app = express();
  app.set('trust proxy', 1); // behind Render/other proxies: correct client IPs for rate limiting
  app.use(helmet({
    // Allow the bundled website's food photos, Google Fonts/Maps and same-origin sockets; no forced HTTPS so LAN demos over http work.
    contentSecurityPolicy: { directives: {
      'img-src': ["'self'", 'data:', 'https:'], 'frame-src': ['https://www.google.com'], 'connect-src': ["'self'", 'ws:', 'wss:'], 'upgrade-insecure-requests': null,
    } },
    strictTransportSecurity: false,
  }));
  app.use(cors({ origin: corsOrigin }));
  app.use(express.json({ limit: '100kb' }));
  app.use('/api', rateLimit({ windowMs: 60_000, limit: 600 }));
  app.use('/api/auth', rateLimit({ windowMs: 15 * 60_000, limit: 50, skip: () => process.env.NODE_ENV === 'test' }), authRoutes);
  app.get('/api/health', (_req, res) => res.json({ ok: true, paymentMode: process.env.PAYMENT_MODE || 'simulation' }));
  app.use('/api/profile', profileRoutes);
  app.use('/api/restaurants', restaurantRoutes);
  app.use('/api/orders', orderRoutes);
  app.use('/api/payments', paymentRoutes);
  app.use('/api/notifications', notificationRoutes);
  app.use('/api/restaurant', managerRoutes);
  app.use('/api/rider', riderRoutes);
  app.use('/api', (_req, res) => res.status(404).json({ error: 'Endpoint not found' }));
  // Serve the built website (client/dist) from the same server when present: one address for everything.
  const dist = process.env.CLIENT_DIST || fileURLToPath(new URL('../../client/dist', import.meta.url));
  if (fs.existsSync(path.join(dist, 'index.html'))) {
    app.use(express.static(dist, { index: false, maxAge: '1h' }));
    app.get(/^(?!\/api|\/socket\.io).*/, (_req, res) => res.sendFile(path.join(dist, 'index.html')));
  } else {
    app.get('/', (_req, res) => res.json({ name: 'Zaika API', health: '/api/health' }));
  }
  app.use(errorHandler);
  return app;
}
