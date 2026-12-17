import test from 'node:test';
import assert from 'node:assert/strict';
import { alignComparisonEntries, alignMultipleComparisonEntries, compareListValues, compareMultipleListValues, comparisonVisiblePair, comparisonVisibleEntries } from './form-comparison.js';

test('aligns questions by section and occurrence, retaining one-sided fields', () => {
  const left = [
    { section: 'Personal', question: 'Name', order: 0 },
    { section: 'Work', question: 'Address', order: 2 },
    { section: 'Work', question: 'Address', order: 3 },
  ];
  const right = [
    { section: 'Personal', question: 'Name', order: 0 },
    { section: 'Personal', question: 'Address', order: 1 },
    { section: 'Work', question: 'Address', order: 4 },
  ];
  const rows = alignComparisonEntries(left, right, ['Personal', 'Work']);
  assert.equal(rows.length, 4);
  assert.equal(rows[0].left, left[0]);
  assert.equal(rows[1].right, right[1]);
  assert.equal(rows[2].right, right[2]);
  assert.equal(rows[3].right, undefined);
});

test('country lists with different lengths share a Countries row', () => {
  const left = [{ section: 'Additional', question: 'Country/Region (15)', answer: 'FRANCE; SPAIN; CUBA', order: 2 }];
  const right = [{ section: 'Additional', question: 'Country/Region (13)', answer: 'CUBA; SPAIN', order: 3 }];
  const rows = alignComparisonEntries(left, right, ['Additional']);
  assert.equal(rows.length, 1);
  assert.equal(rows[0].question, 'Countries');
  assert.equal(rows[0].right, right[0]);
  assert.deepEqual(compareListValues(left[0].answer, right[0].answer), [
    [{ text: 'FRANCE', different: true }, { text: 'SPAIN', different: false }, { text: 'CUBA', different: false }],
    [{ text: 'CUBA', different: false }, { text: 'SPAIN', different: false }],
  ]);
});

test('list order and case do not create differences, duplicates do', () => {
  const [a, b] = compareListValues('English; Russian; English', 'RUSSIAN; ENGLISH');
  assert.deepEqual(a.map(x => x.different), [false, false, true]);
  assert.deepEqual(b.map(x => x.different), [false, false]);
});

test('comparison shows a populated field even when hidden and absent on the other side', () => {
  const field = { question: 'Passport Book Number', answer: '12345', hiddenField: true };
  assert.deepEqual(comparisonVisiblePair(field, undefined), [field, null]);
  assert.deepEqual(comparisonVisiblePair(undefined, field), [null, field]);
});

test('comparison keeps empty hidden fields hidden unless requested', () => {
  const field = { question: 'Passport Book Number', answer: '', hiddenField: true };
  assert.deepEqual(comparisonVisiblePair(field, undefined), [null, null]);
  assert.deepEqual(comparisonVisiblePair(field, undefined, true), [field, null]);
});

test('aligns four forms including fields found only in the last form', () => {
  const field = (question, order) => ({ section: 'Personal', question, order });
  const forms = [[field('Name', 0)], [field('Name', 0), field('Date', 1)], [], [field('Name', 0), field('Other', 2)]];
  const rows = alignMultipleComparisonEntries(forms, ['Personal']);
  assert.deepEqual(rows.map(row => row.question), ['Name', 'Date', 'Other']);
  assert.deepEqual(rows[1].entries, [undefined, forms[1][1], undefined, undefined]);
  const hidden = { answer: 'ABC', hiddenField: true };
  assert.deepEqual(comparisonVisibleEntries([null, hidden, null, null]), [null, hidden, null, null]);
});

test('marks list values that are not common to all four forms', () => {
  const lists = compareMultipleListValues(['A; B', 'A', 'A; C', 'A; B']);
  assert.deepEqual(lists.map(list => list.map(item => item.different)), [[false, true], [false], [false, true], [false, true]]);
});
