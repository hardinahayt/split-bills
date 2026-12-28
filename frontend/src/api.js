// Everything that talks to the backend is in this file.
//
// The session is the token and the user. It is kept in localStorage, so a page
// refresh does not log you out.
const SESSION_KEY = 'split-bills-session';

export function loadSession() {
  return JSON.parse(localStorage.getItem(SESSION_KEY));
}

export function saveSession(session) {
  localStorage.setItem(SESSION_KEY, JSON.stringify(session));
}

export function clearSession() {
  localStorage.removeItem(SESSION_KEY);
}

// Every call goes through here, so the token and the error handling are written only once.
async function request(method, path, body) {
  const token = loadSession()?.token;
  const headers = { 'Content-Type': 'application/json' };
  if (token) headers.Authorization = `Bearer ${token}`;

  let response;
  try {
    // fetch only throws when the server cannot be reached. A 400 or 500 is handled below.
    response = await fetch(`/api${path}`, { method, headers, body: JSON.stringify(body) });
  } catch {
    throw new Error('Could not reach the server. Check your connection and try again.');
  }

  // If the backend is down, the proxy answers with something that isn't JSON.
  const data = await response.json().catch(() => null);
  if (response.ok && data) return data;

  // The token has expired. App listens for this and goes back to the login page.
  if (response.status === 401 && token) window.dispatchEvent(new Event('session-expired'));
  throw new Error(data?.error ?? 'The server is not responding. Please try again.');
}

// One line for each thing the app can ask the backend.
export const api = {
  logIn: (email, password) => request('POST', '/auth/login', { email, password }),
  getUsers: () => request('GET', '/users'),
  getGroups: () => request('GET', '/groups'),
  createGroup: (group) => request('POST', '/groups', group),
  getGroup: (id) => request('GET', `/groups/${id}`),
  addExpense: (groupId, expense) => request('POST', `/groups/${groupId}/expenses`, expense),
  addSettlement: (groupId, payment) => request('POST', `/groups/${groupId}/settlements`, payment),
};
