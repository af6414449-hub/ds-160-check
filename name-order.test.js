import test from 'node:test';
import assert from 'node:assert/strict';
import { addNameOrderComments } from './personal-comments.js';

test('checks name order across people and preserves multiple surnames', () => {
  const entries = [
    { question: 'Other Name (1)', answer: 'LEONID, BOLOTNIKOV' },
    { question: 'Person Traveling with You (1)', answer: 'DUBININA, IANA / SPOUSE' },
    { question: 'Father', answer: 'BOLOTNIKOV, SERGEY; 07 SEPTEMBER 1966' },
    { question: 'Supervisor', answer: 'LEONID, DUBININ' },
    { question: 'Spouse', answer: 'DUBININA GILIAZHEVA, IANA, 08 APRIL 1994' },
    { question: "Friend's Name (1)", answer: 'SVETLANA, YASNAYA' },
  ];
  addNameOrderComments(entries);
  assert.ok(entries[0].comment && entries[3].comment && entries[5].comment);
  assert.ok([entries[1], entries[2], entries[4]].every(entry => !entry.comment));
});
