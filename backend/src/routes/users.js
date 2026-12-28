import { Router } from 'express';
import { pool } from '../db/pool.js';

export const usersRouter = Router();

// Used by the "Create group" form to pick members.
usersRouter.get('/', async (req, res) => {
  const { rows } = await pool.query('SELECT id, name FROM users ORDER BY name');
  res.json(rows);
});
