import test from 'node:test';
import assert from 'node:assert/strict';
import { addFamilyBirthDateChecks } from './birth-date-checks.js';

test('marks every matching family birth date, including combined name fields', () => {
  const rows = [
    { question: 'Date of Birth', answer: '07 DECEMBER 1992', order: 0 },
    { question: 'Father', answer: 'IVANOV, IVAN; 7 DECEMBER 1992', order: 1 },
    { question: 'Mother', answer: 'IVANOVA, ANNA; 07 DECEMBER 1992', order: 2 },
    { question: 'Spouse', answer: 'PETROVA, OLGA, 08 DECEMBER 1992', order: 3 },
  ];
  addFamilyBirthDateChecks(rows);
  assert.match(rows[0].comment, /отца, матери/);
  assert.match(rows[1].comment, /заявителя, матери/);
  assert.match(rows[2].comment, /заявителя, отца/);
  assert.equal(rows[3].comment, undefined);
  const before = rows[0].comment;
  addFamilyBirthDateChecks(rows);
  assert.equal(rows[0].comment, before);
});

test('checks separate dates and ignores invalid or absent dates', () => {
  const rows = [
    { question: 'Date of Birth', answer: '01 MAY 1990', order: 0 },
    { question: "Spouse's Date of Birth", answer: '1 MAY 1990', order: 1 },
    { question: "Father's Date of Birth", answer: '31 FEBRUARY 1990', order: 2 },
    { question: 'Mother', answer: 'DOES NOT APPLY', order: 3 },
  ];
  addFamilyBirthDateChecks(rows);
  assert.match(rows[0].comment, /супруга/);
  assert.match(rows[1].comment, /заявителя/);
  assert.equal(rows[2].comment, undefined);
  assert.equal(rows[3].comment, undefined);
});
