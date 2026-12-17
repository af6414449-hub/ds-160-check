import { recordCheck } from './check-record.js';

const months = ['JANUARY','FEBRUARY','MARCH','APRIL','MAY','JUNE','JULY','AUGUST','SEPTEMBER','OCTOBER','NOVEMBER','DECEMBER'];
const datePattern = /\b(\d{1,2})\s+(JANUARY|FEBRUARY|MARCH|APRIL|MAY|JUNE|JULY|AUGUST|SEPTEMBER|OCTOBER|NOVEMBER|DECEMBER)\s+(\d{4})\b/iu;

function birthDateKey(value) {
  const match = String(value || '').match(datePattern);
  if (!match) return '';
  const day = +match[1], month = months.indexOf(match[2].toUpperCase()), year = +match[3];
  const date = new Date(Date.UTC(year, month, day));
  if (date.getUTCFullYear() !== year || date.getUTCMonth() !== month || date.getUTCDate() !== day) return '';
  return `${year}-${month}-${day}`;
}

export function addFamilyBirthDateChecks(entries) {
  const people = [];
  let formerIndex = '';
  for (const entry of [...entries].sort((a, b) => a.order - b.order)) {
    const question = String(entry.question || '').trim();
    let person = '';
    if (/^Date of Birth$/i.test(question)) person = formerIndex ? `бывшего супруга/супруги (${formerIndex})` : 'заявителя';
    else if (/^(?:Father|Father's Date of Birth)$/i.test(question)) person = 'отца';
    else if (/^(?:Mother|Mother's Date of Birth)$/i.test(question)) person = 'матери';
    else if (/^(?:Spouse|Spouse's Full Name|Spouse's Date of Birth)$/i.test(question)) person = 'супруга/супруги';
    else {
      const former = question.match(/^Former Spouse's Name\s*\((\d+)\)$/i);
      if (former) {
        formerIndex = birthDateKey(entry.answer) ? '' : former[1];
        person = `бывшего супруга/супруги (${former[1]})`;
      }
    }
    const date = person && birthDateKey(entry.answer);
    if (date) {
      people.push({ entry, person, date });
      if (/^Date of Birth$/i.test(question)) formerIndex = '';
    }
  }
  for (const current of people) {
    if (people.some(other => other.person !== current.person)) recordCheck(current.entry, 'Совпадение дат рождения родственников');
    const matches = [...new Set(people.filter(other => other.person !== current.person && other.date === current.date)
      .map(other => other.person))];
    if (!matches.length) continue;
    const message = 'Дата рождения совпадает с датой рождения ' + matches.join(', ') + '. Проверьте по опроснику.';
    if (!String(current.entry.comment || '').split('\n').includes(message))
      current.entry.comment = [current.entry.comment, message].filter(Boolean).join('\n');
  }
}
