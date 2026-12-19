import test from 'node:test';
import assert from 'node:assert/strict';
import { swipeAction } from './mobile-swipes.js';

const gesture = { dx: -100, dy: 5, elapsed: 200, list: false, canReturn: true, tabIndex: 0, tabCount: 2 };
test('swipes navigate tabs and the document list', () => {
  assert.deepEqual(swipeAction(gesture), { type: 'tab', index: 1 });
  assert.deepEqual(swipeAction({ ...gesture, dx: 100 }), { type: 'list' });
  assert.deepEqual(swipeAction({ ...gesture, list: true, dx: 100 }), { type: 'return' });
  assert.equal(swipeAction({ ...gesture, list: true, canReturn: false }), null);
});
test('vertical scrolling and slow gestures are ignored', () => {
  assert.equal(swipeAction({ ...gesture, dy: 100 }), null);
  assert.equal(swipeAction({ ...gesture, elapsed: 1200 }), null);
});
