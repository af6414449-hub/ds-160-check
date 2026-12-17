import test from 'node:test';
import assert from 'node:assert/strict';
import { addAddressComments } from './address-comments.js';

test('home and mailing comparisons ignore line 2 and accept numbers there', () => {
  const rows = [
    ['Home Address (Line 1)', 'MAIN STREET'], ['Home Address (Line 2)', '22'],
    ['City', 'MOSCOW'], ['State/Province', '—'], ['Country/Region', 'RUSSIA'],
    ['Mailing Address (Line 1)', 'MAIN STREET'], ['Mailing Address (Line 2)', '45'],
    ['City', 'MOSCOW'], ['State/Province', '—'], ['Country/Region', 'RUSSIA'],
    ['Passport/Travel Document Type', 'REGULAR'],
  ].map(([question, answer], order) => ({ question, answer, order }));
  const entries = [
    { question: 'Home Address', answer: 'MAIN STREET, 22', order: 0, section: 'Address' },
    { question: 'Mailing Address', answer: 'MAIN STREET, 45', order: 5, section: 'Address' },
  ];
  addAddressComments(entries, rows);
  assert.match(entries[0].comment, /совпадает/);
  assert.match(entries[1].comment, /совпадает/);
  for (const entry of entries) assert.doesNotMatch(entry.comment, /нет номера/);
});
