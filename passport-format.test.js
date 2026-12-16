import test from 'node:test';
import assert from 'node:assert/strict';
import { passportFormatComment } from './personal-comments.js';

test('Ukrainian passports accept G or F followed by a letter and six digits', () => {
  for (const number of ['GM656030', 'FA123456', 'F B 123456'])
    assert.equal(passportFormatComment(number, 'UKRAINE'), '');
  assert.notEqual(passportFormatComment('F123456', 'UKRAINE'), '');
});
