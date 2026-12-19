import test from 'node:test';
import assert from 'node:assert/strict';
import { dsDocumentLabel, i20DocumentLabel, usesStudentControls } from './document-labels.js';

test('student controls follow the visa category, preserving unknown categories', () => {
  const parsed = specify => ({ addressSource: [
    { question: 'Purpose of Trip to the U.S. (1)', answer: 'Academic or Language Student (F)' },
    { question: 'Specify', answer: specify },
  ] });
  assert.equal(usesStudentControls(parsed('STUDENT (F-1)')), true);
  assert.equal(usesStudentControls(parsed('CHILD OF F1 (F2)')), true);
  assert.equal(usesStudentControls(parsed('BUSINESS OR TOURISM (B1/B2)')), false);
  assert.equal(usesStudentControls(parsed('EXCHANGE VISITOR (J1)')), false);
  assert.equal(usesStudentControls(parsed('')), true);
});

test('labels DS-160 with given name, surname, visa and location city', () => {
  const addressSource = [
    { question: 'Name Provided', answer: 'EXAMPLE, ALEX' },
    { question: 'Purpose of Trip to the U.S. (1)', answer: 'STUDENT' },
    { question: 'Specify', answer: 'STUDENT (F-1)' },
    { question: 'Current Location', answer: 'SAMPLE CITY, SAMPLE COUNTRY' },
  ];
  assert.equal(dsDocumentLabel({ addressSource }), 'ALEX EXAMPLE, F1, SAMPLE CITY');
  assert.equal(dsDocumentLabel(null), '');
});

test('labels I-20 with given name, surname and SEVIS ID', () => {
  const tables = [{ rows: [{ field: 'GIVEN NAME', value: 'TAYLOR' },
    { field: 'SURNAME/PRIMARY NAME', value: 'SAMPLE' }, { field: 'SEVIS ID', value: 'N0000000000' },
    { field: 'CLASS OF ADMISSION', value: 'F-2' }] }];
  assert.equal(i20DocumentLabel(tables), 'TAYLOR SAMPLE, N0000000000, F2');
  assert.equal(i20DocumentLabel(undefined), '');
});

test('shortens visitor categories in DS-160 labels', () => {
  for (const specify of ['BUSINESS OR TOURISM (TEMPORARY VISITOR) (B1/B2)', 'BUSINESS OR TOURISM (TEMPORARY VISITOR)']) {
    const addressSource = [{ question: 'Purpose of Trip to the U.S. (1)', answer: 'VISITOR' },
      { question: 'Specify', answer: specify }];
    assert.equal(dsDocumentLabel({ addressSource }), 'B1/B2');
  }
});
