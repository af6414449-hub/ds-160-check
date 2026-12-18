import test from 'node:test';
import assert from 'node:assert/strict';
import { phoneComment, addAddressComments } from './address-comments.js';
import { addContactChecks } from './contact-checks.js';
import { phoneAddressCountry } from './phone-context.js';

test('adds a possible missing code to the same warning using the owner address', () => {
  const source = [
    { question: 'Home Address (Line 1)', answer: '80 MAIN ST', order: 1 },
    { question: 'City', answer: 'SAMARA', order: 2 },
    { question: 'Country/Region', answer: 'RUSSIA', order: 3 },
    { question: 'Primary Phone Number', answer: '+9272181562', order: 4 }
  ];
  const entries = [{ question: 'Home Address', answer: '80 MAIN ST, SAMARA, RUSSIA', order: 1, section: 'Address' },
    { question: 'Primary / Secondary / Work Phone Number', answer: '+9272181562', order: 4, section: 'Address' }];
  addContactChecks(entries, source);
  addAddressComments(entries, source);
  assert.match(entries[1].comment, /Код \+92:.*Возможно, не указан код \+7\./);
  assert.equal(entries[1].comment.split('\n').length, 1);
});

test('uses the corresponding friend address and avoids guessing when no country is known', () => {
  const source = [
    { question: 'Name (1)', order: 1 },
    { question: 'Street Address', answer: '10 MAIN', order: 2 },
    { question: 'City', answer: 'PARIS', order: 3 },
    { question: 'Country/Region', answer: 'FRANCE', order: 4 },
    { question: 'Telephone Number', answer: '+9272181562', order: 5 },
    { question: 'Name (2)', order: 6 },
    { question: 'Telephone Number', answer: '+9272181562', order: 7 }
  ];
  assert.equal(phoneAddressCountry(source[4], source), 'FR');
  assert.equal(phoneAddressCountry(source[6], source), '');
  assert.doesNotMatch(phoneComment('+9272181562', 'FRANCE'), /не указан код/);
  assert.equal(phoneComment('+79121234567', 'RUSSIA'), '');
});

test('does not suggest a missing code when the number already starts with it', () => {
  assert.equal(phoneComment('+995177070', 'GEORGIA'),
    'Код +995: ожидаемая длина после кода — 9, сейчас 6.');
  assert.doesNotMatch(phoneComment('995177070', 'GEORGIA'), /не указан код/);
  assert.match(phoneComment('+9272181562', 'RUSSIA'), /Возможно, не указан код \+7/);
});
