import test from 'node:test';
import assert from 'node:assert/strict';
import { passportStayExempt, passportValidityWarnings, addCalendarMonths } from './passport-validity.js';
import { addPassportComments } from './passport-comments.js';

const date = value => new Date(value + 'T00:00:00Z');

test('passport number matches are reported only on National Identification Number', () => {
  const source = [
    ['National Identification Number', '123456789'],
    ['Passport/Travel Document Type', 'REGULAR'],
    ['Passport/Travel Document Number', '123456789'],
    ['Passport Number (1)', '123456789'],
  ].map(([question, answer], order) => ({ question, answer, order }));
  const entries = source.map(row => ({ ...row }));
  addPassportComments(entries, source);
  assert.match(entries[0].comment, /совпадает с номером паспорта/);
  for (const entry of entries.slice(1)) assert.doesNotMatch(entry.comment || '', /National Identification Number/);
});
test('recognizes supplied countries and CEAC labels', () => {
  for (const country of ['Italy', 'ITALY', 'Antigua and Barbuda', 'Bahamas, The', 'Burma',
    'BOSNIA-HERZEGOVINA', "COTE D`IVOIRE", 'CZECH REPUBLIC', 'HONG KONG SAR',
    'Macedonia', 'MONTENEGRO', 'Nicaragua (for all passports)', 'South Korea', 'Russia',
    'Seycheles', 'ST. KITTS AND NEVIS', 'St. Vincent and The Grenadines',
    'Trinidad and Tobago', 'Vatican (Holy See)', 'HOLY SEE (VATICAN CITY)'])
    assert.equal(passportStayExempt(country), true, country);
  for (const country of ['Kazakhstan', 'Belarus', 'China', '', 'UNKNOWN'])
    assert.equal(passportStayExempt(country), false, country);
});
test('checks six calendar months from entry and the applicable departure threshold', () => {
  const arrival = date('2027-01-31'), departure = date('2027-03-31');
  assert.equal(addCalendarMonths(arrival, 6).toISOString().slice(0, 10), '2027-07-31');
  assert.equal(addCalendarMonths(date('2026-08-31'), 6).toISOString().slice(0, 10), '2027-02-28');
  assert.deepEqual(passportValidityWarnings(date('2027-07-30'), arrival, departure, 'RUSSIA'), ['arrival']);
  assert.deepEqual(passportValidityWarnings(date('2027-07-31'), arrival, departure, 'RUSSIA'), []);
  assert.deepEqual(passportValidityWarnings(date('2027-07-31'), arrival, departure, 'KAZAKHSTAN'), ['departure']);
  assert.deepEqual(passportValidityWarnings(date('2027-03-30'), arrival, departure, 'RUSSIA'), ['arrival', 'departure']);
  assert.deepEqual(passportValidityWarnings(date('2027-07-01'), arrival, null, ''), ['arrival']);
});
test('uses planned travel and places validity warnings only on passport dates', () => {
  const source = [
    ['Country/Region of Origin (Nationality)', 'RUSSIA', 'Personal'],
    ['Passport/Travel Document Type', 'REGULAR', 'Passport'],
    ['Expiration Date', '30 JUNE 2027', 'Passport'],
    ['Intended Date of Arrival', '01 JANUARY 2027', 'Travel'],
    ['Intended Length of Stay in U.S.', '7 MONTH(S)', 'Travel'],
    ['Date of Arrival in U.S.', '01 JANUARY 2020', 'Previous Travel'],
    ['Date of Departure from U.S.', '01 FEBRUARY 2020', 'Previous Travel'],
  ].map(([question, answer, sourceSection], order) => ({ question, answer, sourceSection, order }));
  const entries = source.map(row => ({ ...row }));
  addPassportComments(entries, source);
  assert.match(entries[2].comment, /6 месяцев после въезда/);
  assert.match(entries[2].comment, /до планируемого завершения/);
  assert.equal(entries[3].comment, undefined);
  assert.equal(entries[4].comment, undefined);
  assert.equal(entries[5].comment, undefined);
});
