import test from 'node:test';
import assert from 'node:assert/strict';
import { addCyrillicComments } from './address-comments.js';
import { addPersonalComments, addNameOrderComments } from './personal-comments.js';
import { recordCheck } from './check-record.js';

test('records checks once and excludes native name and placeholders', () => {
  const entries = [
    { question: 'Full Name in Native Alphabet', answer: 'ИВАНОВ' },
    { question: 'Name Provided', answer: 'IVANOV, IVAN', section: 'Personal Information' },
    { question: 'Other Names Used', answer: 'DOES NOT APPLY' },
  ];
  addCyrillicComments(entries);
  addPersonalComments(entries);
  addNameOrderComments(entries);
  recordCheck(entries[1], 'Отсутствие кириллицы');
  assert.equal(entries[0].checks, undefined);
  assert.equal(entries[2].checks, undefined);
  assert.equal(entries[1].checks.size, 2);
});

test('Cyrillic checks apply to text inputs, excluding dates and radio answers', () => {
  const entries = [
    { question: 'Date of Birth', answer: '14 МАРТА 2020' },
    { question: 'Have you ever been in the U.S.?', answer: 'НЕТ' },
    { question: 'Sex / Marital Status', answer: 'ЖЕНСКИЙ, ЗАМУЖЕМ' },
    { question: 'Other Names Used', answer: 'ДА' },
    { question: "Father's Date of Birth", answer: '14 МАРТА 1960' },
    { question: 'Home Address', answer: 'МОСКВА' },
    { question: 'Do you have any specialized skills? / Explain', answer: 'YES; ТЕКСТ' },
  ];
  addCyrillicComments(entries);
  assert.ok(entries.slice(0, 5).every(entry => !entry.comment && !entry.checks));
  assert.ok(entries.slice(5).every(entry => entry.comment && entry.checks));
});
