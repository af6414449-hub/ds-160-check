import { regionComparisonStatus } from './personal-comments.js';
import test from 'node:test';
import assert from 'node:assert/strict';
import { collectGeographyFields } from './geography-fields.js';
import { checkAddressPlace, checkBirthPlace } from './personal-comments.js';

test('collects cities and regions from combined and separate address rows', () => {
  const source = [
    { question: 'Employer Address', answer: 'STREET', order: 1 },
    { question: 'City', answer: 'NOVOSIBIRSK', order: 2 },
    { question: 'State/Province', answer: 'NOVOSIBIRSK REGION', order: 3 },
    { question: 'Postal Zone/ZIP Code', answer: '630049', order: 4 },
    { question: 'Country/Region', answer: 'RUSSIA', order: 5 },
    { question: 'Street Address', answer: 'STREET', order: 6 },
    { question: 'City', answer: 'SAN DIEGO', order: 7 },
    { question: 'State/Province', answer: 'CALIFORNIA', order: 8 },
    { question: 'Postal Zone/ZIP Code', answer: '92108', order: 9 },
  ];
  const entries = [{ question: 'Employer Address', section: 'Previous Occupation', order: 1 },
    { question: 'School Address', section: 'SEVIS', order: 6 }];
  const places = collectGeographyFields(entries, source);
  assert.equal(places.length, 2);
  assert.equal(places[0].region, 'NOVOSIBIRSK REGION');
  assert.equal(places[1].country, 'UNITED STATES');
});

test('uses Open-Meteo and reports a confirmed regional mismatch', async () => {
  const original = globalThis.fetch;
  let url, checked = false;
  globalThis.fetch = async input => {
    url = new URL(input);
    return { ok: true, json: async () => ({ results: [{ name: 'San Diego', country_code: 'US', feature_code: 'PPLA2', admin1: 'California' }] }) };
  };
  try {
    const comment = await checkAddressPlace('SAN DIEGO', 'UNITED STATES', 'NEVADA', () => { checked = true; });
    assert.equal(url.hostname, 'geocoding-api.open-meteo.com');
    assert.equal(url.searchParams.get('countryCode'), 'US');
    assert.equal(checked, true);
    assert.match(comment, /не совпадает/);
  } finally { globalThis.fetch = original; }
});

test('accepts expanded and partial region names and ignores missing regions', () => {
  assert.equal(regionComparisonStatus('EDIRNE MERKEZ', 'Edirne', 'TR'), 'match');
  assert.equal(regionComparisonStatus('Edirne', 'Edirne Province', 'TR'), 'match');
  assert.equal(regionComparisonStatus('', 'Edirne', 'TR'), 'unknown');
  assert.equal(regionComparisonStatus('DOES NOT APPLY', 'Edirne', 'TR'), 'unknown');
  assert.equal(regionComparisonStatus('California', 'Nevada', 'US'), 'mismatch');
  assert.equal(regionComparisonStatus('North Kazakhstan', 'East Kazakhstan', 'KZ'), 'unknown');
});

test('accepts Leningrad Oblast variants for Saint Petersburg addresses only', () => {
  for (const region of ['Leningrad Region', 'LENINGRAD OBLAST', 'Leningradskaya Oblast', 'Ленинградская область']) {
    assert.equal(regionComparisonStatus(region, 'St. Petersburg', 'RU', 'SAINT PETERSBURG'), 'match');
    assert.equal(regionComparisonStatus(region, 'St. Petersburg', 'RU', 'MOSCOW'), 'mismatch');
  }
});

test('does not request geocoding when a region is absent', async () => {
  const original = globalThis.fetch;
  let requests = 0;
  globalThis.fetch = async () => { requests++; throw new Error('Unexpected request'); };
  try {
    for (const region of ['', undefined, '—', 'DOES NOT APPLY', 'DO NOT KNOW']) {
      assert.equal(await checkAddressPlace('MOSCOW', 'RUSSIA', region), '');
    }
    await checkBirthPlace({ answer: 'MOSCOW, RUSSIA' });
    await checkBirthPlace({ answer: 'MOSCOW, DOES NOT APPLY, RUSSIA' });
    assert.equal(requests, 0);
  } finally { globalThis.fetch = original; }
});
