import pg from 'pg';
import { config } from '../config.js';

// By default pg returns BIGINT (type id 20) as a string. Our amounts are far
// below Number.MAX_SAFE_INTEGER, so it is safe to read them as numbers.
pg.types.setTypeParser(20, Number);

// A pool keeps a few database connections open and reuses them, because opening a
// new one for every request is slow.
export const pool = new pg.Pool({ connectionString: config.databaseUrl });

// If PostgreSQL restarts, open connections emit an error, and Node stops the whole
// process when nobody listens for it. The pool opens new connections by itself.
const logError = (error) => console.error('Database connection lost:', error.message);
pool.on('error', logError);
pool.on('connect', (client) => client.on('error', logError));

// Runs `work` inside one transaction: either every query is saved or none is.
export async function withTransaction(work) {
  // All queries of one transaction must use the same connection.
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    const result = await work(client);
    await client.query('COMMIT');
    return result;
  } catch (error) {
    // Something failed, so undo everything since BEGIN.
    await client.query('ROLLBACK');
    throw error;
  } finally {
    // Always give the connection back, or the pool runs out of them.
    client.release();
  }
}
