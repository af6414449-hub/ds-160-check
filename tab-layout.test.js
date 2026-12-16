import test from 'node:test';
import assert from 'node:assert/strict';
import { balancedTabRows } from './tab-layout.js';

test('balances rows instead of leaving a short last row', () => {
  assert.deepEqual(balancedTabRows(11, 750), [6, 5]);
  assert.deepEqual(balancedTabRows(11, 500), [4, 4, 3]);
  assert.deepEqual(balancedTabRows(11, 1180), [11]);
  assert.deepEqual(balancedTabRows(0, 0), []);
});
