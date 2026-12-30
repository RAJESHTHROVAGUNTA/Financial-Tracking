import assert from 'node:assert/strict';
import { test } from 'node:test';
import { toQuery } from '../api/client.js';
import { budgetStatus } from './budget.js';
import { formatDate, shiftMonth, today } from './dates.js';
import { formatMoney, parseMoney, toMoneyInput } from './money.js';

const VALID_AMOUNTS = [
  ['250', 25000],
  ['250.5', 25050],
  ['1,250.55', 125055],
  ['0.01', 1],
  ['1.15', 115], // 1.15 * 100 is 114.99999999999999 in floating point
];
for (const [text, paise] of VALID_AMOUNTS) {
  test(`parses the amount "${text}"`, () => assert.equal(parseMoney(text), paise));
}

for (const text of ['', '0', '-5', '1.234', 'abc', '1e5']) {
  test(`rejects the amount "${text}"`, () => assert.equal(parseMoney(text), null));
}

test('an amount survives a round trip through the edit form', () =>
  assert.equal(parseMoney(toMoneyInput(125055)), 125055));

test('formats money with Indian digit grouping', () =>
  assert.equal(formatMoney(12345678), '₹1,23,456.78'));

test('today is the local calendar day', () =>
  assert.equal(today(new Date(2026, 11, 5, 0, 30)), '2026-12-05'));

test('shifts months across a year boundary', () => {
  assert.equal(shiftMonth('2027-01', -1), '2026-12');
  assert.equal(shiftMonth('2026-12', 1), '2027-01');
});

test('formats a date without shifting the day', () =>
  assert.equal(formatDate('2026-12-01'), 'Dec 1, 2026'));

test('budget status changes at 80% and above 100%', () => {
  assert.equal(budgetStatus(79, 100).key, 'ok');
  assert.equal(budgetStatus(80, 100).key, 'near');
  assert.equal(budgetStatus(100, 100).key, 'near');
  assert.equal(budgetStatus(101, 100).key, 'over');
});

test('query strings leave out empty filters and encode the rest', () => {
  assert.equal(toQuery({ type: '', page: 1, search: 'a&b' }), '?page=1&search=a%26b');
  assert.equal(toQuery({ type: '' }), '');
});
