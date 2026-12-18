import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createUploadQueue } from './upload-queue.js';

test('new batches wait for the current batch, including during asynchronous preparation', async () => {
  let release;
  const gate = new Promise(resolve => { release = resolve; });
  let idle;
  const finished = new Promise(resolve => { idle = resolve; });
  const events = [];
  const enqueue = createUploadQueue(async batch => {
    events.push('start ' + batch);
    if (batch === 'first') await gate;
    events.push('end ' + batch);
  }, idle);
  enqueue('first');
  enqueue('second');
  enqueue('third');
  assert.deepEqual(events, ['start first']);
  release();
  await finished;
  assert.deepEqual(events, ['start first', 'end first', 'start second', 'end second', 'start third', 'end third']);
});

test('a failed batch does not discard later batches and queue can restart', async () => {
  let idle;
  let finished = new Promise(resolve => { idle = resolve; });
  const events = [];
  const enqueue = createUploadQueue(async batch => {
    events.push(batch);
    if (batch === 1) throw Error('failed');
  }, () => idle(), error => events.push(error.message));
  enqueue(1);
  enqueue(2);
  await finished;
  finished = new Promise(resolve => { idle = resolve; });
  enqueue(3);
  await finished;
  assert.deepEqual(events, [1, 'failed', 2, 3]);
});
