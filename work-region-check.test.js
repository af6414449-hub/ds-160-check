import test from 'node:test';
import assert from 'node:assert/strict';
import { addWorkRegionCheck } from './work-region-check.js';

function run(homeRegion, workRegion, homeCountry = 'RUSSIA', workCountry = 'RUSSIA') {
  const source = [
    { question: 'Home Address (Line 1)', answer: '1 MAIN ST', order: 1 },
    { question: 'City', answer: 'MOSCOW', order: 2 },
    { question: 'State/Province', answer: homeRegion, order: 3 },
    { question: 'Country/Region', answer: homeCountry, order: 4 },
    { question: 'Present Employer or School Address', answer: '2 MAIN ST', order: 5 },
    { question: 'City', answer: 'KHIMKI', order: 6 },
    { question: 'State/Province', answer: workRegion, order: 7 },
    { question: 'Country/Region', answer: workCountry, order: 8 }
  ];
  const entries = [
    { question: 'Home Address', answer: '1 MAIN ST', order: 1 },
    { question: 'Present Employer or School Address', answer: '2 MAIN ST', order: 5 }
  ];
  addWorkRegionCheck(entries, source);
  return entries;
}

test('compares regions even when cities differ', () => {
  assert.equal(run('MOSCOW REGION', 'MOSKOVSKAYA OBLAST')[1].comment, undefined);
  assert.match(run('MOSCOW REGION', 'TVER REGION')[1].comment, /Регион работы отличается/);
  assert.ok(run('MOSCOW REGION', 'TVER REGION')[1].checks.size);
});

test('skips missing regions and distinguishes countries', () => {
  assert.equal(run('DOES NOT APPLY', 'MOSCOW REGION')[1].comment, undefined);
  assert.equal(run('MOSCOW REGION', '')[1].comment, undefined);
  assert.match(run('GEORGIA', 'GEORGIA', 'UNITED STATES OF AMERICA', 'GEORGIA')[1].comment, /Регион работы отличается/);
});
