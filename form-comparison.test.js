import test from 'node:test';
import assert from 'node:assert/strict';
import { alignComparisonEntries } from './form-comparison.js';

test('aligns questions by section and occurrence, retaining one-sided fields', () => {
  const left = [
    { section: 'Personal', question: 'Name', order: 0 },
    { section: 'Work', question: 'Address', order: 2 },
    { section: 'Work', question: 'Address', order: 3 },
  ];
  const right = [
    { section: 'Personal', question: 'Name', order: 0 },
    { section: 'Personal', question: 'Address', order: 1 },
    { section: 'Work', question: 'Address', order: 4 },
  ];
  const rows = alignComparisonEntries(left, right, ['Personal', 'Work']);
  assert.equal(rows.length, 4);
  assert.equal(rows[0].left, left[0]);
  assert.equal(rows[1].right, right[1]);
  assert.equal(rows[2].right, right[2]);
  assert.equal(rows[3].right, undefined);
});
