import test from 'node:test';
import assert from 'node:assert/strict';
import { addExtendedAddressChecks, postalComment } from './extended-address-checks.js';
import { addNameOrderComments } from './personal-comments.js';

test('validates country-specific postal formats', () => {
  for (const [postal, country] of [['123456', 'RUSSIA'], ['92108', 'UNITED STATES'],
    ['K1A 0B1', 'CANADA'], ['SW1A 1AA', 'UNITED KINGDOM'], ['10115', 'GERMANY']]) {
    assert.equal(postalComment(postal, country), '', country);
    assert.ok(postalComment('12', country), country);
  }
  assert.equal(postalComment('12', 'UNKNOWN COUNTRY'), '');
});

test('checks merged friend and US addresses', () => {
  const entries = [{ question: "Friend's Address (1)", answer: '10 MAIN ST, CITY, REGION, 1234, RUSSIA', order: 1 },
    { question: 'U.S. Contact Address', answer: '20 MAIN ST, CALIFORNIA 1234', order: 2 }];
  addExtendedAddressChecks(entries, [{ question: 'Street Address', answer: '10 MAIN ST', order: 1 },
    { question: 'City', answer: 'CITY', order: 3 }, { question: 'State/Province', answer: 'REGION', order: 4 },
    { question: 'Postal Zone/ZIP Code', answer: '1234', order: 5 }, { question: 'Country/Region', answer: 'RUSSIA', order: 6 }]);
  assert.match(entries[0].comment, /индекс/);
  assert.match(entries[1].comment, /индекс/);
});

test('checks the name after the sponsor type', () => {
  const entries = [{ question: 'Trip Paid By', answer: 'OTHER PERSON, IVAN, PETROV' }];
  addNameOrderComments(entries);
  assert.match(entries[0].comment, /имя и фамилию/);
});
