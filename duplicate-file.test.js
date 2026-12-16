import test from 'node:test';
import assert from 'node:assert/strict';
import { File } from 'node:buffer';
import { uniqueFiles } from './duplicate-file.js';
import { compareSchoolAddress } from './main-i20-comments.js';

test('identical contents are skipped even with different filenames', async () => {
  const first = new File(['abc'], 'first.pdf');
  const copy = new File(['abc'], 'copy.pdf');
  const different = new File(['abd'], 'first.pdf');
  assert.deepEqual(await uniqueFiles([copy, different, different], [first]), [different]);
  assert.deepEqual(await uniqueFiles([first, copy, different]), [first, different]);
});

test('school address recognizes state abbreviations and missing suite', () => {
  const expected = '2030 POWERS FERRY RD SE STE 130, ATLANTA, GA 30339';
  assert.equal(compareSchoolAddress('2030 POWERS FERRY RD SE STE ATLANTA, GEORGIA 30339', expected), 'missing-unit');
  assert.equal(compareSchoolAddress('2030 POWERS FERRY ROAD SE SUITE 130, ATLANTA, GEORGIA 30339', expected), 'equal');
  assert.equal(compareSchoolAddress('2030 POWERS FERRY RD SE STE 131, ATLANTA, GA 30339', expected), 'different');
});
