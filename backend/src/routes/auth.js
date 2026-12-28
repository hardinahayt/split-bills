import { Router } from 'express';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { config } from '../config.js';
import { pool } from '../db/pool.js';
import { HttpError } from '../lib/httpError.js';
import { parseText } from '../lib/validation.js';

export const authRouter = Router();

authRouter.post('/login', async (req, res) => {
  const email = parseText(req.body?.email, 'Email', 200).toLowerCase();
  const password = parseText(req.body?.password, 'Password', 200);

  // $1 is filled in safely by the database driver, so nobody can sneak SQL into the email field.
  const { rows } = await pool.query('SELECT * FROM users WHERE email = $1', [email]);
  const user = rows[0];

  // Same message for both cases, so we don't reveal which emails exist.
  if (!user || !(await bcrypt.compare(password, user.password_hash))) {
    throw new HttpError(401, 'Wrong email or password.');
  }

  // The token proves who the user is on every later request. It stops working after 8 hours.
  const token = jwt.sign({ sub: user.id }, config.jwtSecret, { expiresIn: '8h' });
  res.json({ token, user: { id: user.id, name: user.name, email: user.email } });
});
