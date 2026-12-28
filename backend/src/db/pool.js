import pg from 'pg';
import { config } from '../config.js';

// By default pg returns BIGINT (type id 20) as a string. Our amounts are far
// below Number.MAX_SAFE_INTEGER, so it is safe to read them as numbers.
pg.types.setTypeParser(20, Number);

export const pool = new pg.Pool({ connectionString: config.databaseUrl });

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
