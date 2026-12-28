import pg from 'pg';
import { config } from '../config.js';

// By default pg returns BIGINT (type id 20) as a string. Our amounts are far
// below Number.MAX_SAFE_INTEGER, so it is safe to read them as numbers.
pg.types.setTypeParser(20, Number);

export const pool = new pg.Pool({ connectionString: config.databaseUrl });

// If PostgreSQL restarts, open connections emit an error, and Node stops the whole
// process when nobody listens for it. The pool opens new connections by itself.
const logError = (error) => console.error('Database connection lost:', error.message);
pool.on('error', logError);
pool.on('connect', (client) => client.on('error', logError));

// Runs `work` inside one transaction: either every query is saved or none is.
export async function withTransaction(work) {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    const result = await work(client);
    await client.query('COMMIT');
    return result;
  } catch (error) {
    await client.query('ROLLBACK');
    throw error;
  } finally {
    client.release();
  }
}
