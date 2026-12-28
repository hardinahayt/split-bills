// Checks on request input. Each function returns the clean value or throws a 400.
import { HttpError } from './httpError.js';

// What an id looks like. Checking it here gives a clear message instead of a database error.
const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

const MIN_EXPENSE = 100; // ₹1
const MAX_EXPENSE = 10_000_000; // ₹1,00,000

// For names, descriptions, email and password: must be text, not empty and not too long.
export function parseText(value, field, maxLength) {
  if (typeof value !== 'string' || value.trim() === '') {
    throw new HttpError(400, `${field} is required.`);
  }
  const text = value.trim();
  // PostgreSQL cannot store this character.
  if (text.includes('\0')) {
    throw new HttpError(400, `${field} contains an invalid character.`);
  }
  if (text.length > maxLength) {
    throw new HttpError(400, `${field} must be ${maxLength} characters or fewer.`);
  }
  return text;
}

export function parseId(value, field) {
  if (typeof value !== 'string' || !UUID_PATTERN.test(value)) {
    throw new HttpError(400, `${field} is not a valid id.`);
  }
  return value.toLowerCase();
}

// For the list of members when a group is created.
export function parseIdList(value, field) {
  if (!Array.isArray(value)) {
    throw new HttpError(400, `${field} must be a list of user ids.`);
  }
  return value.map((id) => parseId(id, `Each entry in ${field}`));
}

// Only whole numbers are allowed, so 100.5 and "90000" (text) are both rejected.
export function parseExpenseAmount(value) {
  if (!Number.isInteger(value)) {
    throw new HttpError(400, 'Amount must be a whole number of paise.');
  }
  if (value < MIN_EXPENSE || value > MAX_EXPENSE) {
    throw new HttpError(400, 'Amount must be between ₹1 and ₹1,00,000.');
  }
  return value;
}

// No ₹1 minimum here, because the last bit of a debt can be just a few paise.
export function parseSettlementAmount(value) {
  if (!Number.isSafeInteger(value) || value < 1) {
    throw new HttpError(400, 'Amount must be a whole number of paise, 1 or more.');
  }
  return value;
}
