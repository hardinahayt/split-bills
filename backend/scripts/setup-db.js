import { pool } from '../src/db/pool.js';
import { DEMO_PASSWORD, setupDatabase } from '../src/db/setup.js';

// This is what "npm run db:setup" runs.
await setupDatabase();
// Close the connections, otherwise the script would keep waiting and never finish.
await pool.end();
console.log(`Tables and demo users are ready. Password for all of them: ${DEMO_PASSWORD}`);
