import test from 'node:test';
import assert from 'node:assert/strict';
import { timelineDate, calendarDuration, careerTimeline, careerGaps, formatCareerDuration, formatMobileCareerDuration, formatWideCareerDuration, careerGapComments } from './career-timeline.js';

test('formats wide gap durations in days, months and decimal years', () => {
  for (const [months, days, expected] of [
    [0, 5, '5 д.'], [11, 20, '11 мес.'], [12, 0, '1 г.'],
    [18, 0, '1,5 г.'], [25, 0, '2,1 г.'],
  ]) assert.equal(formatWideCareerDuration({ months, days }), expected);
});

test('formats compact mobile gap durations', () => {
  for (const [months, days, expected] of [
    [0, 3, '3 д.'], [10, 4, '10 м.'], [12, 0, '1 г.'],
    [18, 0, '1 г.'], [18, 1, '1+ г.'], [24, 0, '2 г.'], [31, 0, '2+ г.'],
  ]) assert.equal(formatMobileCareerDuration({ months, days }), expected);
});

test('calculates calendar months and remaining days', () => {
  const date = value => timelineDate(value).date;
  assert.deepEqual(calendarDuration(date('14 JANUARY 2024'), date('16 APRIL 2024')), { months: 3, days: 2 });
  assert.deepEqual(calendarDuration(date('31 JANUARY 2024'), date('29 FEBRUARY 2024')), { months: 1, days: 0 });
  assert.equal(timelineDate('31 FEBRUARY 2024'), null);
  assert.equal(timelineDate('SEPTEMBER 1993').monthOnly, true);
});

test('collects current work, previous employers, education and service', () => {
  const source = [
    ['Primary Occupation', 'OTHER'], ['Specify Other', 'MANAGER'], ['Present Employer or School Name', 'CURRENT CO'], ['Start Date', '15 SEPTEMBER 2026'],
    ['Employer Name (1)', 'PREVIOUS CO'], ['Employment Date From', 'JANUARY 2022'], ['Employment Date To', 'AUGUST 2026'],
    ['Name of Institution (1)', 'UNIVERSITY'], ['Date of Attendance From', 'SEPTEMBER 2015'], ['Date of Attendance To', 'JUNE 2019'],
    ['Service (1)', '—'], ['Date of Service From', '15 MAY 2013'], ['Date of Service To', '15 MAY 2014'],
  ].map(([question, answer], order) => ({ question, answer, order }));
  const items = careerTimeline(source, new Date(2026, 11, 17));
  assert.deepEqual(items.map(item => [item.kind, item.name]), [
    ['present', 'CURRENT CO'], ['work', 'PREVIOUS CO'], ['education', 'UNIVERSITY'], ['service', 'Служба'],
  ]);
  assert.equal(items[0].ongoing, true);
});

test('gaps use the union of periods and clip at the five-year boundary', () => {
  const period = (start, end) => ({ start: timelineDate(start), end: timelineDate(end) });
  const gaps = careerGaps([
    period('01 JANUARY 2018', '01 JANUARY 2020'),
    period('01 JANUARY 2019', '01 JANUARY 2020'),
    period('01 AUGUST 2022', '01 JANUARY 2024'),
    period('01 JANUARY 2023', '01 JANUARY 2025'),
  ], new Date(2026, 11, 17));
  assert.deepEqual(gaps.map(gap => [gap.start.toISOString().slice(0, 10), gap.end.toISOString().slice(0, 10), gap.warning]), [
    ['2020-01-02', '2021-12-17', false],
    ['2021-12-17', '2022-08-01', true],
    ['2025-01-02', '2026-12-17', true],
  ]);
});

test('formats years and remaining months and days', () => {
  assert.equal(formatCareerDuration({ months: 71, days: 2 }), '5 г. 11 мес. 2 д.');
  assert.equal(formatCareerDuration({ months: 13, days: 1 }), '1 г. 1 мес. 1 д.');
  assert.equal(formatCareerDuration({ months: 0, days: 0 }), '0 д.');
});

test('adjacent month-only periods and six-month gaps do not warn', () => {
  const period = (start, end) => ({ start: timelineDate(start), end: timelineDate(end) });
  const gaps = careerGaps([
    period('JANUARY 2025', 'JUNE 2025'),
    period('JULY 2025', '31 JULY 2025'),
    period('31 JANUARY 2026', '01 FEBRUARY 2026'),
  ], new Date(2026, 1, 1));
  assert.equal(gaps.length, 2);
  assert.equal(gaps[1].warning, false);
});

test('list comments include only long gaps within the recent five years', () => {
  const source = [
    ['Name of Institution (1)', 'SCHOOL'], ['Date of Attendance From', 'JANUARY 2015'], ['Date of Attendance To', 'JUNE 2020'],
    ['Employer Name (1)', 'COMPANY'], ['Employment Date From', 'JANUARY 2023'], ['Employment Date To', 'DECEMBER 2026'],
  ].map(([question, answer], order) => ({ question, answer, order }));
  const comments = careerGapComments(source, new Date(2026, 11, 17));
  assert.equal(comments.length, 1);
  assert.match(comments[0], /17\.12\.2021.*31\.12\.2022/);
  assert.doesNotMatch(comments[0], /красн/iu);
  assert.deepEqual(careerGapComments([], new Date(2026, 11, 17)), []);
});

test('a gap before two completed jobs is not a warning or a list comment', () => {
  const source = [
    ['Name of Institution (1)', 'UNIVERSITY'], ['Date of Attendance From', 'SEPTEMBER 2013'], ['Date of Attendance To', 'JUNE 2019'],
    ['Employer Name (1)', 'MEDLIGA'], ['Employment Date From', '05 SEPTEMBER 2022'], ['Employment Date To', '05 JULY 2023'],
    ['Employer Name (2)', 'ALYDZHI'], ['Employment Date From', '03 AUGUST 2023'], ['Employment Date To', '01 FEBRUARY 2024'],
    ['Primary Occupation', 'OTHER'], ['Present Employer or School Name', 'HEALTHY WORLD'], ['Start Date', '08 FEBRUARY 2024'],
  ].map(([question, answer], order) => ({ question, answer, order }));
  const today = new Date(2026, 11, 17);
  const items = careerTimeline(source, today);
  assert.ok(careerGaps(items, today).some(gap => gap.recent && gap.duration.months > 6));
  assert.ok(careerGaps(items, today).every(gap => !gap.warning));
  assert.deepEqual(careerGapComments(source, today), []);
  const withoutSecondJob = items.filter(item => item.name !== 'ALYDZHI');
  assert.ok(careerGaps(withoutSecondJob, today).some(gap => gap.warning));
});
