import test from 'node:test';
import assert from 'node:assert/strict';
import { passportFormatComment } from './personal-comments.js';

test('Kyrgyz and Greek passports accept a variable second Latin letter', () => {
  for (const [country, prefix] of [['KYRGYZSTAN', 'P'], ['GREECE', 'A']]) {
    for (const letter of ['A', 'E', 'T', 'Z'])
      assert.equal(passportFormatComment(prefix + letter + '1234567', country), '');
    assert.notEqual(passportFormatComment(prefix + '1234567', country), '');
  }
});

test('Armenian passports accept A, a Latin letter and seven digits', () => {
  for (const number of ['AL1234567', 'AM1234567', 'A Z 1234567'])
    assert.equal(passportFormatComment(number, 'ARMENIA'), '');
  for (const number of ['A1234567', 'AB123456', 'BC1234567'])
    assert.notEqual(passportFormatComment(number, 'ARMENIA'), '');
});

test('Ukrainian passports accept G or F followed by a letter and six digits', () => {
  for (const number of ['GM656030', 'FA123456', 'F B 123456'])
    assert.equal(passportFormatComment(number, 'UKRAINE'), '');
  assert.notEqual(passportFormatComment('F123456', 'UKRAINE'), '');
});

test('Azerbaijani passports accept A, a Latin letter and seven digits', () => {
  for (const number of ['AA1234567', 'AB1234567', 'AZ1234567'])
    assert.equal(passportFormatComment(number, 'AZERBAIJAN'), '');
  for (const number of ['A1234567', 'AB123456', 'C12345678'])
    assert.notEqual(passportFormatComment(number, 'AZERBAIJAN'), '');
});
