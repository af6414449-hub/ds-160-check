import test from 'node:test';
import assert from 'node:assert/strict';
import { addRelativeTravelerChecks } from './relative-traveler-checks.js';

const row = (question, answer, order) => ({ question, answer, order, comment: '' });
test('spouse and either parent match, including a second surname', () => {
  const entries = [
    row('Spouse', 'SMITH JONES, ANNA, 02 MAY 1990', 1),
    row('Father', 'BROWN, JOHN; 01 MAY 1960', 2),
    row('Mother', 'GREEN, MARY; 01 MAY 1962', 3),
    row('Person Traveling with You (1)', 'JONES, ANNA / SPOUSE', 4),
    row('Person Traveling with You (2)', 'GREEN, MARY / PARENT', 5),
  ];
  addRelativeTravelerChecks(entries);
  assert.ok(entries.every(e => !e.comment));
  assert.ok(entries[3].checks.has('Родство по данным анкеты'));
});
test('different spouse is flagged beside traveler', () => {
  const entries = [row('Spouse', 'SMITH, ANNA', 1), row('Person Traveling with You (1)', 'JONES, MARY / SPOUSE', 2)];
  addRelativeTravelerChecks(entries);
  assert.match(entries[1].comment, /не совпадает/);
  assert.ok(entries[0].comment);
});
test('unknown parent and unrelated categories do not trigger mismatch', () => {
  const entries = [row('Father', 'BROWN, JOHN', 1), row('Mother', 'DO NOT KNOW', 2),
    row('Person Traveling with You (1)', 'JONES, MARY / PARENT', 3),
    row('Person Traveling with You (2)', 'JONES, MARY / CHILD', 4)];
  addRelativeTravelerChecks(entries);
  assert.ok(entries.every(e => !e.comment));
});
test('US immediate relatives exclude parents', () => {
  const entries = [row('Father', 'BROWN, JOHN', 1), row("Relative's Surnames", 'BROWN', 2),
    row("Relative's Given Names", 'JOHN', 3), row('Relationship to You', 'PARENT', 4)];
  addRelativeTravelerChecks(entries, entries);
  assert.match(entries[1].comment, /отдельно/);
});
