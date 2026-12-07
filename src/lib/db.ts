import { PrismaClient } from '../generated/prisma/client';
import { PrismaPg } from '@prisma/adapter-pg';
import pg from 'pg';

const globalForDb = globalThis as unknown as {
  prisma?: PrismaClient;
  pool?: pg.Pool;
};

function createPool(): pg.Pool {
  const connectionString = process.env.DATABASE_URL;
  if (!connectionString) {
    throw new Error('DATABASE_URL environment variable is not configured.');
  }
  return new pg.Pool({
    connectionString,
    ssl: { rejectUnauthorized: false },
    max: 3,
    idleTimeoutMillis: 10000,
    connectionTimeoutMillis: 10000,
  });
}

function getClient(): { pool: pg.Pool; prisma: PrismaClient } {
  // In local dev, reuse singleton across HMR reloads.
  // In Cloudflare Workers / serverless production, avoid cross-request I/O socket reuse.
  if (process.env.NODE_ENV !== 'production') {
    if (!globalForDb.pool) globalForDb.pool = createPool();
    if (!globalForDb.prisma) {
      globalForDb.prisma = new PrismaClient({ adapter: new PrismaPg(globalForDb.pool) });
    }
    return { pool: globalForDb.pool, prisma: globalForDb.prisma };
  }

  const p = createPool();
  return { pool: p, prisma: new PrismaClient({ adapter: new PrismaPg(p) }) };
}

export const pool = new Proxy({} as pg.Pool, {
  get(_target, prop) {
    const { pool: p } = getClient();
    const val = (p as any)[prop];
    return typeof val === 'function' ? val.bind(p) : val;
  },
});

export const prisma = new Proxy({} as PrismaClient, {
  get(_target, prop) {
    const { prisma: client } = getClient();
    const val = (client as any)[prop];
    return typeof val === 'function' ? val.bind(client) : val;
  },
});
