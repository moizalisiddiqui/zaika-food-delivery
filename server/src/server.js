import { corsOrigin } from './config/env.js';
import http from 'http';
import os from 'os';
import { createApp } from './app.js';
import { connectDB } from './config/db.js';
import { initSocket } from './sockets/index.js';
import { seedDatabase } from './seed.js';
import { User } from './models/index.js';

const PORT = process.env.PORT || 5000;
const dbLabel = await connectDB(undefined, { persist: true });
if (!(await User.exists({}))) {
  await seedDatabase();
  console.log('Database was empty - loaded demo data');
}
const server = http.createServer(createApp());
initSocket(server, corsOrigin);
server.listen(PORT, '0.0.0.0', () => {
  console.log(`API + Socket.IO on http://localhost:${PORT} using ${dbLabel}`);
  // Addresses other devices on the same Wi-Fi can open.
  const lan = Object.values(os.networkInterfaces()).flat().filter((i) => i && i.family === 'IPv4' && !i.internal).map((i) => `http://${i.address}:${PORT}`);
  if (lan.length) console.log(`Other devices on the same Wi-Fi: ${lan.join('  or  ')}`);
});

// Stop the embedded database cleanly so its files are not left locked.
for (const sig of ['SIGINT', 'SIGTERM']) process.on(sig, async () => { const { disconnectDB } = await import('./config/db.js'); await disconnectDB().catch(() => {}); process.exit(0); });
