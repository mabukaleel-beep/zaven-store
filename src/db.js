// One small interface over two drivers: a real PostgreSQL server when DATABASE_URL
// is set, or an embedded PostgreSQL (PGlite) for running locally with no install.
import { readFile, mkdir } from 'node:fs/promises';
import { config } from './config.js';

let driver;

async function connect() {
  if (config.databaseUrl) {
    const { default: pg } = await import('pg');
    const pool = new pg.Pool({ connectionString: config.databaseUrl, max: 10 });
    pool.on('error', (err) => console.error('Idle database connection failed:', err.message));
    return {
      query: (sql, params) => pool.query(sql, params),
      exec: (sql) => pool.query(sql),
      async tx(fn) {
        const client = await pool.connect();
        try {
          await client.query('BEGIN');
          const result = await fn((sql, params) => client.query(sql, params).then((r) => r.rows));
          await client.query('COMMIT');
          return result;
        } catch (err) {
          await client.query('ROLLBACK');
          throw err;
        } finally {
          client.release();
        }
      },
      close: () => pool.end(),
    };
  }
  const { PGlite } = await import('@electric-sql/pglite');
  if (!config.dataDir.startsWith('memory://')) await mkdir(config.dataDir, { recursive: true });
  const lite = await PGlite.create(config.dataDir);
  return {
    query: (sql, params) => lite.query(sql, params),
    exec: (sql) => lite.exec(sql),
    tx: (fn) => lite.transaction((t) => fn((sql, params) => t.query(sql, params).then((r) => r.rows))),
    close: () => lite.close(),
  };
}

export async function initDb() {
  driver = await connect();
  await driver.exec(await readFile(new URL('./schema.sql', import.meta.url), 'utf8'));
}

export const query = async (sql, params = []) => (await driver.query(sql, params)).rows;
export const one = async (sql, params) => (await query(sql, params))[0] ?? null;
export const tx = (fn) => driver.tx(fn);
export const closeDb = () => driver.close();
