import test from 'node:test';
import assert from 'node:assert/strict';
import { addContactChecks, addSchoolContactCheck } from './contact-checks.js';

test('US contact accepts ten digits with or without +1', () => {
  for (const phone of ['9999999999', '+19999999999', '(999) 999-9999']) {
    const source = [
      { question: 'Phone Number / Email Address', answer: phone + ' / person@example.com', order: 0 },
      { question: 'U.S. Contact Address', answer: '10 MAIN ST, USA', order: 1 },
    ];
    const entries = source.map(row => ({ ...row }));
    addContactChecks(entries, source);
    assert.equal(entries[0].comment, undefined, phone);
    assert.ok(entries[0].checks.has('Формат телефона'));
  }
});

test('checks phones and emails in merged rows across sections', () => {
  const entries = [
    { question: 'Telephone Number / Email Address', order: 10 },
    { question: 'Phone Number / Email Address', order: 20 },
    { question: "Friend's Contacts (1)", order: 30 },
    { question: 'Telephone Number', order: 40 },
  ];
  const source = [
    { question: 'Telephone Number', answer: '+7 999 123 45 67', order: 10 },
    { question: 'Email Address', answer: 'bad-email', order: 11 },
    { question: 'Phone Number', answer: '123', order: 20 },
    { question: 'Email Address', answer: 'person@example.com', order: 21 },
    { question: 'Telephone Number', answer: '+1 619 335 5935', order: 30 },
    { question: 'Email Address', answer: 'bad@', order: 31 },
    { question: 'Telephone Number', answer: 'not a phone', order: 40 },
  ];
  addContactChecks(entries, source);
  assert.match(entries[0].comment, /email/);
  assert.match(entries[1].comment, /E.164/);
  assert.match(entries[2].comment, /email/);
  assert.match(entries[3].comment, /телефона/);
  assert.ok(entries[0].checks.has('Формат телефона'));
  assert.ok(entries[0].checks.has('Формат email'));
});

test('checks only the US contact relationship for F-1 and F-2', () => {
  for (const specify of ['STUDENT (F1)', 'F-2 DEPENDENT']) {
    const entries = [{ question: 'Relationship to You', order: 4 }];
    const source = [
      { question: 'Purpose of Trip to the U.S. (1)', answer: 'STUDENT', order: 0 },
      { question: 'Specify', answer: specify, order: 1 },
      { question: 'Contact Person Name in the U.S.', answer: 'DOE, JANE', order: 3 },
      { question: 'Relationship to You', answer: 'FRIEND', order: 4 },
    ];
    addSchoolContactCheck(entries, source);
    assert.match(entries[0].comment, /School Official/);
    source[3].answer = 'SCHOOL OFFICIAL';
    delete entries[0].comment;
    addSchoolContactCheck(entries, source);
    assert.equal(entries[0].comment, undefined);
  }
});
