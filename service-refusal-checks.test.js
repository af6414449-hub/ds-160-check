import test from 'node:test';
import assert from 'node:assert/strict';
import { addServiceChecks, addRefusalTravelCheck, addVisitedCountryChecks } from './service-refusal-checks.js';

test('flags the exact CEAC North Korea label only in visited countries', () => {
  const rows = [
    { question: 'Country/Region (2)', section: 'Additional', answer: 'JAPAN; KOREA, DEMOCRATIC REPUBLIC OF (NORTH)' },
    { question: 'Country/Region (1)', section: 'Additional', answer: 'KOREA, REPUBLIC OF (SOUTH)' },
    { question: 'Country/Region', section: 'Address', answer: 'KOREA, DEMOCRATIC REPUBLIC OF (NORTH)' },
  ];
  addVisitedCountryChecks(rows);
  assert.match(rows[0].comment, /KOREA, DEMOCRATIC REPUBLIC OF \(NORTH\)/);
  assert.equal(rows[1].comment, undefined);
  assert.equal(rows[2].comment, undefined);
});

test('validates SEVIS ID and compares school and US contact addresses', () => {
  const entries = [
    { question: 'SEVIS ID', answer: 'N0038025584', order: 0 },
    { question: 'School Address', answer: '10 MAIN ST, BOSTON, MASSACHUSETTS 02110', section: 'SEVIS', order: 1 },
  ];
  const source = [
    { question: 'Contact Person Name in the U.S.', order: 5 },
    { question: 'Street Address', answer: '20 MAIN ST', order: 6 },
    { question: 'City', answer: 'BOSTON', order: 7 },
    { question: 'State/Province', answer: 'MA', order: 8 },
    { question: 'Postal Zone/ZIP Code', answer: '02110', order: 9 },
  ];
  addServiceChecks(entries, source);
  assert.equal(entries[0].comment, undefined);
  assert.match(entries[1].comment, /U.S. Contact Address/);
  entries[0].answer = 'N123456789';
  addServiceChecks(entries, []);
  assert.match(entries[0].comment, /латинскую N/);
});

const today = new Date(2026, 11, 17);
const sourceFor = explanation => [
  { question: 'Have you ever been refused a U.S. visa, or been refused admission to the United States, or withdrawn your application for admission at the port of entry?', answer: 'YES' },
  { question: 'Explain', answer: explanation },
];
const radio = () => ({ question: 'Have you traveled to any countries/regions within the last five years?', answer: 'NO', section: 'Additional' });

test('a missing suite alone does not contradict the US contact address', () => {
  const entries = [
    { question: 'School Address', answer: '2030 POWERS FERRY RD SE STE ATLANTA, GEORGIA 30339', section: 'SEVIS', order: 0 },
    { question: 'U.S. Contact Address', answer: '2030 POWERS FERRY RD SE STE 130 ATLANTA, GEORGIA 30339', order: 2 },
  ];
  const source = [{ question: 'Organization Name in the U.S.', order: 1 },
    { question: 'U.S. Contact Address', answer: entries[1].answer, order: 2 }];
  addServiceChecks(entries, source);
  assert.equal(entries[0].comment, undefined);
  assert.equal(entries[1].comment, undefined);
});

test('records the refusal travel check even without a refusal explanation', () => {
  for (const source of [[], [{ question: 'Have you ever been refused a U.S. visa, or been refused admission to the United States?', answer: 'NO' }], sourceFor('')]) {
    const entries = [radio()];
    addRefusalTravelCheck(entries, source, today);
    assert.ok(entries[0].checks.has('Страна и дата визового отказа за последние пять лет'));
    assert.equal(entries[0].comment, undefined);
  }
});

test('warns on the travel radio when there is no country list', () => {
  for (const explanation of ['Refused in Beijing in 2024', 'Moscow, 15 May 2023', 'Dubai, March 2025', 'Japan, 2024']) {
    const entries = [radio()];
    addRefusalTravelCheck(entries, sourceFor(explanation), today);
    assert.match(entries[0].comment, /Возможно/);
  }
});

test('targets the country list, skips listed countries and uncertain dates', () => {
  const entries = [{ ...radio(), order: 0 }, { question: 'Country/Region (2)', answer: 'JAPAN; RUSSIA', section: 'Additional', order: 2 },
    { question: 'Explain', order: 4 }];
  const source = explanation => sourceFor(explanation).map((row, i) => ({ ...row, order: 3 + i }));
  addRefusalTravelCheck(entries, source('Japan, 2024'), today);
  assert.equal(entries[1].comment, undefined);
  addRefusalTravelCheck(entries, source('Beijing, 2024'), today);
  assert.match(entries[1].comment, /China/);
  assert.equal(entries[0].comment, undefined);
  assert.equal(entries[2].comment, undefined);
  for (const explanation of ['Japan, 2020', 'Japan, 2021', 'Japan, December 2021', 'Japan, 2027', 'Japan, no date']) {
    const rows = [radio()];
    addRefusalTravelCheck(rows, sourceFor(explanation), today);
    assert.equal(rows[0].comment, undefined, explanation);
  }
});

test('associates countries only with nearby dates, including spaced date characters', () => {
  for (const explanation of ['Japan, 1 5 M A R C H 2 0 2 4', 'Japan refused on 15 MAR CH 20 24', '2 0 2 4 Japan']) {
    const rows = [radio()];
    addRefusalTravelCheck(rows, sourceFor(explanation), today);
    assert.match(rows[0].comment, /Japan/, explanation);
  }
  const rows = [radio()];
  addRefusalTravelCheck(rows, sourceFor('Japan was mentioned in an unrelated part of the explanation. The refusal was in 2024.'), today);
  assert.equal(rows[0].comment, undefined);
});
