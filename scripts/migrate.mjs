// Usage: npm run migrate  — applies sql/schema.sql (idempotent)
import pg from 'pg';
import fs from 'node:fs';
import path from 'node:path';

const url = new URL(process.env.DATABASE_URL);
url.searchParams.delete('sslmode');
const client = new pg.Client({ connectionString: url.toString(), ssl: { rejectUnauthorized: false } });

await client.connect();
try {
  await client.query(fs.readFileSync(path.join(import.meta.dirname, '../sql/schema.sql'), 'utf8'));
  // Drop the old trading tables only if they hold no data
  for (const t of ['prov_trades', 'prov_positions']) {
    const { rows } = await client.query(`SELECT to_regclass($1) AS r`, [t]);
    if (!rows[0].r) continue;
    const { rows: [{ n }] } = await client.query(`SELECT count(*)::int n FROM ${t}`);
    if (n === 0) { await client.query(`DROP TABLE ${t}`); console.log(`dropped empty ${t}`); }
    else console.log(`kept ${t} (${n} rows)`);
  }
  console.log('schema applied');
} catch (e) {
  console.error(e);
  process.exitCode = 1;
} finally {
  await client.end();
}
