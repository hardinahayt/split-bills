// Runs the real API against a real database (TEST_DATABASE_URL in .env).
import { after, before, test } from 'node:test';
import assert from 'node:assert/strict';

if (!process.env.TEST_DATABASE_URL) throw new Error('Set TEST_DATABASE_URL in .env to run the API tests.');
process.env.DATABASE_URL = process.env.TEST_DATABASE_URL;

// Imported after DATABASE_URL is changed, so the tests never touch the real data.
const { app } = await import('../src/app.js');
const { pool } = await import('../src/db/pool.js');
const { setupDatabase } = await import('../src/db/setup.js');

let server;
let baseUrl;
let amit;
let riya;
let karan;

async function call(method, path, { token, body } = {}) {
  const response = await fetch(baseUrl + path, {
    method,
    headers: { 'Content-Type': 'application/json', ...(token && { Authorization: `Bearer ${token}` }) },
    body: typeof body === 'string' ? body : JSON.stringify(body),
  });
  return { status: response.status, data: await response.json() };
}

async function logIn(email) {
  const { data } = await call('POST', '/auth/login', { body: { email, password: 'demo1234' } });
  return { token: data.token, id: data.user.id };
}

async function createGroup(members) {
  const { data } = await call('POST', '/groups', {
    token: amit.token,
    body: { name: 'Goa Trip', memberIds: members.map((member) => member.id) },
  });
  return data;
}

const balancesOf = (group) => Object.fromEntries(group.members.map((m) => [m.name, m.balance]));

before(async () => {
  await setupDatabase();
  server = app.listen(0);
  await new Promise((resolve) => server.once('listening', resolve));
  baseUrl = `http://localhost:${server.address().port}`;
  [amit, riya, karan] = await Promise.all(
    ['amit@example.com', 'riya@example.com', 'karan@example.com'].map(logIn),
  );
});

after(async () => {
  server.close();
  await pool.end();
});

test('rejects a wrong password and a missing or bad token', async () => {
  const wrong = await call('POST', '/auth/login', { body: { email: 'amit@example.com', password: 'nope' } });
  assert.equal(wrong.status, 401);
  assert.equal((await call('GET', '/groups')).status, 401);
  assert.equal((await call('GET', '/groups', { token: 'nonsense' })).status, 401);
});

test('creator is always a member, and only members see the group', async () => {
  const group = await createGroup([riya, riya]);
  assert.deepEqual(group.members.map((m) => m.name), ['Amit', 'Riya']);

  const idsFor = async (user) => (await call('GET', '/groups', { token: user.token })).data.map((g) => g.id);
  assert.ok((await idsFor(riya)).includes(group.id));
  assert.ok(!(await idsFor(karan)).includes(group.id));
});

test('rejects invalid groups', async () => {
  const post = (body) => call('POST', '/groups', { token: amit.token, body });
  assert.equal((await post({ name: 'Alone', memberIds: [amit.id] })).status, 400);
  assert.equal((await post({ name: '  ', memberIds: [riya.id] })).status, 400);
  assert.equal((await post({ name: 'Trip' })).status, 400);
  assert.equal((await post({ name: 'Trip', memberIds: ['not-an-id'] })).status, 400);
  assert.equal((await post({ name: 'Trip', memberIds: ['a0000000-0000-4000-8000-00000000ffff'] })).status, 400);
  assert.equal((await post('{ broken json')).status, 400);
  assert.equal((await post({ name: 'Tr\0ip', memberIds: [riya.id] })).status, 400);
  assert.equal((await post({ name: 'x'.repeat(200_000), memberIds: [riya.id] })).status, 413);
  assert.equal((await call('GET', '/groups/%E0', { token: amit.token })).status, 400);
  assert.equal((await post(undefined)).status, 400);
});

test('returns 403 to non-members and 404 for an unknown group', async () => {
  const group = await createGroup([riya]);
  const expense = { description: 'Dinner', amount: 90000, paidBy: karan.id };
  const payment = { from: riya.id, to: amit.id, amount: 100 };
  assert.equal((await call('GET', `/groups/${group.id}`, { token: karan.token })).status, 403);
  assert.equal((await call('POST', `/groups/${group.id}/expenses`, { token: karan.token, body: expense })).status, 403);
  assert.equal((await call('POST', `/groups/${group.id}/settlements`, { token: karan.token, body: payment })).status, 403);
  assert.equal((await call('GET', '/groups/a0000000-0000-4000-8000-00000000ffff', { token: amit.token })).status, 404);
});

test('splits an expense, lists newest first and calculates balances', async () => {
  const group = await createGroup([riya, karan]);
  const path = `/groups/${group.id}`;
  const add = (body) => call('POST', `${path}/expenses`, { token: riya.token, body });

  const taxi = await add({ description: 'Taxi', amount: 10000, paidBy: amit.id });
  assert.equal(taxi.status, 201);
  assert.deepEqual(taxi.data.shares.map((s) => s.amount), [3334, 3333, 3333]);
  await add({ description: 'Dinner', amount: 90000, paidBy: riya.id });

  const { data } = await call('GET', path, { token: karan.token });
  assert.deepEqual(data.expenses.map((e) => e.description), ['Dinner', 'Taxi']);
  assert.deepEqual(balancesOf(data), { Amit: -23334, Karan: -33333, Riya: 56667 });

  const { data: groups } = await call('GET', '/groups', { token: riya.token });
  assert.equal(groups.find((g) => g.id === group.id).balance, 56667);
});

test('rejects invalid expenses and accepts the limits', async () => {
  const group = await createGroup([riya]);
  const add = (changes) =>
    call('POST', `/groups/${group.id}/expenses`, {
      token: amit.token,
      body: { description: 'Dinner', amount: 90000, paidBy: amit.id, ...changes },
    });

  for (const amount of [99, 10_000_001, 0, -500, 100.5, '90000', null]) {
    assert.equal((await add({ amount })).status, 400, `amount ${amount} should be rejected`);
  }
  assert.equal((await add({ paidBy: karan.id })).status, 400);
  assert.equal((await add({ description: '' })).status, 400);
  assert.equal((await add({ amount: 100 })).status, 201);
  assert.equal((await add({ amount: 10_000_000 })).status, 201);
});

test('settling up updates balances and cannot pay more than is owed', async () => {
  const group = await createGroup([riya]);
  const path = `/groups/${group.id}`;
  const settle = (body) => call('POST', `${path}/settlements`, { token: riya.token, body });
  await call('POST', `${path}/expenses`, {
    token: amit.token,
    body: { description: 'Hotel', amount: 60000, paidBy: amit.id },
  });

  const { data: before } = await call('GET', path, { token: riya.token });
  assert.deepEqual(before.suggestedPayments, [{ from: riya.id, to: amit.id, amount: 30000 }]);

  assert.equal((await settle({ from: riya.id, to: amit.id, amount: 30001 })).status, 400);
  assert.equal((await settle({ from: amit.id, to: riya.id, amount: 100 })).status, 400);
  assert.equal((await settle({ from: riya.id, to: riya.id, amount: 100 })).status, 400);

  // Two identical payments at the same time: only one may be saved.
  const full = { from: riya.id, to: amit.id, amount: 30000 };
  const results = await Promise.all([settle(full), settle(full)]);
  assert.deepEqual(results.map((r) => r.status).sort(), [201, 400]);

  const { data: afterwards } = await call('GET', path, { token: riya.token });
  assert.deepEqual(balancesOf(afterwards), { Amit: 0, Riya: 0 });
  assert.deepEqual(afterwards.suggestedPayments, []);
});
