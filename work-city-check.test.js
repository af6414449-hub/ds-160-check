import test from 'node:test';
import assert from 'node:assert/strict';
import { addWorkCityCheck } from './work-city-check.js';

function run(homeCity, workCity, homeCountry = 'RUSSIA', workCountry = 'RUSSIA') {
  const source = [
    { question: 'Home Address (Line 1)', answer: '1 MAIN ST', order: 1 },
    { question: 'City', answer: homeCity, order: 2 },
    { question: 'Country/Region', answer: homeCountry, order: 3 },
    { question: 'Present Employer or School Address', answer: '2 MAIN ST', order: 4 },
    { question: 'City', answer: workCity, order: 5 },
    { question: 'Country/Region', answer: workCountry, order: 6 }
  ];
  const entries = [
    { question: 'Home Address', answer: '1 MAIN ST', order: 1 },
    { question: 'Present Employer or School Address', answer: '2 MAIN ST', order: 4 }
  ];
  addWorkCityCheck(entries, source);
  return entries;
}
test('comments on work address only when cities differ', () => {
  const [home, work] = run('MOSCOW', 'KAZAN');
  assert.match(work.comment, /Город работы отличается/);
  assert.equal(home.comment, undefined);
  assert.ok(work.checks.size);
});
test('accepts alternate names and ignores missing cities', () => {
  assert.equal(run('MOSCOW', 'MOSKVA')[1].comment, undefined);
  assert.equal(run('VIENNA', 'WIEN', 'AUSTRIA', 'AUSTRIA')[1].comment, undefined);
  assert.equal(run('SAINT PETERSBURG', 'ST. PETERSBURG')[1].comment, undefined);
  assert.equal(run('MOSCOW', 'DOES NOT APPLY')[1].comment, undefined);
});
