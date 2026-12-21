import test from 'node:test';
import assert from 'node:assert/strict';
import { ceacFields, i94Fields } from './ceac-fields.js';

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

test('I-94 fields use the DS name, US date format, nationality and passport', () => {
  const entries = [
    ['Name Provided', 'SANASARYAN, IZABELLA MARIA'],
    ['Date of Birth', '04 NOVEMBER 2006'],
    ['Country/Region of Origin (Nationality)', 'ARMENIA'],
    ['Passport/Travel Document Number', 'AB1234567'],
  ].map(([question, answer]) => ({ question, answer }));
  assert.deepEqual(i94Fields(entries), [
    ['First (Given) Name', 'IZABELLA MARIA'], ['Last (Family) Name/Surname', 'SANASARYAN'],
    ['Date of Birth', '11/04/2006'], ['Country of Citizenship', 'ARMENIA'],
    ['Document Number', 'AB1234567'],
  ]);
  assert.ok(i94Fields([]).every(([, value]) => value === ''));
});
