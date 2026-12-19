import test from 'node:test';
import assert from 'node:assert/strict';
import { writeClipboardText } from './clipboard-write.js';

test('copies during the click and restores focus', async () => {
  let selected = false, restored = false, removed = false;
  const input = { style: {}, setAttribute() {}, focus() {}, select() { selected = true; },
    setSelectionRange() {}, remove() { removed = true; } };
  const doc = { createElement: () => input, activeElement: { focus() { restored = true; } },
    body: { append() {} }, execCommand: () => selected };
  assert.equal(await writeClipboardText('text', doc, {}), true);
  assert.equal(input.value, 'text');
  assert.ok(restored && removed);
});
test('falls back to the clipboard API when selection copy fails', async () => {
  let copied;
  const input = { style: {}, setAttribute() {}, focus() {}, select() {}, setSelectionRange() {}, remove() {} };
  const doc = { createElement: () => input, body: { append() {} }, execCommand: () => false };
  assert.equal(await writeClipboardText('text', doc, { clipboard: { async writeText(value) { copied = value; } } }), true);
  assert.equal(copied, 'text');
  assert.equal(await writeClipboardText('text', doc, {}), false);
});
