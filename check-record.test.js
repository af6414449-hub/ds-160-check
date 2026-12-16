import test from 'node:test';
import assert from 'node:assert/strict';
import { addAddressComments } from './address-comments.js';
import { addPersonalComments, addNameOrderComments } from './personal-comments.js';
import { recordCheck } from './check-record.js';

test('records checks once and excludes native name and placeholders', () => {
  const entries = [
    { question: 'Full Name in Native Alphabet', answer: 'ИВАНОВ' },
    { question: 'Name Provided', answer: 'IVANOV, IVAN', section: 'Personal Information' },
    { question: 'Other Names Used', answer: 'DOES NOT APPLY' },
  ];
  addPersonalComments(entries);
  addNameOrderComments(entries);
  recordCheck(entries[1], 'Порядок имени и фамилии');
  recordCheck(entries[1], 'Порядок имени и фамилии');
  assert.equal(entries[0].checks, undefined);
  assert.equal(entries[2].checks, undefined);
  assert.equal(entries[1].checks.size, 1);
});

test('address checks do not flag Cyrillic itself', () => {
  const entries = [{ question: 'Home Address', answer: 'УЛИЦА 10', order: 1, section: 'Address' }];
  addAddressComments(entries, [{ question: 'Home Address', answer: 'УЛИЦА 10', order: 1 }]);
  assert.equal(entries[0].comment, undefined);
});
