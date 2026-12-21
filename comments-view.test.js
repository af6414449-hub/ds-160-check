import test from 'node:test';
import assert from 'node:assert/strict';
import { includeInComments, isShortMarriageExplanation } from './comments-view.js';

const includes = (section, question, answer = '', extra = {}) => includeInComments({ section, question, answer, ...extra });
test('includes current and additional social accounts in Address', () => {
  assert.equal(includes('Address', 'Home Address'), true);
  assert.equal(includes('Address', 'Facebook (1)', '', { socialMedia: true }), true);
  assert.equal(includes('Address', 'Additional Social Media Platform (1)'), true);
  assert.equal(includes('Address', 'Have you used additional social media platforms in the last five years?'), false);
});

test('short marriage-ended answers are not highlighted or included in comments', () => {
  assert.equal(isShortMarriageExplanation('How Marriage Ended', 'DIVORCE'), true);
  assert.equal(isShortMarriageExplanation('How did your marriage end?', '—'), true);
  assert.equal(isShortMarriageExplanation('How Marriage Ended', 'LEGAL DIVORCE'), false);
  assert.equal(includeInComments({ question: 'How Marriage Ended', answer: 'DIVORCE' }, { longText: true }), false);
  assert.equal(isShortMarriageExplanation('Briefly Describe your Duties', 'MANAGER'), false);
});
test('selects work and education fields and all annotated or long answers', () => {
  assert.equal(includes('Present Occupation', 'Primary Occupation', 'OTHER'), false);
  assert.equal(includes('Present Occupation', 'Primary Occupation', 'ENGINEER'), true);
  for (const field of ['Specify Other', 'Present Employer or School Name', 'Present Employer or School Address', 'Start Date', 'Monthly Salary in Local Currency (if employed)']) {
    assert.equal(includes('Present Occupation', field), true);
  }
  assert.equal(includes('Previous Occupation', 'Employer Name (2)'), true);
  assert.equal(includes('Previous Occupation', 'Employment Date From / Employment Date To'), true);
  assert.equal(includes('Education', 'Any education field'), true);
  assert.equal(includes('Additional', 'Language Name (3)'), true);
  assert.equal(includes('Additional', 'Country/Region (2)'), true);
  assert.equal(includeInComments({ section: 'Security', question: 'Question' }, { hasComment: true }), true);
  assert.equal(includeInComments({ section: 'Travel', question: 'Explain' }, { longText: true }), true);
});
test('never shows hidden fields in the comments view', () => {
  assert.equal(includeInComments({ section: 'Education', question: 'Have you attended?', hiddenField: true }), false);
  assert.equal(includeInComments({ section: 'Security', question: 'Explain', hiddenField: true }, { hasComment: true, longText: true }), false);
});

test('includes all visible SEVIS and Location and Assistance fields in the summary', () => {
  for (const [section, question] of [
    ['SEVIS', 'SEVIS Information'],
    ['Location and Assistance', 'Current Location'],
    ['Location and Assistance', 'Did anyone assist you in filling out this application?'],
  ]) {
    assert.equal(includes(section, question), true);
    assert.equal(includes(section, question, '', { hiddenField: true }), false);
  }
});

test('includes nationality, family status, sponsor and US travel history in brief view', () => {
  for (const [section, question] of [
    ['Personal Information', 'Country/Region of Origin (Nationality)'],
    ['Personal Information', 'Other Country/Region of Origin (Nationality)(1)'],
    ['Personal Information', 'Do you hold or have you held any nationality other than the one indicated above on nationality?'],
    ['Personal Information', 'Sex / Marital Status'],
    ['Travel', 'Trip Paid By'],
    ['Previous Travel', 'Have you ever been in the U.S.?'],
    ['Previous Travel', 'Have you ever been issued a U.S. Visa?'],
    ['Previous Travel', 'Have you ever been refused a U.S. visa, or been refused admission to the United States?'],
    ['Previous Travel', 'Date of Arrival in U.S. / Arrival City / Date of Departure from U.S. / Departure City'],
  ]) {
    assert.equal(includes(section, question), true, question);
    assert.equal(includes(section, question, '', { hiddenField: true }), false, question);
  }
  assert.equal(includes('Travel', 'Purpose of Trip to the U.S. (1) / Specify'), false);
});

test('includes permanent residence countries with CEAC indices', () => {
  for (const question of [
    'Are you a permanent resident of a country/region other than your country/region of origin (nationality) indicated above?',
    'Other Permanent Resident Country/Region',
    'Other Permanent Resident Country/Region (1)',
    'Other Permanent Resident Country/Region (2)',
  ]) {
    assert.equal(includes('Personal Information', question), true);
    assert.equal(includes('Personal Information', question, '', { hiddenField: true }), false);
  }
});

test('includes the travel companions question and indexed companions in brief view', () => {
  for (const question of ['Other Persons Traveling with You', 'Person Traveling with You (1)', 'Person Traveling with You (2)']) {
    assert.equal(includes('Travel', question), true);
    assert.equal(includes('Travel', question, '', { hiddenField: true }), false);
  }
  assert.equal(includes('Travel', 'Persons Traveling with You'), false);
  assert.equal(includes('Friends', 'Name (1)'), false);
});

test('shows petition and every visible commented field in brief view', () => {
  assert.equal(includes('Previous Travel', 'Has anyone ever filed an immigrant petition on your behalf with the United States Citizenship and Immigration Services? / Explain'), true);
  assert.equal(includeInComments({ question: 'How did the marriage end?', answer: 'DIVORCE' }, { hasComment: true }), true);
  assert.equal(includeInComments({ question: 'Other', hiddenField: true }, { hasComment: true }), false);
});
