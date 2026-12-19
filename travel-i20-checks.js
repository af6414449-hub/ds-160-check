import { recordCheck } from './check-record.js';

const months = ['JAN','FEB','MAR','APR','MAY','JUN','JUL','AUG','SEP','OCT','NOV','DEC'];
const dayMs = 86400000;
const clean = value => String(value || '').trim();
const datePattern = /\b(?:\d{1,2}\s+[A-Z]{3,9}\s+\d{4}|[A-Z]{3,9}\s+\d{1,2},?\s+\d{4}|\d{4}[-/.]\d{1,2}[-/.]\d{1,2}|\d{1,2}[-/.]\d{1,2}[-/.]\d{4})\b/giu;

export function i20ArrivalTooltip(i20) {
  if (!i20 || typeof i20.get !== 'function') return '';
  const program = (clean(i20.get('PROGRAM START/END DATE')).match(datePattern) || []);
  const fields = [
    ['Earliest Admission Date', i20.get('EARLIEST ADMISSION DATE')],
    ['Start of Classes', i20.get('START OF CLASSES')],
    ['End of Classes', i20.get('END OF CLASSES')],
    ['Program Start Date', program[0]],
    ['Program End Date', program[1]],
  ].filter(([, value]) => clean(value));
  return fields.length ? ['I-20', ...fields.map(([label, value]) => label + ': ' + clean(value))].join('\n') : '';
}

export function travelDate(value) {
  const text = clean(value).toUpperCase();
  let year, month, day, m;
  if ((m = text.match(/^(\d{4})[-/.](\d{1,2})[-/.](\d{1,2})$/))) [, year, month, day] = m.map(Number);
  else if ((m = text.match(/^(\d{1,2})[-/.](\d{1,2})[-/.](\d{4})$/))) [, month, day, year] = m.map(Number);
  else if ((m = text.match(/^(\d{1,2})\s+([A-Z]+)\s+(\d{4})$/))) {
    day = +m[1]; month = months.indexOf(m[2].slice(0, 3)) + 1; year = +m[3];
  } else if ((m = text.match(/^([A-Z]+)\s+(\d{1,2}),?\s+(\d{4})$/))) {
    month = months.indexOf(m[1].slice(0, 3)) + 1; day = +m[2]; year = +m[3];
  } else return null;
  const date = new Date(Date.UTC(year, month - 1, day));
  return date.getUTCFullYear() === year && date.getUTCMonth() === month - 1 && date.getUTCDate() === day ? date : null;
}

function addMonths(date, count) {
  const first = new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth() + count, 1));
  const last = new Date(Date.UTC(first.getUTCFullYear(), first.getUTCMonth() + 1, 0)).getUTCDate();
  return new Date(Date.UTC(first.getUTCFullYear(), first.getUTCMonth(), Math.min(date.getUTCDate(), last)));
}

// Smallest whole number of the selected units that reaches the program end.
export function requiredStay(start, end, unit) {
  if (!start || !end || end < start) return null;
  const days = Math.round((end - start) / dayMs);
  if (unit === 'DAY') return days;
  if (unit === 'WEEK') return Math.ceil(days / 7);
  const factor = unit === 'MONTH' ? 1 : unit === 'YEAR' ? 12 : 0;
  if (!factor) return null;
  let count = Math.max(0, Math.floor(((end.getUTCFullYear() - start.getUTCFullYear()) * 12
    + end.getUTCMonth() - start.getUTCMonth()) / factor));
  while (addMonths(start, count * factor) < end) count++;
  while (count > 0 && addMonths(start, (count - 1) * factor) >= end) count--;
  return count;
}

// Accept either adjacent whole-unit duration for an incomplete final unit.
export function stayBounds(start, end, unit) {
  const upper = requiredStay(start, end, unit);
  if (upper == null) return null;
  let lower = upper;
  if (unit === 'WEEK') lower = Math.floor((end - start) / (7 * dayMs));
  else if (unit === 'MONTH' || unit === 'YEAR') {
    const monthsPerUnit = unit === 'MONTH' ? 1 : 12;
    if (addMonths(start, upper * monthsPerUnit) > end) lower = Math.max(0, upper - 1);
  }
  return { lower, upper };
}

export function travelI20Checks(entries, source, i20) {
  const comments = new Map();
  const append = (entry, message) => {
    if (entry) comments.set(entry, [...(comments.get(entry) || []), message]);
  };
  const target = row => row && (entries.find(entry => entry.order === row.order)
    || [...entries].filter(entry => entry.order <= row.order).sort((a,b) => a.order - b.order).at(-1));
  const find = pattern => source.find(row => pattern.test(clean(row.question)));
  const intended = find(/^Intended Date of Arrival$/i);
  const travelStart = source.findIndex(row => /^(?:Purpose of Trip to the U\.S\. \(1\)|Have you made specific travel plans\??)$/i.test(clean(row.question)));
  const previousStart = source.findIndex(row => /^Have you ever been in the U\.S\.\??$/i.test(clean(row.question)));
  const isPlanned = row => row.sourceSection === 'Travel' || !row.sourceSection && travelStart >= 0
    && source.indexOf(row) > travelStart && (previousStart < 0 || source.indexOf(row) < previousStart);
  const explicit = source.find(row => /^Date of Arrival in U\.S\.$/i.test(clean(row.question)) && isPlanned(row));
  const arrivalRow = intended || explicit;
  const arrival = travelDate(arrivalRow?.answer);
  const earliest = travelDate(i20.get('EARLIEST ADMISSION DATE'));
  const classes = travelDate(i20.get('START OF CLASSES'));
  const program = (clean(i20.get('PROGRAM START/END DATE')).match(datePattern) || []).map(travelDate);
  const [programStart, programEnd] = program;
  const starts = [programStart, classes].filter(Boolean);
  const firstStart = starts.length ? new Date(Math.min(...starts.map(Number))) : null;
  if (!arrival || !target(arrivalRow)) return comments;
  const arrivalTarget = target(arrivalRow);
  if (earliest && firstStart && earliest < firstStart) {
    recordCheck(arrivalTarget, 'Дата въезда по срокам I-20', 'i20');
    if (arrival < earliest || arrival >= firstStart)
      append(arrivalTarget, 'Дата въезда вне интервала от Earliest Admission Date включительно до дня перед началом программы или занятий. Сверьте с I-20.');
  }
  if (intended) {
    const stay = find(/^Intended Length of Stay in U\.S\.$/i);
    const match = clean(stay?.answer).match(/^(\d+)\s+(DAY|WEEK|MONTH|YEAR)(?:\(S\)|S)?$/i);
    const entry = target(stay);
    if (entry && match && programEnd && programEnd >= arrival) {
      const unit = match[2].toUpperCase();
      const bounds = stayBounds(arrival, programEnd, unit);
      recordCheck(entry, 'Срок пребывания до конца программы I-20', 'i20');
      const value = Number(match[1]);
      if (bounds && (value < bounds.lower || value > bounds.upper)) {
        const expected = bounds.lower === bounds.upper ? String(bounds.upper) : `${bounds.lower}–${bounds.upper}`;
        append(entry, `Ожидаемый срок до окончания программы — примерно ${expected} ${unit}(S). Сверьте срок пребывания с I-20.`);
      }
    }
  } else {
    const departureRow = source.find(row => /^Date of Departure from U\.S\.$/i.test(clean(row.question))
      && row.order > arrivalRow.order && isPlanned(row));
    const departure = travelDate(departureRow?.answer);
    const entry = target(departureRow);
    if (departure && programEnd && entry) {
      recordCheck(entry, 'Дата выезда и окончание программы I-20', 'i20');
      if (departure < programEnd) append(entry, 'Дата выезда раньше окончания программы в I-20. Сверьте даты поездки.');
    }
  }
  return comments;
}
