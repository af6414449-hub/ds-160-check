export function commentMessages(...values) {
  return [...new Set(values.flat(Infinity)
    .filter(value => typeof value === 'string')
    .flatMap(value => value.split(/\r?\n/))
    .map(value => value.trim().replace(/^\d+\.\s+/, ''))
    .filter(Boolean))];
}

// Russian sentence openings used by the checks. Keep unknown names and
// uppercase abbreviations as written.
const commentOpenings = new Set([
  'Адрес', 'Возраст', 'Дата', 'Длина', 'Должность', 'Домашний', 'Достигнут',
  'Для', 'Гражданство', 'Город', 'Индекс', 'Историческое', 'Категория', 'Код',
  'Контактное', 'Место', 'Месячный', 'Название', 'Написание', 'Наличие',
  'Начало', 'Не', 'Номер', 'Описание', 'Ответ', 'Ожидаемый', 'Ошибка',
  'Перерыв', 'Платформа', 'По', 'Порядок', 'Почтовый', 'Проверка', 'Проверьте',
  'Похоже', 'Повтор', 'Повторяющиеся', 'Пройденные', 'Разница', 'Сверьте',
  'Скрыть', 'Складка', 'Скопировано', 'Совпадение', 'Соответствие', 'Срок',
  'Страна', 'Страны', 'Ссылки', 'Ссылка', 'Телефон', 'Указанный', 'Указанная', 'Уточните',
  'Формат', 'Фамилия', 'Имя', 'Пересечение', 'Периоды', 'Посещённые', 'Сравнение',
  'Расхождение', 'Обнаружено', 'Отсутствует', 'Совпадает', 'Отличается',
  'В', 'Во', 'Возможно', 'На', 'От', 'До', 'При', 'С', 'Внимательно',
]);

export function listCommentMessage(message) {
  return String(message || '').replace(/^([А-ЯЁ][а-яё]*)(?=\s|[.,:;!?«]|$)/u, word =>
    commentOpenings.has(word) ? word[0].toLocaleLowerCase('ru') + word.slice(1) : word);
}

export function formatComments(...values) {
  const messages = commentMessages(...values);
  return messages.length > 1
    ? messages.map((message, index) => `${index + 1}. ${message}`).join('\n')
    : messages[0] || '';
}

export function formatFieldComments(question, ...values) {
  const messages = commentMessages(...values);
  if (!messages.length) return '';
  if (messages.length === 1) return `${question} — ${messages[0]}`;
  return `${question}
${formatComments(messages)}`;
}

// Batch summaries number individual comments across the entire document.
export function documentCommentEntries(fields) {
  return fields.flatMap(({ question, values }) =>
    commentMessages(values).map(message => ({ question, message })));
}

export function formatDocumentComments(fields) {
  const lines = documentCommentEntries(fields).map(({ question, message }) => `${question} — ${message}`);
  return lines.length > 1
    ? lines.map((line, index) => `${index + 1}. ${line}`).join('\n')
    : lines[0] || '';
}

// Keep every field, including each social network, separate when copying.
export function formatListClipboard(entries) {
  if (!entries.length) return 'Комментариев нет';
  return entries.map(({ question, message }, index) =>
    (entries.length > 1 ? `${index + 1}. ` : '') + question + ': ' + listCommentMessage(message)
  ).join('\n');
}

export function formatDocumentClipboard(label, filename, entries, copiedAt, includeEmptyTime = false) {
  const lines = [label, filename, formatListClipboard(entries)];
  if ((entries.length || includeEmptyTime) && copiedAt instanceof Date && Number.isFinite(copiedAt.getTime())) {
    const pad = value => String(value).padStart(2, '0');
    lines.push(`${pad(copiedAt.getDate())}.${pad(copiedAt.getMonth() + 1)}.${copiedAt.getFullYear()} ${pad(copiedAt.getHours())}:${pad(copiedAt.getMinutes())}`);
  }
  return lines.join('\n');
}

// The document list groups social-media warnings while the form keeps each one.
export function batchDocumentCommentEntries(fields) {
  const entries = fields.flatMap(field => documentCommentEntries([field])
    .map(entry => ({ ...entry, socialMedia: Boolean(field.socialMedia) })));
  const count = entries.filter(entry => entry.socialMedia).length;
  if (entries.length <= 3 || count < 2) return entries.map(({ question, message }) => ({ question, message }));
  const mod100 = count % 100, mod10 = count % 10;
  const noun = mod100 >= 11 && mod100 <= 14 ? 'комментариев'
    : mod10 === 1 ? 'комментарий' : mod10 >= 2 && mod10 <= 4 ? 'комментария' : 'комментариев';
  let grouped = false;
  return entries.flatMap(({ question, message, socialMedia }) => {
    if (!socialMedia) return [{ question, message }];
    if (grouped) return [];
    grouped = true;
    return [{ question: 'Соцсети', message: count + ' ' + noun + '.' }];
  });
}
