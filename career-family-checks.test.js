import test from 'node:test';
import assert from 'node:assert/strict';
import { addCareerFamilyChecks } from './career-family-checks.js';

function fixture(pairs) {
  const rows = pairs.map(([question, answer, sourceSection], order) => ({ question, answer, order, sourceSection }));
  return { rows, entries: rows.map(row => ({ ...row })) };
}
const today = new Date(2026, 11, 17);

test('does not request secondary education when studies started by age 16', () => {
  for (const [start, expected] of [['31 AUGUST 2017', false], ['01 SEPTEMBER 2017', true], ['01 SEPTEMBER 2016', false]]) {
    const { rows, entries } = fixture([
      ['Date of Birth', '01 SEPTEMBER 2000'], ['Name of Institution (1)', 'EXAMPLE UNIVERSITY'],
      ['Date of Attendance From', start], ['Date of Attendance To', '01 JUNE 2021'],
    ]);
    addCareerFamilyChecks(entries, rows, today);
    assert.equal(Boolean(entries[1].comment), expected, start);
  }
});

test('checks current work dates, duties and repeated occupation', () => {
  const { rows, entries } = fixture([
    ['Date of Birth', '01 JANUARY 2000'], ['Primary Occupation', 'OTHER'],
    ['Specify Other', 'MANAGER'], ['Present Employer or School Name', 'MANAGER'],
    ['Start Date', '01 JANUARY 2030'], ['Briefly Describe your Duties', 'MANAGE STAFF'],
  ]);
  addCareerFamilyChecks(entries, rows, today);
  assert.match(entries[2].comment, /Должность/);
  assert.match(entries[3].comment, /работодателя/);
  assert.match(entries[4].comment, /будущем/);
  assert.match(entries[5].comment, /очень короткое/);
});

test('marks early work and excludes study from the age rule', () => {
  for (const occupation of ['ENGINEER', 'STUDENT']) {
    const { rows, entries } = fixture([['Date of Birth', '01 JANUARY 2000'],
      ['Primary Occupation', occupation], ['Present Employer or School Name', 'SCHOOL'],
      ['Start Date', '01 JANUARY 2014']]);
    addCareerFamilyChecks(entries, rows, today);
    assert.equal(Boolean(entries[3].comment), occupation === 'ENGINEER');
    assert.equal(Boolean(entries[0].comment), occupation === 'ENGINEER');
  }
});

test('compares previous employers by name, address, dates and phone', () => {
  const { rows, entries } = fixture([
    ['Employer Name (1)', 'ALPHA'], ['Employer Address', '10 MAIN ST'], ['Telephone Number', '+1 212 555 1234'],
    ['Employment Date From', 'JANUARY 2020'], ['Employment Date To', 'DECEMBER 2022'],
    ['Briefly describe your duties', 'MANAGED TEAM'],
    ['Employer Name (2)', 'BETA'], ['Employer Address', '20 MAIN ST'], ['Telephone Number', '+1 212 555 1234'],
    ['Employment Date From', 'JANUARY 2021'], ['Employment Date To', 'DECEMBER 2023'],
    ['Employer Name (3)', 'ALPHA'], ['Employer Address', '10 MAIN ST'], ['Telephone Number', '+1 212 555 1234'],
    ['Employment Date From', 'JANUARY 2020'], ['Employment Date To', 'DECEMBER 2022'],
  ]);
  addCareerFamilyChecks(entries, rows, today);
  assert.match(entries[0].comment, /повтор/);
  assert.match(entries[11].comment, /повтор/);
  assert.match(entries[2].comment, /Телефон/);
  assert.match(entries[8].comment, /Телефон/);
  assert.match(entries[5].comment, /очень короткое/);
  assert.ok(!entries[3].comment);
});

test('checks family dates, possible maiden name and repeated US arrivals', () => {
  const { rows, entries } = fixture([
    ['Name Provided', 'IVANOV, IVAN'], ['Date of Birth', '01 JANUARY 2000'],
    ['Father', 'IVANOV, PETR; 01 JANUARY 1990'], ['Spouse', 'IVANOVA, OLGA'],
    ['Date of Marriage', '01 JANUARY 2020'], ['Date Marriage Ended', '01 JANUARY 2019'],
    ["Former Spouse's Name (1)", 'SMITH, JANE; 01 MAY 1990'],
    ["Former Spouse's Name (2)", 'SMITH, JANE; 01 MAY 1990'],
    ['Date Arrived (1)', '01 MAY 2022'], ['Date Arrived (2)', '01 MAY 2022'],
  ]);
  entries[3].answer = 'IVANOV, OLGA'; rows[3].answer = entries[3].answer;
  addCareerFamilyChecks(entries, rows, today);
  for (const i of [1,2,3,4,5,6,7,8,9]) assert.ok(entries[i].comment, String(i));
  assert.match(entries[3].comment, /девичья/);
  assert.equal(entries[0].comment, undefined);
  assert.match(entries[2].comment, /Возраст/);
});
