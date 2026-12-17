import test from 'node:test';
import assert from 'node:assert/strict';
import { compareSchoolAddress } from './main-i20-comments.js';

test('missing ZIP or state does not contradict a matching school address', () => {
  const full = '530 GOLDEN GATE AVENUE SAN FRANCISCO, CALIFORNIA 94102';
  for (const partial of [
    '530 GOLDEN GATE AVENUE SAN FRANCISCO, CALIFORNIA',
    '530 GOLDEN GATE AVE SAN FRANCISCO 94102',
    '530 GOLDEN GATE AVE SAN FRANCISCO',
  ]) {
    assert.equal(compareSchoolAddress(full, partial), 'equal');
    assert.equal(compareSchoolAddress(partial, full), 'equal');
  }
});
test('different supplied ZIP, state, street or city still contradicts', () => {
  const full = '530 GOLDEN GATE AVENUE SAN FRANCISCO, CALIFORNIA 94102';
  for (const different of [
    '530 GOLDEN GATE AVE SAN FRANCISCO, CALIFORNIA 94103',
    '530 GOLDEN GATE AVE SAN FRANCISCO, NEVADA 94102',
    '531 GOLDEN GATE AVE SAN FRANCISCO, CA 94102',
    '530 GOLDEN GATE AVE LOS ANGELES, CA 94102',
  ]) assert.equal(compareSchoolAddress(full, different), 'different');
});
