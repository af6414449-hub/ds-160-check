import test from 'node:test';
import assert from 'node:assert/strict';
import { fileHash, readHandle, historyDateParts } from './document-history.js';

test('hashes file contents independently of name', async () => {
  const first = new Blob(['same']);
  const second = new Blob(['same']);
  const third = new Blob(['different']);
  assert.equal(await fileHash(first), await fileHash(second));
  assert.notEqual(await fileHash(first), await fileHash(third));
});

test('checks permission before reading a saved handle', async () => {
  const file = new Blob(['pdf']);
  let requests = 0;
  const handle = { queryPermission: async () => 'prompt', requestPermission: async () => { requests++; return 'granted'; }, getFile: async () => file };
  assert.equal(await readHandle(handle), null);
  assert.equal(requests, 0);
  assert.equal(await readHandle(handle, true), file);
  assert.equal(requests, 1);
  assert.equal(await readHandle({ getFile: async () => { throw Error('missing'); } }), null);
});

test('formats history dates into separate date and time parts', () => {
  const [day, time] = historyDateParts(new Date(2026, 11, 17, 14, 30).getTime());
  assert.equal(day, '17.12.2026');
  assert.match(time, /14:30/);
  assert.deepEqual(historyDateParts(NaN), ['—', '']);
});
