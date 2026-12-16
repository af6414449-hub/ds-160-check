import test from 'node:test';
import assert from 'node:assert/strict';
import { dsDocumentLabel, i20DocumentLabel } from './document-labels.js';

test('labels DS-160 with given name, surname, visa and location city', () => {
  const addressSource = [
    { question: 'Name Provided', answer: 'LEVITSKII, ROMAN' },
    { question: 'Purpose of Trip to the U.S. (1)', answer: 'STUDENT' },
    { question: 'Specify', answer: 'STUDENT (F-1)' },
    { question: 'Current Location', answer: 'WARSAW, POLAND' },
  ];
  assert.equal(dsDocumentLabel({ addressSource }), 'ROMAN LEVITSKII, F1, WARSAW');
  assert.equal(dsDocumentLabel(null), '');
});

test('labels I-20 with given name, surname and SEVIS ID', () => {
  const tables = [{ rows: [{ field: 'GIVEN NAME', value: 'DANIL' },
    { field: 'SURNAME/PRIMARY NAME', value: 'POPOV' }, { field: 'SEVIS ID', value: 'N0038025584' }] }];
  assert.equal(i20DocumentLabel(tables), 'DANIL POPOV, N0038025584');
  assert.equal(i20DocumentLabel(undefined), '');
});
