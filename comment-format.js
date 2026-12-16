export function formatComments(...values) {
  const messages = [...new Set(values.flat(Infinity)
    .filter(value => typeof value === 'string')
    .flatMap(value => value.split(/\r?\n/))
    .map(value => value.trim().replace(/^\d+\.\s+/, ''))
    .filter(Boolean))];
  return messages.length > 1
    ? messages.map((message, index) => `${index + 1}. ${message}`).join('\n')
    : messages[0] || '';
}
