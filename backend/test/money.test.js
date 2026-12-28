import { test } from 'node:test';
import assert from 'node:assert/strict';
import { calculateBalances, splitEqually, suggestPayments } from '../src/lib/money.js';

const sum = (numbers) => numbers.reduce((total, n) => total + n, 0);
const expense = (paidBy, amount, memberIds) => ({ paidBy, amount, shares: splitEqually(amount, memberIds) });

test('splits an amount that divides equally', () => {
  assert.deepEqual(splitEqually(90000, ['a', 'b', 'c']).map((s) => s.amount), [30000, 30000, 30000]);
});

test('gives the leftover paise to the first members', () => {
  assert.deepEqual(splitEqually(10000, ['a', 'b', 'c']).map((s) => s.amount), [3334, 3333, 3333]);
  assert.deepEqual(splitEqually(101, ['a', 'b', 'c']).map((s) => s.amount), [34, 34, 33]);
});

test('shares always add up to the total and differ by at most 1 paisa', () => {
  for (let people = 2; people <= 12; people++) {
    const ids = Array.from({ length: people }, (_, i) => `user${i}`);
    for (const total of [100, 101, 9999, 10000, 123457, 10_000_000]) {
      const amounts = splitEqually(total, ids).map((s) => s.amount);
      assert.equal(sum(amounts), total);
      assert.ok(Math.max(...amounts) - Math.min(...amounts) <= 1);
    }
  }
});

test('the payer is owed what the others share', () => {
  const members = ['a', 'b', 'c'];
  const balances = calculateBalances(members, [expense('a', 90000, members)]);
  assert.deepEqual([...balances], [['a', 60000], ['b', -30000], ['c', -30000]]);
});

test('balances always add up to zero', () => {
  const members = ['a', 'b', 'c'];
  const balances = calculateBalances(members, [
    expense('a', 10000, members),
    expense('b', 9999, members),
    expense('c', 101, members),
  ]);
  assert.equal(sum([...balances.values()]), 0);
});

test('a settlement reduces the debt', () => {
  const members = ['a', 'b'];
  const balances = calculateBalances(
    members,
    [expense('a', 10000, members)],
    [{ from: 'b', to: 'a', amount: 2000 }],
  );
  assert.deepEqual([...balances], [['a', 3000], ['b', -3000]]);
});

test('suggested payments clear every balance', () => {
  const balances = new Map([['a', 50000], ['b', -20000], ['c', -40000], ['d', 10000]]);
  const payments = suggestPayments(balances);

  const after = new Map(balances);
  for (const { from, to, amount } of payments) {
    after.set(from, after.get(from) + amount);
    after.set(to, after.get(to) - amount);
  }
  assert.ok([...after.values()].every((balance) => balance === 0));
  assert.ok(payments.length <= balances.size - 1);
});

test('suggests nothing when everyone is settled', () => {
  assert.deepEqual(suggestPayments(new Map([['a', 0], ['b', 0]])), []);
});
