import test from 'node:test';
import assert from 'node:assert/strict';
import { formatComments, formatFieldComments, formatDocumentComments, listCommentMessage, formatListClipboard, formatDocumentClipboard, documentCommentEntries } from './comment-format.js';

test('clipboard starts with the document label and original filename', () => {
  assert.equal(formatDocumentClipboard('Name, F1, City', 'original.pdf', [
    { question: 'Facebook (1)', message: 'Проверьте ссылку.' },
  ]), 'Name, F1, City\noriginal.pdf\nFacebook (1): проверьте ссылку.');
});

test('copy time is included only with comments', () => {
  const date = new Date(2026, 11, 19, 12, 10);
  assert.equal(formatDocumentClipboard('Name', 'file.pdf', [{ question: 'Field', message: 'Проверьте.' }], date),
    'Name\nfile.pdf\nField: проверьте.\n19.12.2026 12:10');
  assert.equal(formatDocumentClipboard('Name', 'file.pdf', [], date), 'Name\nfile.pdf\nКомментариев нет');
});

test('clipboard preserves individual social network comments', () => {
  const entries = documentCommentEntries([
    { question: 'Facebook (1)', values: ['Проверьте ссылку.', 'Достигнут лимит.'] },
    { question: 'Instagram (2)', values: ['Проверьте профиль.'] },
  ]);
  assert.equal(formatListClipboard(entries), '1. Facebook (1): проверьте ссылку.\n2. Facebook (1): достигнут лимит.\n3. Instagram (2): проверьте профиль.');
  assert.equal(formatListClipboard([]), 'Комментариев нет');
});

test('lowercases sentence openings in list comments while preserving names and abbreviations', () => {
  assert.equal(listCommentMessage('Проверьте адрес. Сверьте данные.'), 'проверьте адрес. Сверьте данные.');
  assert.equal(listCommentMessage('Не указан номер.'), 'не указан номер.');
  for (const text of ['Москва указана в адресе.', 'МВД выдало паспорт.', 'USA is listed.', 'Россия указана.'])
    assert.equal(listCommentMessage(text), text);
});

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

test('groups only multiple social warnings in the document list', async () => {
  const { batchDocumentCommentEntries } = await import('./comment-format.js');
  const fields = [
    { question: 'Facebook (1)', socialMedia: true, values: ['Лимит.', 'Регистр.'] },
    { question: 'Email Address', values: ['Формат.'] },
    { question: 'Instagram (2)', socialMedia: true, values: ['Ссылка.'] }
  ];
  assert.deepEqual(batchDocumentCommentEntries(fields), [
    { question: 'Соцсети', message: '3 комментария.' },
    { question: 'Email Address', message: 'Формат.' }
  ]);
  assert.deepEqual(batchDocumentCommentEntries([fields[0], fields[1]]), [
    { question: 'Facebook (1)', message: 'Лимит.' },
    { question: 'Facebook (1)', message: 'Регистр.' },
    { question: 'Email Address', message: 'Формат.' },
  ]);
  assert.deepEqual(batchDocumentCommentEntries([{ ...fields[0], values: ['Лимит.'] }]),
    [{ question: 'Facebook (1)', message: 'Лимит.' }]);
  assert.equal(batchDocumentCommentEntries([{ question: 'Social', socialMedia: true,
    values: [Array.from({ length: 11 }, (_, i) => String(i))] }])[0].message, '11 комментариев.');
});
