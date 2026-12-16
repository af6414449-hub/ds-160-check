import test from 'node:test';
import assert from 'node:assert/strict';
import { addCyrillicComments } from './address-comments.js';
import { addPersonalComments } from './personal-comments.js';
import { recordCheck } from './check-record.js';

test('records checks once and excludes native name and placeholders', () => {
  const entries = [
    { question: 'Full Name in Native Alphabet', answer: 'ИВАНОВ' },
    { question: 'Name Provided', answer: 'IVANOV, IVAN', section: 'Personal Information' },
    { question: 'Other Names Used', answer: 'DOES NOT APPLY' },
  ];
  addCyrillicComments(entries);
  addPersonalComments(entries);
  recordCheck(entries[1], 'Отсутствие кириллицы');
  assert.equal(entries[0].checks, undefined);
  assert.equal(entries[2].checks, undefined);
  assert.equal(entries[1].checks.size, 2);
});
