import test from 'node:test';
import assert from 'node:assert/strict';
import { isAddressReference, sourceAddressIsReference } from './address-reference.js';
import { addExtendedAddressChecks } from './extended-address-checks.js';
import { collectGeographyFields } from './geography-fields.js';
import { addAddressComments } from './address-comments.js';

test('skips address references without suppressing real addresses', () => {
  for (const value of ['Same as Home Address', 'SAME AS U.S. CONTACT ADDRESS', 'Same as Mailing Address, —', 'Same as above'])
    assert.equal(isAddressReference(value), true, value);
  assert.equal(isAddressReference('10 HOME ADDRESS STREET'), false);
  const entry = { question: 'Mailing Address', answer: 'Same as Home Address', section: 'Address', order: 1 };
  const source = [{ ...entry }, { question: 'City', answer: 'MOSCOW', order: 2 },
    { question: 'Country/Region', answer: 'RUSSIA', order: 3 }];
  assert.equal(sourceAddressIsReference(source, 1), true);
  addExtendedAddressChecks([entry], source);
  addAddressComments([entry], source);
  assert.equal(entry.comment, undefined);
  assert.equal(entry.checks, undefined);
  assert.deepEqual(collectGeographyFields([entry], source), []);
});
