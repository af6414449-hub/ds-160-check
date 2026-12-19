import test from 'node:test';
import assert from 'node:assert/strict';
import { compareSvs, joinSvsStreetLines } from './svs-compare.js';

const table = values => ({ rows: Object.entries(values).map(([field, value]) => ({ field, value })) });

test('SVS joins street lines with one comma and ignores empty second lines', () => {
  assert.equal(joinSvsStreetLines('12 MAIN ST, ', ' , APT 4'), '12 MAIN ST, APT 4');
  assert.equal(joinSvsStreetLines('12 MAIN ST', 'DOES NOT APPLY'), '12 MAIN ST');
  assert.equal(joinSvsStreetLines('', 'APT 4'), 'APT 4');
  assert.equal(joinSvsStreetLines('12 V. AMBARTSUMYANA ST. APT. 54', ''), '12 V. AMBARTSUMYANA ST., APT. 54');
  assert.equal(joinSvsStreetLines('12 MAIN ST., APT 4', ''), '12 MAIN ST., APT 4');
});

test('SVS uses I-20 for school code and compares identity without case differences', () => {
  const fields = [['SEVIS ID', 'N0038000000'], ['Last Name', 'SMITH'], ['Specify', 'STUDENT (F1)'], ['Street Line 1', '12 MAIN ST']];
  const result = compareSvs(fields, [table({
    'SEVIS ID': 'N0038000000', 'SURNAME/PRIMARY NAME': 'Smith', 'CLASS OF ADMISSION': 'F1',
    'SCHOOL CODE AND APPROVAL DATE': 'CHI214F10645002 01 JAN 2020',
  })]);
  assert.equal(result.rows.find(row => row[0] === 'Last Name')[3], false);
  assert.equal(result.rows.find(row => row[0] === 'Specify')[3], false);
  assert.equal(result.rows.find(row => row[0] === 'Street Line 1')[1], '12 MAIN ST');
  assert.deepEqual(result.rows.at(-1), ['School Code', '', 'CHI214F10645002', false]);
});

test('SVS marks actual differences and leaves missing I-20 values unmarked', () => {
  const fields = [['SEVIS ID', 'N0038000000'], ['Last Name', 'SMITH'], ['Email Address', 'a@example.com']];
  const result = compareSvs(fields, [table({ 'SEVIS ID': 'N0038000000', 'SURNAME/PRIMARY NAME': 'Jones' })]);
  assert.deepEqual(result.rows[1], ['Last Name', 'SMITH', 'Jones', true]);
  assert.deepEqual(result.rows[2], ['Email Address', 'a@example.com', '', false]);
});
