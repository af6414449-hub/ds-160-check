import test from 'node:test';
import assert from 'node:assert/strict';
import { ceacFields } from './ceac-fields.js';

test('CEAC fields come from DS-160 without I-20', () => {
  const entries = [
    ['Name Provided', 'SANASARYAN, IZABELLA'],
    ['DS-160 ID', 'aa00fxnoth'],
    ['Passport/Travel Document Number', 'AB1234567'],
    ['Current Location', 'YEREVAN, ARMENIA'],
  ].map(([question, answer]) => ({ question, answer }));
  assert.deepEqual(ceacFields(entries), [
    ['Location', 'YEREVAN, ARMENIA'], ['DS Bar Code', 'AA00FXNOTH'],
    ['Passport Number', 'AB1234567'], ['First 5 Letters of Surname', 'SANAS'],
  ]);
});

test('missing CEAC fields remain empty', () => {
  assert.ok(ceacFields([]).every(([, value]) => value === ''));
});
