import test from 'node:test';
import assert from 'node:assert/strict';
import { formatComments } from './comment-format.js';

test('formats each field independently, including comparison comments', () => {
  assert.equal(formatComments(), '');
  assert.equal(formatComments('Один.'), 'Один.');
  assert.equal(formatComments('Первый.\nВторой.', ['Третий.', 'Первый.']),
    '1. Первый.\n2. Второй.\n3. Третий.');
  assert.equal(formatComments('1. Один.'), 'Один.');
});
