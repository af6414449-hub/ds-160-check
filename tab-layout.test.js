import test from 'node:test';
import assert from 'node:assert/strict';
import { balancedTabRows, nextTabIndex } from './tab-layout.js';

test('balances rows instead of leaving a short last row', () => {
  assert.deepEqual(balancedTabRows(11, 750), [6, 5]);
  assert.deepEqual(balancedTabRows(11, 500), [4, 4, 3]);
  assert.deepEqual(balancedTabRows(11, 1180), [11]);
  assert.deepEqual(balancedTabRows(0, 0), []);
});

test('tab navigation wraps in both directions', () => {
  assert.equal(nextTabIndex(0, 10, -1), 9);
  assert.equal(nextTabIndex(9, 10, 1), 0);
  assert.equal(nextTabIndex(3, 10, 1), 4);
  assert.equal(nextTabIndex(-1, 0, 1), -1);
});
