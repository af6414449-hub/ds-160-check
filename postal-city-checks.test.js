import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { collectPostalAddresses, postalCityComment, checkPostalCity } from './postal-city-checks.js';

test('collects separate and combined address components without following references', () => {
  const source = [
    ['Home Address', '1 MAIN ST'], ['City', 'MOSCOW'], ['State/Province', 'DOES NOT APPLY'],
    ['Postal Zone/ZIP Code', '101000'], ['Country/Region', 'RUSSIA'],
    ['Mailing Address', 'SAME AS HOME ADDRESS'],
    ['Street Address', '20 MAIN ST'], ['City', 'SAN DIEGO'], ['State/Province', 'CALIFORNIA'],
    ['Postal Zone/ZIP Code', '92108'],
  ].map(([question, answer], order) => ({ question, answer, order }));
  const entries = [
    { question: 'Home Address', answer: '1 MAIN ST, MOSCOW, 101000, RUSSIA', order: 0 },
    { question: 'Mailing Address', answer: 'SAME AS HOME ADDRESS', order: 5 },
    { question: 'U.S. Contact Address', answer: '20 MAIN ST, SAN DIEGO, CALIFORNIA 92108', section: 'U.S. Contact', order: 6 },
  ];
  assert.deepEqual(collectPostalAddresses(entries, source).map(({ city, postal, country }) => [city, postal, country]),
    [['MOSCOW', '101000', 'RU'], ['SAN DIEGO', '92108', 'US']]);
});

test('removes a repeated state from a US city before checking the ZIP', () => {
  const entries = [{ question: 'Address where you will stay in the U.S.',
    answer: '6336 99TH STREET, REGO PARK NEW YORK, NEW YORK 11374' }];
  const result = collectPostalAddresses(entries);
  assert.equal(result[0].city, 'REGO PARK');
  assert.equal(postalCityComment(result[0].city, result[0].postal, [['Rego Park', 'New York', 'Queens']], 'US'), '');
  const source = [
    { order: 1, question: 'Street Address', answer: '6336 99TH STREET' },
    { order: 2, question: 'City', answer: 'REGO PARK NEW YORK' },
    { order: 3, question: 'State/Province', answer: 'NEW YORK' },
    { order: 4, question: 'Postal Zone/ZIP Code', answer: '11374' },
  ];
  assert.equal(collectPostalAddresses([{ ...entries[0], order: 1 }], source)[0].city, 'REGO PARK');
});

test('only reports a known postal code with a different place', () => {
  assert.equal(postalCityComment('BAKU', 'AZ1142', [['Baki-142', 'Baki', '']], 'AZ'), '');
  assert.equal(postalCityComment('BAKU', 'AZ1142', [['Bakı', '', '']], 'AZ'), '');
  assert.equal(postalCityComment('Example', '99123', [['Example-123', '', '']]), '');
  assert.match(postalCityComment('Example', '99456', [['Example-123', '', '']]), /Example-123/);
  const records = [['San Diego', 'California', 'San Diego County']];
  assert.equal(postalCityComment('SAN DIEGO', '92108', records), '');
  assert.equal(postalCityComment('San Diego County', '92108', records), '');
  assert.equal(postalCityComment('Madrid', '92108', undefined), '');
  assert.match(postalCityComment('Madrid', '92108', records), /San Diego/);
  assert.equal(postalCityComment('Moscow', '101000', [['Москва', 'Москва', '']]), '');
  assert.equal(postalCityComment('UTAMYSH VILLAGE', '368556', [['Utamysh', 'Dagestan', '']], 'RU'), '');
  assert.equal(postalCityComment('VILLAGE OF UTAMYSH', '368556', [['Utamysh', '', '']], 'RU'), '');
  assert.match(postalCityComment('OTHER VILLAGE', '368556', [['Utamysh', '', '']], 'RU'), /Utamysh/);
  assert.equal(postalCityComment('Novosibirsk', '630049', [['Новосибирск 49', 'Новосибирская Область', '']]), '');
  assert.match(postalCityComment('Kazan', '101000', [['Москва', 'Москва', '']]), /Moskva/);
  assert.equal(postalCityComment('SIDI DIVAMI', '0159', [['Tbilisi', 'Dighomi', ''], ['თბილისი', '', '']]),
    'Индекс 0159 указан для: Tbilisi. Проверьте город и индекс.');
});

test('reads the bundled country data and skips missing codes', async () => {
  const original = globalThis.fetch;
  globalThis.fetch = async url => new Response(await readFile(url));
  try {
    let checks = 0;
    assert.equal(await checkPostalCity('BAKU', 'AZ1142', 'AZ'), '');
    assert.equal(await checkPostalCity('BAKU', '1142', 'AZ'), '');
    assert.match(await checkPostalCity('GANJA', 'AZ1142', 'AZ'), /Baki/);
    assert.equal(await checkPostalCity('BALASHIKHA', '143922', 'RU'), '');
    assert.match(await checkPostalCity('KAZAN', '143922', 'RU'), /Заря|Zarya/i);
    assert.equal(await checkPostalCity('San Diego', '92108', 'US', () => checks++), '');
    assert.equal(checks, 1);
    assert.match(await checkPostalCity('Madrid', '92108', 'US'), /San Diego/);
    assert.equal(await checkPostalCity('Tbilisi', '0159', 'GE'), '');
    assert.equal(await checkPostalCity('Didi Dighomi', '0159', 'GE'), '');
    assert.match(await checkPostalCity('SIDI DIVAMI', '0159', 'GE'), /Tbilisi/);
    assert.equal(await checkPostalCity('San Diego', '00000', 'US', () => checks++), '');
    assert.equal(checks, 1);
  } finally { globalThis.fetch = original; }
});

test('accepts a listed postal locality alongside its parent city', async () => {
  const entries = [{ question: 'Employer Address', answer: 'EIKSTRAAT 85A, GENT, OOSTAKKER, 9041, BELGIUM' }];
  const [address] = collectPostalAddresses(entries);
  assert.equal(address.city, 'GENT');
  assert.equal(postalCityComment(address.city, address.postal, [['Oostakker', 'Flanders', 'East Flanders']], 'BE', address.localities), '');
  assert.match(postalCityComment('BRUSSELS', '9041', [['Oostakker', 'Flanders', 'East Flanders']], 'BE'), /Oostakker/);
});
