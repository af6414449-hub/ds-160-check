import { streetForHouseCheck } from './extended-address-checks.js';
import test from 'node:test';
import assert from 'node:assert/strict';
import { addExtendedAddressChecks, postalComment } from './extended-address-checks.js';
import { addNameOrderComments } from './personal-comments.js';

test('validates country-specific postal formats', () => {
  for (const postal of ['AZ1142', 'AZ 1142', 'AZ-1142', '1142']) assert.equal(postalComment(postal, 'AZERBAIJAN'), '');
  assert.ok(postalComment('AZ114', 'AZERBAIJAN'));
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

test('checks the address inside a preparer row without treating the organization as the street', () => {
  const entries = [{ question: 'Did anyone assist you in filling out this application? / Preparer / Street Address / Relationship to You',
    answer: 'SAMPLE ORG, MAIN ST, CITY, CALIFORNIA, 1234, UNITED STATES OF AMERICA, THIRD-PARTY PREPARER', order: 1 }];
  const source = [{ question: 'Did anyone assist you in filling out this application?', answer: 'YES', order: 1 },
    { question: 'Preparer', answer: 'SAMPLE ORG', order: 2 }, { question: 'Street Address', answer: 'MAIN ST', order: 3 },
    { question: 'City', answer: 'CITY', order: 4 }, { question: 'State/Province', answer: 'CALIFORNIA', order: 5 },
    { question: 'Postal Zone/ZIP Code', answer: '1234', order: 6 }, { question: 'Country/Region', answer: 'UNITED STATES OF AMERICA', order: 7 },
    { question: 'Relationship to You', answer: 'THIRD-PARTY PREPARER', order: 8 }];
  addExtendedAddressChecks(entries, source);
  assert.match(entries[0].comment, /номера дома/);
  assert.match(entries[0].comment, /индекс/);
  assert.ok(entries[0].checks.has('Формат почтового индекса по стране'));
});

test('school addresses outside Russia may omit a house number', () => {
  const check = country => {
    const entry = { question: 'Address of Institution', answer: 'MAIN STREET', section: 'Education', order: 1 };
    addExtendedAddressChecks([entry], [
      { question: 'Address of Institution', answer: 'MAIN STREET', order: 1 },
      { question: 'City', answer: 'LONDON', order: 2 },
      { question: 'Country/Region', answer: country, order: 3 },
    ]);
    return entry.comment || '';
  };
  assert.equal(check('UNITED KINGDOM'), '');
  assert.match(check('RUSSIA'), /нет номера дома/);
});

test('recognizes a house number after a district and street name', () => {
  assert.match(streetForHouseCheck('JLT ONE, FANCY ROSE 113, DUBAI, UNITED ARAB EMIRATES'), /113/);
  assert.equal(streetForHouseCheck('SUKRUPASA MAH., BULENT ECEVIT CAD. 22, EDIRNE, EDIRNE MERKEZ, 22030, TURKEY'),
    'SUKRUPASA MAH., BULENT ECEVIT CAD. 22');
});

test('accepts a house number in address line 2', () => {
  const entry = { question: 'Address of Institution', answer: 'MAIN STREET, 22', section: 'Education', order: 1 };
  addExtendedAddressChecks([entry], [
    { question: 'Address of Institution', answer: 'MAIN STREET', order: 1 },
    { question: 'Street Address (Line 2)', answer: '22', order: 2 },
    { question: 'City', answer: 'MOSCOW', order: 3 },
    { question: 'Country/Region', answer: 'RUSSIA', order: 4 },
  ]);
  assert.doesNotMatch(entry.comment || '', /нет номера дома/);
});

test('accepts a friend building number after a complex name', () => {
  const entry = { question: "Friend's Address (1)", answer: 'JLT ONE, FANCY ROSE 113, DUBAI, DOES NOT APPLY, DOES NOT APPLY, UNITED ARAB EMIRATES', section: 'Friends', order: 1 };
  const source = [
    { question: 'Street Address', answer: 'JLT ONE', order: 1 },
    { question: 'Street Address Line 2', answer: 'FANCY ROSE 113', order: 2 },
    { question: 'City', answer: 'DUBAI', order: 3 },
    { question: 'Country/Region', answer: 'UNITED ARAB EMIRATES', order: 4 },
  ];
  addExtendedAddressChecks([entry], source);
  assert.doesNotMatch(entry.comment || '', /нет номера дома/);
});

test('does not validate the address-choice label as a street', () => {
  const entry = { question: "Spouse's Address", answer: 'OTHER (SPECIFY ADDRESS)' };
  addExtendedAddressChecks([entry]);
  assert.ok(!entry.comment);
});
