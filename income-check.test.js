import test from 'node:test';
import assert from 'node:assert/strict';
import { salaryAmount, salaryComment } from './income-check.js';

test('accepts a single whole monthly amount', () => {
  assert.equal(salaryAmount('130 000'), 130000);
  assert.equal(salaryAmount('0'), 0);
  assert.equal(salaryAmount('100-200'), null);
});
test('checks the threshold and converts using the work country', async () => {
  const rate = async () => ({ rates: { RUB: 100 }, date: Date.now() });
  assert.equal((await salaryComment('129999', 'RUSSIA', rate)).comment.length > 0, true);
  assert.equal((await salaryComment('130000', 'RUSSIA', rate)).comment, '');
  const converted = await salaryComment('130000', 'RUSSIA', rate);
  assert.equal(converted.conversion.currency, 'RUB');
  assert.equal(converted.conversion.usd, 1300);
  assert.equal(converted.conversion.rate, 100);
  assert.match(converted.conversion.date, /^\d{4}-\d{2}-\d{2}$/);
  assert.equal((await salaryComment('1300', 'UNITED STATES', () => { throw Error(); })).comment, '');
  assert.equal((await salaryComment('1200', 'UNKNOWN', rate)).checked, false);
  assert.equal((await salaryComment('1000', 'RUSSIA', async () => null)).checked, false);
});
