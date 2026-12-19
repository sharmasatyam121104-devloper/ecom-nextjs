import dns from "node:dns";
import mongoose from "mongoose";

// Some Windows setups break Node's internal DNS resolver (ECONNREFUSED for
// SRV/A lookups) even though the system resolver works fine — DNS_SERVERS
// pins resolvers that actually answer, e.g. "8.8.8.8,1.1.1.1".
const dnsServers = (process.env.DNS_SERVERS ?? "")
  .split(",")
  .map((server) => server.trim())
  .filter(Boolean);
if (dnsServers.length > 0) dns.setServers(dnsServers);

declare global {
  // eslint-disable-next-line no-var
  var __mongooseCache:
    | { conn: typeof mongoose | null; promise: Promise<typeof mongoose> | null }
    | undefined;
}

const cache = global.__mongooseCache ?? { conn: null, promise: null };
if (!global.__mongooseCache) global.__mongooseCache = cache;

export async function connectDB(): Promise<typeof mongoose> {
  if (cache.conn) return cache.conn;

  if (!cache.promise) {
    const { DB_URL, DB_NAME } = process.env;
    if (!DB_URL) throw new Error("DB_URL environment variable is not set");
    cache.promise = mongoose.connect(`${DB_URL}/${DB_NAME ?? "ecom"}`, {
      bufferCommands: false,
      maxPoolSize: 10,
    });
  }

  try {
    cache.conn = await cache.promise;
  } catch (error) {
    cache.promise = null;
    throw error;
  }

  return cache.conn;
}