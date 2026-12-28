import { pool } from '../src/db/pool.js';
import { DEMO_PASSWORD, setupDatabase } from '../src/db/setup.js';

await setupDatabase();
await pool.end();
console.log(`Tables and demo users are ready. Password for all of them: ${DEMO_PASSWORD}`);
