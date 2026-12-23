import pg, { Pool, PoolClient } from 'pg';

// NUMERIC -> number, BIGINT -> number
pg.types.setTypeParser(1700, (v) => parseFloat(v));
pg.types.setTypeParser(20, (v) => parseInt(v, 10));
// DATE -> keep "YYYY-MM-DD" string (avoid timezone shift)
pg.types.setTypeParser(1082, (v) => v);

const g = globalThis as unknown as { _provPool?: Pool };

function getPool(): Pool {
  if (!g._provPool) {
    if (!process.env.DATABASE_URL) {
      throw new Error('DATABASE_URL is not set. Add it to the environment variables (Vercel: Settings → Environment Variables, then redeploy).');
    }
    const url = new URL(process.env.DATABASE_URL);
    // Aiven uses its own CA; handle TLS here instead of via sslmode in the URL
    url.searchParams.delete('sslmode');
    g._provPool = new Pool({
      connectionString: url.toString(),
      ssl: { rejectUnauthorized: false },
      max: 5,
      idleTimeoutMillis: 10_000,
    });
  }
  return g._provPool;
}

export async function q<T = any>(text: string, params: unknown[] = []): Promise<T[]> {
  const res = await getPool().query(text, params);
  return res.rows as T[];
}

export async function tx<T>(fn: (c: PoolClient) => Promise<T>): Promise<T> {
  const client = await getPool().connect();
  try {
    await client.query('BEGIN');
    const out = await fn(client);
    await client.query('COMMIT');
    return out;
  } catch (e) {
    await client.query('ROLLBACK');
    throw e;
  } finally {
    client.release();
  }
}
