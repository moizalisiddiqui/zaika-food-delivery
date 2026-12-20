import 'dotenv/config';
import crypto from 'crypto';
import fs from 'fs';
import { fileURLToPath } from 'url';

export const isProd = process.env.NODE_ENV === 'production';
if (isProd) {
  // Fail fast with a clear message instead of starting a broken deployment.
  for (const k of ['MONGODB_URI', 'JWT_SECRET']) if (!process.env[k]) { console.error(`[fatal] ${k} must be set in production`); process.exit(1); }
}
if (!process.env.JWT_SECRET) {
  // Local use: create a random secret once and keep it next to the local database (git-ignored).
  const file = fileURLToPath(new URL('../../data/jwt-secret', import.meta.url));
  try {
    if (!fs.existsSync(file)) { fs.mkdirSync(fileURLToPath(new URL('../../data', import.meta.url)), { recursive: true }); fs.writeFileSync(file, crypto.randomBytes(48).toString('hex')); }
    process.env.JWT_SECRET = fs.readFileSync(file, 'utf8').trim();
  } catch {
    process.env.JWT_SECRET = crypto.randomBytes(48).toString('hex'); // read-only folder: sessions last until restart
  }
}

/**
 * Allowed browser origins, from CLIENT_URL (comma-separated, e.g. "https://zaika.vercel.app,http://localhost:5173").
 * Unset or "*" allows any origin, handy for LAN demos; safe here because auth uses a Bearer token, not cookies.
 * Entries like "https://*.vercel.app" match Vercel preview URLs.
 */
const list = (process.env.CLIENT_URL || '*').split(',').map((s) => s.trim().replace(/\/$/, '')).filter(Boolean);
export const corsOrigin = list.includes('*') ? true : (origin, cb) => {
  const ok = !origin || list.some((o) => (o.includes('*') ? new RegExp(`^${o.replace(/[.]/g, '\\.').replace('*', '[^.]+')}$`).test(origin) : o === origin));
  cb(ok ? null : new Error('Origin not allowed by CORS'), ok);
};
