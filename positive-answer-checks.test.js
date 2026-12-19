import test from 'node:test';
import assert from 'node:assert/strict';
import { addPositiveAnswerChecks, isHiddenSecurityAnswer } from './positive-answer-checks.js';

test('all Security questions answered NO are treated as hidden', () => {
  assert.equal(isHiddenSecurityAnswer('Have you ever been the subject of a removal or deportation hearing?', 'Security', 'NO'), true);
  assert.equal(isHiddenSecurityAnswer('Have you attended a public elementary school on student status?', 'Security', 'NO'), true);
  assert.equal(isHiddenSecurityAnswer('Have you ever been arrested?', 'Security', 'YES'), false);
  assert.equal(isHiddenSecurityAnswer('Explain', 'Security', 'NO'), false);
  assert.equal(isHiddenSecurityAnswer('Have you traveled?', 'Travel', 'NO'), false);
});

test('flags affirmative security and specified questions, including explanations', () => {
  const entries = [
    { question: 'Have you ever been arrested or convicted? / Explain', section: 'Security', answer: 'YES; DETAILS' },
    { question: 'Do you have any specialized skills or training, such as firearms?', section: 'Additional', answer: 'YES; DETAILS' },
    { question: 'Have you ever served in, been a member of, or been involved with a paramilitary unit?', section: 'Additional', answer: 'YES' },
    { question: 'Do you belong to a clan or tribe?', section: 'Additional', answer: 'YES' },
    { question: 'Has anyone ever filed an immigrant petition on your behalf with the United States Citizenship and Immigration Services? / Explain', section: 'Previous Travel', answer: 'YES; DETAILS' },
    { question: 'Have you ever been arrested?', section: 'Security', answer: 'NO' },
    { question: 'Have you ever been issued a U.S. Visa?', section: 'Previous Travel', answer: 'YES' },
    { question: 'Explain', section: 'Security', answer: 'YES' },
  ];
  addPositiveAnswerChecks(entries);
  addPositiveAnswerChecks(entries);
  for (const entry of entries.slice(0, 5)) assert.match(entry.comment, /Ответ YES/);
  for (const entry of entries.slice(5)) assert.equal(entry.comment, undefined);
  assert.equal(entries[0].comment.match(/Ответ YES/g).length, 1);
});
