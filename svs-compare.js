import { countryCode } from './personal-comments.js';

const visaCode = value => String(value || '').match(/(?<![\p{L}\p{N}])([FJM])[\s\p{Pd}._/]*([123])(?![\p{L}\p{N}])/iu)?.slice(1).join('').toUpperCase() || '';
const textKey = value => String(value || '').normalize('NFKC').toUpperCase().replace(/[^\p{L}\p{N}]+/gu, '');
const sevisKey = value => String(value || '').toUpperCase().replace(/\s/g, '');
const hasValue = value => !/^(?:\s*|[—–-])$/.test(String(value || '').trim());
const months = ['JAN', 'FEB', 'MAR', 'APR', 'MAY', 'JUN', 'JUL', 'AUG', 'SEP', 'OCT', 'NOV', 'DEC'];

export function joinSvsStreetLines(line1, line2) {
  return [line1, line2]
    .map(value => String(value || '').trim().replace(/^[\s,]+|[\s,]+$/g, ''))
    .filter(value => value && !/^(?:[—–-]|DOES NOT APPLY|N\/A)$/i.test(value))
    .join(', ')
    .replace(/([^\s,])\s+(?=APT\.?(?:\s|#|\d|$))/giu, '$1, ');
}

function dateKey(value) {
  const text = String(value || '').trim().toUpperCase();
  let numeric = text.match(/^(\d{4})[-/.](\d{1,2})[-/.](\d{1,2})$/);
  if (numeric) return `${numeric[1]}-${Number(numeric[2])}-${Number(numeric[3])}`;
  numeric = text.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})$/);
  if (numeric) return `${numeric[3]}-${Number(numeric[1])}-${Number(numeric[2])}`;
  let match = text.match(/^(\d{1,2})\s+([A-Z]+)\s+(\d{4})$/);
  if (match) {
    const month = months.indexOf(match[2].slice(0, 3)) + 1;
    if (month) return `${match[3]}-${month}-${Number(match[1])}`;
  }
  match = text.match(/^([A-Z]+)\s+(\d{1,2}),?\s+(\d{4})$/);
  if (match) {
    const month = months.indexOf(match[1].slice(0, 3)) + 1;
    if (month) return `${match[3]}-${month}-${Number(match[2])}`;
  }
  return textKey(text);
}

export function equivalent(label, left, right) {
  if (label === 'Specify') return visaCode(left) && visaCode(left) === visaCode(right);
  if (label === 'Date of Birth') return dateKey(left) === dateKey(right);
  if (label.startsWith('Country of ')) {
    const a = countryCode(left), b = countryCode(right);
    if (a && b) return a === b;
  }
  return textKey(left) === textKey(right);
}

const mapping = new Map([
  ['SEVIS ID', 'SEVIS ID'], ['Specify', 'CLASS OF ADMISSION'],
  ['Last Name', 'SURNAME/PRIMARY NAME'], ['Given Name', 'GIVEN NAME'],
  ['Date of Birth', 'DATE OF BIRTH'], ['Country of Citizenship', 'COUNTRY OF CITIZENSHIP'],
  ['Country of Birth', 'COUNTRY OF BIRTH'],
]);

export function selectI20(fields, tables) {
  if (!tables?.length) return null;
  const maps = tables.map(table => new Map(table.rows.map(({ field, value }) => [field, value])));
  const id = sevisKey(fields.find(([label]) => label === 'SEVIS ID')?.[1]);
  const matches = id ? maps.filter(map => sevisKey(map.get('SEVIS ID')) === id) : [];
  const name = fields.find(([label]) => label === 'Last Name')?.[1];
  const given = fields.find(([label]) => label === 'Given Name')?.[1];
  const nameMatches = name && given ? maps.filter(map => textKey(map.get('SURNAME/PRIMARY NAME')) === textKey(name)
    && textKey(map.get('GIVEN NAME')) === textKey(given)) : [];
  return matches.length === 1 ? matches[0] : nameMatches.length === 1 ? nameMatches[0] : maps.length === 1 ? maps[0] : null;
}

export function compareSvs(fields, tables) {
  if (!tables?.length) return { rows: fields, notice: '' };
  const selected = selectI20(fields, tables);
  if (!selected) return { rows: fields, notice: 'В I-20 несколько заявителей. Не удалось однозначно выбрать страницу для сравнения.' };
  const code = String(selected.get('SCHOOL CODE AND APPROVAL DATE') || '').match(/\b[A-Z]{3}214F\d{8}\b/i)?.[0].toUpperCase() || '';
  const rows = fields.map(([label, value]) => {
    const other = selected.get(mapping.get(label)) || '';
    const shown = label === 'Specify' ? visaCode(other) || other : other;
    const mismatch = Boolean(mapping.has(label) && hasValue(value) && hasValue(other) && !equivalent(label, value, other));
    return [label, value, shown, mismatch];
  });
  rows.push(['School Code', '', code, false]);
  return { rows, notice: '' };
}
