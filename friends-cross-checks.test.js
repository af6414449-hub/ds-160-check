import test from 'node:test';
import assert from 'node:assert/strict';
import { addFriendsChecks, crossFormComments } from './friends-cross-checks.js';

const row = (question, answer) => ({ question, answer });

test('friends are compared with applicant, relatives and applicant contacts only', () => {
  const entries = [row('Name Provided', 'IVANOV, IVAN'), row('Father', 'PETROV, PETR; 01 MAY 1960'),
    row('Mother', 'SMIRNOVA, ANNA'), row('Spouse', 'SOKOLOVA IVANOVA, OLGA'),
    row("Friend's Name (1)", 'PETROV, SERGEY'), row("Friend's Name (2)", 'IVANOV, OLEG'),
    row("Friend's Contacts (1)", '+7 913 123 45 67 / USER@EXAMPLE.COM'),
    row("Friend's Contacts (2)", '+1 212 555 1234 / sponsor@example.com')];
  const source = [row('Home Address', 'STREET'), row('Primary Phone Number', '+79131234567'),
    row('Additional Email Address (1)', 'user@example.com'), row('Passport/Travel Document Type', 'REGULAR'),
    row('Email Address', 'sponsor@example.com')];
  addFriendsChecks(entries, source);
  assert.match(entries[4].comment, /Фамилия/);
  assert.match(entries[5].comment, /Фамилия/);
  assert.match(entries[6].comment, /Телефон/);
  assert.match(entries[6].comment, /Email/);
  assert.equal(entries[7].comment, undefined);
});

test('matches identifiers only across different applicants', () => {
  const source = [row('Name Provided', 'IVANOV, IVAN'), row('SEVIS ID', 'N0038025584'), row('Passport/Travel Document Number', '123456789')];
  const other = [row('Name Provided', 'PETROV, PETR'), row('SEVIS ID', 'N0038025584'), row('Passport/Travel Document Number', '123456789')];
  const entries = [row('SEVIS ID', 'N0038025584'), row('Passport/Travel Document Type / Passport/Travel Document Number', 'REGULAR, 123456789')];
  assert.equal(crossFormComments(entries, source, [source]).size, 0);
  assert.equal(crossFormComments(entries, source, [source, other]).size, 2);
  other[0].answer = 'IVANOV, IVAN';
  assert.equal(crossFormComments(entries, source, [other]).size, 0);
});
