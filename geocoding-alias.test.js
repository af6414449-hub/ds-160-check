import test from 'node:test';
import assert from 'node:assert/strict';
import { checkAddressPlace, addPersonalComments } from './personal-comments.js';

test('accepts alternate city names returned by the geocoder', async () => {
  const originalFetch = globalThis.fetch;
  globalThis.fetch = async () => ({
    ok: true,
    json: async () => ({ results: [{ name: 'Wien', admin1: 'Vienna', country_code: 'AT', feature_code: 'PPLC' }] }),
  });
  try {
    assert.equal(await checkAddressPlace('Vienna', 'AUSTRIA', 'Vienna'), '');
  } finally {
    globalThis.fetch = originalFetch;
  }
});

test('does not compare passport spelling to native surname transliteration', () => {
  const entries = [
    { section: 'Personal Information', question: 'Name Provided', answer: 'BURYI, ARTEM' },
    { section: 'Personal Information', question: 'Full Name in Native Alphabet', answer: 'БУРЫЙ АРТЕМ ЕВГЕНЬЕВИЧ' },
  ];
  addPersonalComments(entries);
  assert.ok(entries.every(entry => !entry.comment));
});
