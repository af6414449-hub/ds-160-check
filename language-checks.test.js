import test from 'node:test';
import assert from 'node:assert/strict';
import { addLanguageSpellingChecks, addRussianLanguageCheck, languageCode } from './language-checks.js';

test('checks language spelling independently of connections to Russia', () => {
  const entries = [{ question: 'Language Name (1)', answer: 'ENGLISH' },
    { question: 'Language Names (2)', answer: 'RUSSIAN; ENGLSIH' },
    { question: 'Language Name (3)', answer: 'DOES NOT APPLY' }];
  addLanguageSpellingChecks(entries);
  assert.ok(entries[0].checks.has('Написание языка по словарю'));
  assert.equal(entries[0].comment, undefined);
  assert.match(entries[1].comment, /ENGLSIH/);
  assert.equal(entries[2].checks, undefined);
});

test('recognizes English names and common variants', () => {
  for (const name of ['RUSSIAN', 'Russian language', 'Russian (Russia)', 'Русский'])
    assert.equal(languageCode(name), 'rus');
  assert.equal(languageCode('Russian Sign Language'), 'rsl');
  assert.equal(languageCode('Farsi'), 'fas');
  assert.equal(languageCode('Mandarin Chinese'), 'cmn');
});

test('asks about Russian only when a relevant field mentions Russia', () => {
  for (const question of ['Home Address', 'Mailing Address', 'Present Employer or School Address',
    'Employer Address', 'Address of Institution', 'Country/Region of Origin (Nationality)',
    'Other Permanent Resident Country/Region']) {
    const entries = [{ question, answer: question.includes('Address') ? '10 MAIN ST, MOSCOW, RUSSIA' : 'RUSSIA' },
      { question: 'Language Name (1)', answer: 'ENGLISH' }];
    addRussianLanguageCheck(entries);
    assert.match(entries[1].comment, /Russian/);
  }
  const entries = [{ question: 'Country/Region of Birth', answer: 'MOSCOW, RUSSIA' },
    { question: 'Language Name (2)', answer: 'ENGLISH; RUSSIAN' }];
  addRussianLanguageCheck(entries);
  assert.equal(entries[1].comment, undefined);
  entries[0] = { question: 'Home Address', answer: 'MOSCOW, RUSSIA' };
  addRussianLanguageCheck(entries);
  assert.equal(entries[1].comment, undefined);
  assert.ok(entries[1].checks.has('Русский язык при связи с Россией'));
});

test('handles separately extracted address components', () => {
  const entries = [{ question: 'Language Name (1)', answer: 'ENGLISH' }];
  addRussianLanguageCheck(entries, [
    { question: 'Address of Institution', answer: '10 MAIN ST' },
    { question: 'City', answer: 'MOSCOW' },
    { question: 'Country/Region', answer: 'RUSSIA' },
  ]);
  assert.match(entries[0].comment, /Russian/);
});

test('Russian language hints never appear on citizenship or address fields', () => {
  const nationality = { question: 'Country/Region of Origin (Nationality)', answer: 'RUSSIA' };
  const language = { question: 'Language Name (1)', answer: 'ENGLISH' };
  addRussianLanguageCheck([nationality, language]);
  assert.ok(!nationality.comment);
  assert.match(language.comment, /Russian/);
  addRussianLanguageCheck([nationality]);
  assert.ok(!nationality.comment);
});
