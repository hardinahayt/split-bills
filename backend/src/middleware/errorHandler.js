import { HttpError } from '../lib/httpError.js';

// Runs when no route matches the address.
export function notFound(req, res) {
  res.status(404).json({ error: 'Not found.' });
}

// Express knows this is an error handler because it takes four arguments.
export function errorHandler(error, req, res, next) {
  // Errors we threw ourselves, for example "Group not found."
  if (error instanceof HttpError) {
    return res.status(error.status).json({ error: error.message });
  }
  if (error.type === 'entity.parse.failed') {
    return res.status(400).json({ error: 'The request body is not valid JSON.' });
  }
  // Other bad requests that Express itself rejects, like a body that is too large.
  if (error.status >= 400 && error.status < 500) {
    return res.status(error.status).json({ error: 'The request is not valid.' });
  }
  // Anything else is a bug or an outage: log it, but do not leak the details.
  console.error(error);
  res.status(500).json({ error: 'Something went wrong. Please try again.' });
}
