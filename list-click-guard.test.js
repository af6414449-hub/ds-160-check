import test from 'node:test';
import assert from 'node:assert/strict';
import { createClickGuard } from './list-click-guard.js';

test('scrolling and wheel input invalidate a press without activating the row', () => {
  const guard = createClickGuard(), row = {};
  guard.down(row, 10, 20);
  guard.scroll();
  assert.equal(guard.click(row, 10, 20), false);
  guard.down(row, 10, 20);
  assert.equal(guard.click(row, 11, 20), true);
});

test('dragging, cancelled gestures and clicks on another row cannot activate', () => {
  const guard = createClickGuard(), row = {};
  guard.down(row, 10, 20);
  assert.equal(guard.click(row, 10, 40), false);
  guard.down(row, 10, 20);
  assert.equal(guard.click({}, 10, 20), false);
  guard.down(row, 10, 20);
  guard.cancel();
  assert.equal(guard.click(row, 10, 20), false);
  assert.equal(guard.click(row, 0, 0, true), true);
});
