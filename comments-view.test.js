import test from 'node:test';
import assert from 'node:assert/strict';
import { includeInComments } from './comments-view.js';

const includes = (section, question, answer = '', extra = {}) => includeInComments({ section, question, answer, ...extra });
test('includes current and additional social accounts in Address', () => {
  assert.equal(includes('Address', 'Facebook (1)', '', { socialMedia: true }), true);
  assert.equal(includes('Address', 'Additional Social Media Platform (1)'), true);
  assert.equal(includes('Address', 'Have you used additional social media platforms in the last five years?'), false);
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
