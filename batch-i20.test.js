import test from 'node:test';
import assert from 'node:assert/strict';
import { matchBatchI20 } from './batch-i20.js';

const item = (id, last, given) => ({ parsed: { svsEntries: [
  ['SEVIS ID', id], ['Last Name', last], ['Given Name', given],
] } });
const table = (id, last, given) => ({ rows: [
  { field: 'SEVIS ID', value: id }, { field: 'SURNAME/PRIMARY NAME', value: last },
  { field: 'GIVEN NAME', value: given },
] });
const forms = [item('N0000000001', 'DOE', 'JANE'), item('N0000000002', 'LEE', 'SAM')];

test('matches by ID and name', () => {
  assert.equal(matchBatchI20([table('N0000000002', 'LEE', 'SAM')], forms), 1);
});
test('allows a unique name when the ID differs', () => {
  assert.equal(matchBatchI20([table('N0000000003', 'DOE', 'JANE')], forms), 0);
});
test('does not attach when ID and name point to different forms', () => {
  assert.equal(matchBatchI20([table('N0000000001', 'LEE', 'SAM')], forms), null);
});
test('leaves unknown or ambiguous forms unmatched', () => {
  assert.equal(matchBatchI20([table('N0000000003', 'OTHER', 'PERSON')], forms), null);
  assert.equal(matchBatchI20([table('', 'DOE', 'JANE')], [...forms, forms[0]]), null);
});
