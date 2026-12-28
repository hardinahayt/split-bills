import { test } from 'node:test';
import assert from 'node:assert/strict';
import { describeShare, formatRupees, parseRupees } from '../src/money.js';

test('turns typed rupees into paise', () => {
  assert.equal(parseRupees('900'), 90000);
  assert.equal(parseRupees('99.5'), 9950);
  assert.equal(parseRupees('1.15'), 115);
  assert.equal(parseRupees(' 1,00,000 '), 10_000_000);
});

test('rejects text that is not an amount', () => {
  for (const text of ['', 'abc', '-5', '1.234', '1e3', '.']) {
    assert.equal(parseRupees(text), null);
  }
});

test('shows paise as rupees', () => {
  assert.equal(formatRupees(90000), '₹900.00');
  assert.equal(formatRupees(10_000_000), '₹1,00,000.00');
});

test('describes the share while typing', () => {
  assert.equal(describeShare(90000, 3), '₹300.00 each');
  assert.equal(describeShare(10000, 3), '₹33.33 or ₹33.34 each');
});
