import jwt from 'jsonwebtoken';
import { config } from '../config.js';
import { HttpError } from '../lib/httpError.js';

// Reads "Authorization: Bearer <token>" and puts the user's id on req.userId.
export function requireAuth(req, res, next) {
  const [scheme, token] = (req.headers.authorization ?? '').split(' ');
  if (scheme !== 'Bearer' || !token) {
    throw new HttpError(401, 'Please log in.');
  }

  // verify() throws if the token was changed, is expired or was signed with another secret.
  // "sub" is the user id we put in the token at login.
  try {
    req.userId = jwt.verify(token, config.jwtSecret, { algorithms: ['HS256'] }).sub;
  } catch {
    throw new HttpError(401, 'Your session has expired. Please log in again.');
  }
  next();
}
