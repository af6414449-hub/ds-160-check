export function commentMessages(...values) {
  return [...new Set(values.flat(Infinity)
    .filter(value => typeof value === 'string')
    .flatMap(value => value.split(/\r?\n/))
    .map(value => value.trim().replace(/^\d+\.\s+/, ''))
    .filter(Boolean))];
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
