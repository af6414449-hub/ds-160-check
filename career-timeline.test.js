import test from 'node:test';
import assert from 'node:assert/strict';
import { timelineDate, calendarDuration, careerTimeline } from './career-timeline.js';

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
