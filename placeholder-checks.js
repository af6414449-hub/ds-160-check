import { isTextField } from './text-field.js';
import { recordCheck } from './check-record.js';

// Match complete answers only. Words inside real names or descriptions are safe.
const placeholders = new Set([
  'NOT COMPLETED', 'NOT COMPLETE', 'NOT FILLED', 'NOT PROVIDED', 'NOT SPECIFIED',
  'NOT AVAILABLE', 'NO INFORMATION', 'NO DATA',
  'UNKNOWN', 'TBD', 'TO BE DETERMINED', 'NET', 'NE ZNAYU', 'NE ZNAJU',
  'НЕТ', 'НЕ ЗНАЮ', 'НЕ УКАЗАНО', 'НЕ ЗАПОЛНЕНО', 'XXX', 'XXXX', 'TEST',
]);
const unavailable = new Set(['DOES NOT APPLY', 'NOT APPLICABLE', 'N/A', 'NA', 'NONE', 'DO NOT KNOW', 'DONT KNOW']);
// These fields normally require an actual institution, employer or course name.
const requiredNames = /^(?:Course of Study|Name of Institution|Present Employer or School|Present Employer|Employer or School Name|Employer Name|School Name|Name of School|Name of Organization|Charitable Organization)(?:\s*\(\d+\))?(?:\s*\/.*)?$/i;

function key(value) {
  return String(value || '').normalize('NFKC').trim().toUpperCase()
    .replace(/[’'`]/gu, '').replace(/[.!?]+$/u, '').replace(/\s+/gu, ' ');
}

export function placeholderComment(question, answer, { textField = false } = {}) {
  const q = String(question || '').trim();
  if (!textField && !isTextField(q) && !requiredNames.test(q)) return '';
  let value = key(answer);
  // Combined YES / Explain rows contain a text answer after the radio value.
  if (/\b(?:Explain|Specify Other)\b/i.test(q)) value = value.replace(/^(?:YES|NO)\s*[,;]\s*/u, '');
  if (!value) return '';
  if (placeholders.has(value) || /^([A-Z])\1{0,2}$/u.test(value) || /^X{3,}$/u.test(value)) {
    return 'Похоже на заглушку вместо ответа. Проверьте и укажите фактические данные.';
  }
  if (requiredNames.test(q) && unavailable.has(value)) {
    return 'Вместо названия или направления указано, что данные отсутствуют. Проверьте поле.';
  }
  return '';
}

export function addPlaceholderComments(entries, source = []) {
  for (const entry of entries) {
    if (!entry.socialMedia && !isTextField(entry.question)) continue;
    const value = key(entry.answer);
    if (!value || /^(?:—|–|-|YES|NO)$/u.test(value)) continue;
    recordCheck(entry, 'Значения-заглушки');
    const message = placeholderComment(entry.question, entry.answer, { textField: entry.socialMedia === true });
    if (message && !String(entry.comment || '').includes(message)) {
      entry.comment = [entry.comment, message].filter(Boolean).join('\n');
    }
  }
  // The display may combine or omit individual values, e.g. School Name and Major 1.
  // Inspect the original name fields before those values are merged.
  const ordered = [...entries].sort((a, b) => a.order - b.order);
  for (const field of source) {
    if (!requiredNames.test(String(field.question || '').trim()) || !field.answer) continue;
    const message = placeholderComment(field.question, field.answer);
    if (!message) continue;
    const target = ordered.filter(entry => entry.order <= field.order).at(-1);
    if (!target) continue;
    recordCheck(target, 'Значения-заглушки');
    if (!String(target.comment || '').includes(message)) {
      target.comment = [target.comment, message].filter(Boolean).join('\n');
    }
  }
}
