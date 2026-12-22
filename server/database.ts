import { Pool } from 'pg';

const runtime = globalThis as typeof globalThis & { traineticPool?: Pool };

export function database() {
  if (runtime.traineticPool) return runtime.traineticPool;
  const connectionString = process.env.TRAINETIC_DATABASE_URL;
  if (!connectionString) throw new Error('Missing TRAINETIC_DATABASE_URL');
  const url = new URL(connectionString);
  const local = ['localhost', '127.0.0.1'].includes(url.hostname) && !process.env.VERCEL;
  if (!['postgres:', 'postgresql:'].includes(url.protocol) || url.search) {
    throw new Error('Use a PostgreSQL URL without query parameters. TLS is configured separately.');
  }
  const pool = new Pool({
    connectionString,
    ssl: local ? false : { rejectUnauthorized: true, ca: process.env.TRAINETIC_DATABASE_CA?.replaceAll('\\n', '\n') },
    max: local ? 1 : 3,
    connectionTimeoutMillis: 10000,
    idleTimeoutMillis: 10000,
    allowExitOnIdle: true,
    // Requires a direct connection or session pooler. Never place auth tables in public.
    onConnect: async client => { await client.query('SET search_path TO trainetic'); },
  });
  pool.on('error', () => console.error('Trainetic lost an idle database connection.'));
  runtime.traineticPool = pool;
  return pool;
}
