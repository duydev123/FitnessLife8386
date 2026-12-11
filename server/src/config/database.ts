import { Pool, type PoolClient, type PoolConfig } from 'pg';
import { env } from './env.js';

const poolConfig: PoolConfig = env.DATABASE_URL?.trim()
  ? { connectionString: env.DATABASE_URL.trim() }
  : {
    host: env.PGHOST,
    port: env.PGPORT,
    database: env.PGDATABASE,
    user: env.PGUSER,
    password: env.PGPASSWORD,
  };

export const dbPool = new Pool({
  ...poolConfig,
  max: 20,
  idleTimeoutMillis: 30_000,
  connectionTimeoutMillis: 5_000,
});

export const authPool = env.AUTH_DATABASE_URL?.trim()
  ? new Pool({
    connectionString: env.AUTH_DATABASE_URL.trim(),
    max: 10,
    idleTimeoutMillis: 30_000,
    connectionTimeoutMillis: 5_000,
  })
  : dbPool;

const hasDedicatedHqPg = Boolean(
  env.HQ_PGHOST?.trim() ||
  env.HQ_PGPORT !== undefined ||
  env.HQ_PGDATABASE?.trim() ||
  env.HQ_PGUSER?.trim() ||
  env.HQ_PGPASSWORD !== undefined,
);

const unconfiguredHqPool = new Proxy({} as Pool, {
  get(_target, prop) {
    if (prop === 'query' || prop === 'connect') {
      return () =>
        Promise.reject(
          new Error('HQ_DATABASE_URL or HQ_PG* must be configured for Headquarters operations'),
        );
    }
    if (prop === 'end') {
      return () => Promise.resolve();
    }
    return undefined;
  },
});

/**
 * Dedicated Headquarters pool (`fitnesslife_hq` role, SEC-01 & UIDEC-06).
 * Fails closed when neither `HQ_DATABASE_URL` nor `HQ_PG*` is configured
 * instead of silently falling back to `app_runtime_user`.
 */
export const hqPool: Pool = env.HQ_DATABASE_URL?.trim()
  ? new Pool({
    connectionString: env.HQ_DATABASE_URL.trim(),
    max: 10,
    idleTimeoutMillis: 30_000,
    connectionTimeoutMillis: 5_000,
  })
  : hasDedicatedHqPg
    ? new Pool({
      host: env.HQ_PGHOST?.trim() || env.PGHOST,
      port: env.HQ_PGPORT ?? env.PGPORT,
      database: env.HQ_PGDATABASE?.trim() || env.PGDATABASE,
      user: env.HQ_PGUSER?.trim() || env.PGUSER,
      password: env.HQ_PGPASSWORD ?? env.PGPASSWORD,
      max: 10,
      idleTimeoutMillis: 30_000,
      connectionTimeoutMillis: 5_000,
    })
    : unconfiguredHqPool;

async function runInTransaction<T>(
  pool: Pool,
  fn: (client: PoolClient) => Promise<T>,
): Promise<T> {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    const result = await fn(client);
    await client.query('COMMIT');
    return result;
  } catch (error) {
    await client.query('ROLLBACK');
    throw error;
  } finally {
    client.release();
  }
}

export async function withTransaction<T>(fn: (client: PoolClient) => Promise<T>): Promise<T> {
  return runInTransaction(dbPool, fn);
}

export async function withAuthTransaction<T>(fn: (client: PoolClient) => Promise<T>): Promise<T> {
  return runInTransaction(authPool, fn);
}

export async function withHqTransaction<T>(fn: (client: PoolClient) => Promise<T>): Promise<T> {
  return runInTransaction(hqPool, fn);
}

export async function checkDatabaseHealth(): Promise<{ connected: boolean; latencyMs?: number }> {
  const start = Date.now();
  try {
    await dbPool.query('SELECT 1');
    return { connected: true, latencyMs: Date.now() - start };
  } catch {
    return { connected: false };
  }
}

export async function closeDatabasePool(): Promise<void> {
  if (authPool !== dbPool) {
    await authPool.end();
  }
  if (hqPool !== dbPool && hqPool !== authPool) {
    await hqPool.end();
  }
  await dbPool.end();
}
