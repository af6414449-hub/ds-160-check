import test from 'node:test';
import assert from 'node:assert/strict';
import { addPlaceholderComments, placeholderComment } from './placeholder-checks.js';

test('flags whole placeholder answers in text fields', () => {
  for (const q of ['Course of Study', 'Name of Institution (1)', 'Present Employer or School', 'Employer Name (2)', 'Charitable Organization (1)']) {
    assert.ok(placeholderComment(q, 'Not completed'), q);
    assert.ok(placeholderComment(q, 'DOES NOT APPLY'), q);
  }
  assert.ok(placeholderComment('Job Title', 'NET'));
  assert.equal(placeholderComment('Name of Institution', 'NET UNIVERSITY'), '');
  assert.equal(placeholderComment('Name of Institution', 'SECONDARY SCHOOL NO 72'), '');
});

test('preserves valid radio and optional values', () => {
  assert.equal(placeholderComment('Have you traveled?', 'NET'), '');
  assert.equal(placeholderComment('State/Province', 'DOES NOT APPLY'), '');
  assert.equal(placeholderComment('Email Address', 'DO NOT KNOW'), '' /* handled as a text placeholder below */);
});

test('flags single and repeated Latin letters only as complete text answers', () => {
  for (const value of ['V', 'VV', 'VVV', 'AA', 'ZZZ', 'bbb'])
    assert.ok(placeholderComment('Course of Study', value), value);
  for (const value of ['VVV UNIVERSITY', 'ABC', 'AVV', 'VVV123'])
    assert.equal(placeholderComment('Course of Study', value), '', value);
  assert.equal(placeholderComment('Have you traveled?', 'V'), '');
});

test('checks original values when displayed fields are combined', () => {
  const entries = [{ question: 'School Name and Major 1', answer: 'COMPUTER SCIENCE', order: 10 }];
  addPlaceholderComments(entries, [{ question: 'Name of School', answer: 'DOES NOT APPLY', order: 10 },
    { question: 'Course of Study', answer: 'COMPUTER SCIENCE', order: 11 }]);
  assert.match(entries[0].comment, /названия/);
});
test('records placeholder checks for every social platform regardless of its label', () => {
  const entries = [
    { question: 'Instagram (1)', answer: 'instagram_user', socialMedia: true },
    { question: 'VKontakte (VK) (2)', answer: 'vk_user', socialMedia: true },
    { question: 'Social Media (3)', answer: 'UNKNOWN', socialMedia: true },
  ];
  addPlaceholderComments(entries);
  for (const entry of entries) assert.ok(entry.checks.has('Значения-заглушки'));
  assert.match(entries[2].comment, /заглушку/);
});
