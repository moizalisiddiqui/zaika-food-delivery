import fs from 'fs';
import mongoose from 'mongoose';
import { fileURLToPath } from 'url';
// Reuse one cached mongod binary under server/node_modules regardless of how the server is launched.
process.env.MONGOMS_DOWNLOAD_DIR ||= fileURLToPath(new URL('../../node_modules/.cache/mongodb-memory-server', import.meta.url));
/** Where the built-in local database keeps its files (git-ignored). Override with LOCAL_DB_PATH. */
export const LOCAL_DB_PATH = process.env.LOCAL_DB_PATH || fileURLToPath(new URL('../../data/db', import.meta.url));
let embedded;

/**
 * Connects to MongoDB:
 *  - MONGODB_URI set           -> that server (local MongoDB install or Atlas)
 *  - otherwise, persist=true   -> built-in local MongoDB saving to server/data/db (survives restarts)
 *  - otherwise                 -> throw-away in-memory MongoDB (used by tests)
 * Returns a short label describing which one is in use.
 */
export async function connectDB(uri = process.env.MONGODB_URI, { persist = false } = {}) {
  let label = 'MongoDB at MONGODB_URI';
  if (!uri) {
    const { MongoMemoryServer } = await import('mongodb-memory-server');
    if (persist) fs.mkdirSync(LOCAL_DB_PATH, { recursive: true });
    embedded = await MongoMemoryServer.create(persist ? { instance: { dbPath: LOCAL_DB_PATH, storageEngine: 'wiredTiger' } } : {});
    uri = embedded.getUri('food_delivery');
    label = persist ? `local database (${LOCAL_DB_PATH})` : 'in-memory database';
  }
  await mongoose.connect(uri);
  return label;
}
export async function disconnectDB() {
  await mongoose.disconnect();
  if (embedded) await embedded.stop({ doCleanup: false }); // never delete the local data folder
}
