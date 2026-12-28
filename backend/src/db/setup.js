import { readFile } from 'node:fs/promises';
import bcrypt from 'bcryptjs';
import { pool } from './pool.js';

export const DEMO_PASSWORD = 'demo1234';

// Fixed ids, so the demo users are the same on every machine.
const DEMO_USERS = [
  { id: 'a0000000-0000-4000-8000-000000000001', name: 'Amit', email: 'amit@example.com' },
  { id: 'a0000000-0000-4000-8000-000000000002', name: 'Riya', email: 'riya@example.com' },
  { id: 'a0000000-0000-4000-8000-000000000003', name: 'Karan', email: 'karan@example.com' },
];

// Safe to run more than once.
export async function setupDatabase() {
  const schema = await readFile(new URL('./schema.sql', import.meta.url), 'utf8');
  await pool.query(schema);

  // We never save the real password, only its hash. 10 is how slow the hashing is,
  // which makes guessing passwords slow too.
  const passwordHash = await bcrypt.hash(DEMO_PASSWORD, 10);
  for (const user of DEMO_USERS) {
    await pool.query(
      `INSERT INTO users (id, name, email, password_hash)
       VALUES ($1, $2, $3, $4)
       ON CONFLICT DO NOTHING`,
      [user.id, user.name, user.email, passwordHash],
    );
  }
}
