import test from 'node:test';
import assert from 'node:assert/strict';
import { travelDate, requiredStay, stayBounds, travelI20Checks, i20ArrivalTooltip } from './travel-i20-checks.js';
import { mainI20Comments } from './main-i20-comments.js';

const i20 = new Map([
  ['EARLIEST ADMISSION DATE', '08/01/2027'],
  ['START OF CLASSES', '08/25/2027'],
  ['PROGRAM START/END DATE', '08/20/2027 - 05/15/2031'],
]);
test('shows available I-20 arrival dates on separate tooltip lines', () => {
  assert.equal(i20ArrivalTooltip(null), '');
  assert.equal(i20ArrivalTooltip([{ rows: [] }]), '');
  assert.equal(i20ArrivalTooltip(i20), [
    'I-20', 'Earliest Admission Date: 08/01/2027', 'Start of Classes: 08/25/2027',
    'Program Start Date: 08/20/2027', 'Program End Date: 05/15/2031',
  ].join('\n'));
});
function fixture(pairs) {
  const source = pairs.map(([question, answer, sourceSection = 'Travel'], order) => ({ question, answer, sourceSection, order }));
  return { source, entries: source.map(row => ({ ...row })) };
}
test('parses valid calendar dates and rounds up in the requested units', () => {
  assert.equal(travelDate('29 FEBRUARY 2027'), null);
  assert.equal(+travelDate('08/01/2027'), +travelDate('01 AUGUST 2027'));
  const start = travelDate('31 JANUARY 2027'), end = travelDate('01 MARCH 2027');
  for (const [unit, expected] of [['DAY', 29], ['WEEK', 5], ['MONTH', 2], ['YEAR', 1]])
    assert.equal(requiredStay(start, end, unit), expected);
  assert.equal(requiredStay(start, travelDate('28 FEBRUARY 2027'), 'MONTH'), 1);
});
test('checks inclusive earliest and exclusive first start, including earlier classes', () => {
  for (const [arrival, bad] of [['31 JULY 2027', true], ['01 AUGUST 2027', false],
    ['19 AUGUST 2027', false], ['20 AUGUST 2027', true]]) {
    const { source, entries } = fixture([['Intended Date of Arrival', arrival], ['Intended Length of Stay in U.S.', '4 YEAR(S)']]);
    const comments = travelI20Checks(entries, source, i20);
    assert.equal(comments.has(entries[0]), bad, arrival);
    assert.equal(comments.has(entries[1]), false);
  }
  const earlier = new Map(i20); earlier.set('START OF CLASSES', '08/15/2027');
  const { source, entries } = fixture([['Intended Date of Arrival', '15 AUGUST 2027']]);
  assert.ok(travelI20Checks(entries, source, earlier).has(entries[0]));
});
test('checks intended stay and actual departure against program end', () => {
  const a = fixture([['Intended Date of Arrival', '01 AUGUST 2027'], ['Intended Length of Stay in U.S.', '2 YEARS']]);
  assert.match(travelI20Checks(a.entries, a.source, i20).get(a.entries[1])[0], /3–4 YEAR/);
  const b = fixture([['Date of Arrival in U.S.', '10 AUGUST 2027'], ['Date of Departure from U.S.', '01 MAY 2031']]);
  assert.match(travelI20Checks(b.entries, b.source, i20).get(b.entries[1])[0], /раньше окончания/);
  b.source[1].answer = '16 MAY 2031';
  assert.equal(travelI20Checks(b.entries, b.source, i20).size, 0);
});
test('does not compare past US visits and integrates with I-20 comments', () => {
  const past = fixture([['Date of Arrival in U.S.', '01 MAY 2019', 'Previous Travel'],
    ['Date of Departure from U.S.', '01 MAY 2020', 'Previous Travel']]);
  assert.equal(travelI20Checks(past.entries, past.source, i20).size, 0);
  for (const [question, answer] of [['Have you ever been in the U.S.?', 'YES'],
    ['Date of Arrival in U.S.', '01 MAY 2019'], ['Date of Departure from U.S.', '01 MAY 2020']]) {
    // Older PDFs may not retain section labels.
    past.source.push({ question, answer, order: past.source.length, sourceSection: '' });
  }
  assert.equal(travelI20Checks(past.entries, past.source, i20).size, 0);
  const { source, entries } = fixture([['SEVIS ID', 'N0038025584', 'SEVIS'],
    ['Intended Date of Arrival', '20 AUGUST 2027'], ['Intended Length of Stay in U.S.', '2 YEARS']]);
  const tables = [{ rows: [...i20, ['SEVIS ID', 'N0038025584']].map(([field, value]) => ({ field, value })) }];
  const comments = mainI20Comments(entries, source, tables);
  assert.ok(comments.has(entries[1]));
  assert.ok(comments.has(entries[2]));
});

test('accepts either rounding direction for partial units only', () => {
  const start = travelDate('01 AUGUST 2027');
  assert.deepEqual(stayBounds(start, travelDate('15 MAY 2031'), 'YEAR'), { lower: 3, upper: 4 });
  assert.deepEqual(stayBounds(start, travelDate('01 AUGUST 2031'), 'YEAR'), { lower: 4, upper: 4 });
  assert.deepEqual(stayBounds(start, travelDate('10 AUGUST 2027'), 'WEEK'), { lower: 1, upper: 2 });
  for (const value of ['3 YEARS', '4 YEARS', '2 YEARS', '5 YEARS']) {
    const { source, entries } = fixture([['Intended Date of Arrival', '01 AUGUST 2027'], ['Intended Length of Stay in U.S.', value]]);
    assert.equal(travelI20Checks(entries, source, i20).has(entries[1]), /^[25]/.test(value), value);
  }
});
