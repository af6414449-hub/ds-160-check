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
