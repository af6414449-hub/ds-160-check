import test from 'node:test';
import assert from 'node:assert/strict';
import { formatComments, formatFieldComments, formatDocumentComments } from './comment-format.js';

test('formats each field independently, including comparison comments', () => {
  assert.equal(formatComments(), '');
  assert.equal(formatComments('Один.'), 'Один.');
  assert.equal(formatComments('Первый.\nВторой.', ['Третий.', 'Первый.']),
    '1. Первый.\n2. Второй.\n3. Третий.');
  assert.equal(formatComments('1. Один.'), 'Один.');
});

test('batch field comments are numbered on separate lines only when multiple', () => {
  assert.equal(formatFieldComments('Passport', 'Первый.', ['Второй.', 'Первый.']),
    'Passport\n1. Первый.\n2. Второй.');
  assert.equal(formatFieldComments('Passport', 'Один.'), 'Passport — Один.');
  assert.equal(formatFieldComments('Passport', ''), '');
});

test('batch summary numbers each comment with its field across one document', () => {
  const fields = [
    { question: 'Facebook (1)', values: ['1. Лимит.\n2. Регистр.', ['Лимит.']] },
    { question: 'School Address', values: ['Адрес.'] },
    { question: 'Empty', values: [''] },
  ];
  assert.equal(formatDocumentComments(fields),
    '1. Facebook (1) — Лимит.\n2. Facebook (1) — Регистр.\n3. School Address — Адрес.');
  assert.equal(formatDocumentComments([{ question: 'Name', values: ['Проверка.'] }]), 'Name — Проверка.');
  assert.equal(formatDocumentComments([]), '');
});
