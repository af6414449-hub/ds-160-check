const months = ['JANUARY','FEBRUARY','MARCH','APRIL','MAY','JUNE','JULY','AUGUST','SEPTEMBER','OCTOBER','NOVEMBER','DECEMBER'];
const clean = value => String(value || '').trim();
const dayMs = 86400000;
const utc = (y, m, d) => new Date(Date.UTC(y, m, d));
const valid = date => Number.isFinite(date.getTime());

export function timelineDate(value) {
  const text = clean(value).toUpperCase().replace(/\s+/gu, ' ');
  let match = text.match(/^(?:(\d{1,2}) )?([A-Z]+) (\d{4})$/);
  if (match) {
    const month = months.findIndex(m => m === match[2] || m.slice(0, 3) === match[2]);
    if (month < 0) return null;
    const day = +(match[1] || 1), year = +match[3], date = utc(year, month, day);
    return date.getUTCMonth() === month && date.getUTCDate() === day ? { date, monthOnly: !match[1] } : null;
  }
  match = text.match(/^(\d{4})-(\d{2})-(\d{2})$/) || text.match(/^(\d{2})[./](\d{2})[./](\d{4})$/);
  if (!match) return null;
  const [year, month, day] = match[1].length === 4 ? [+match[1], +match[2], +match[3]] : [+match[3], +match[2], +match[1]];
  const date = utc(year, month - 1, day);
  return valid(date) && date.getUTCFullYear() === year && date.getUTCMonth() === month - 1 && date.getUTCDate() === day ? { date, monthOnly: false } : null;
}

function addMonths(date, count) {
  const first = utc(date.getUTCFullYear(), date.getUTCMonth() + count, 1);
  const last = utc(first.getUTCFullYear(), first.getUTCMonth() + 1, 0).getUTCDate();
  return utc(first.getUTCFullYear(), first.getUTCMonth(), Math.min(date.getUTCDate(), last));
}

export function calendarDuration(start, end) {
  if (end < start) return null;
  let count = (end.getUTCFullYear() - start.getUTCFullYear()) * 12 + end.getUTCMonth() - start.getUTCMonth();
  if (addMonths(start, count) > end) count--;
  return { months: count, days: Math.round((end - addMonths(start, count)) / dayMs) };
}

export function careerTimeline(source = [], today = new Date()) {
  const now = { date: utc(today.getFullYear(), today.getMonth(), today.getDate()), monthOnly: false };
  const rows = [...source].sort((a, b) => a.order - b.order);
  const result = [];
  const anchor = q => /^Present Employer or School Name$/i.test(q) ? 'present'
    : /^Employer Name(?: \(\d+\))?$/i.test(q) ? 'work'
    : /^Name of Institution(?: \(\d+\))?$/i.test(q) ? 'education'
    : /^(?:Service|Military Service)(?: \(\d+\))?$/i.test(q) ? 'service' : '';
  const primary = rows.findIndex(row => /^Primary Occupation$/i.test(clean(row.question)));
  if (primary >= 0) {
    const current = rows.slice(primary + 1, primary + 16);
    const start = timelineDate(current.find(row => /^Start Date$/i.test(clean(row.question)))?.answer);
    const employer = current.find(row => /^Present Employer or School Name$/i.test(clean(row.question)))?.answer;
    const other = current.find(row => /^Specify Other$/i.test(clean(row.question)))?.answer;
    const name = [employer, other, rows[primary].answer].map(clean)
      .find(value => value && !/^(?:—|-|DOES NOT APPLY|NOT EMPLOYED|OTHER)$/i.test(value)) || '';
    if (start && name && !/^(?:—|-|DOES NOT APPLY|NOT EMPLOYED|OTHER)$/i.test(name) && calendarDuration(start.date, now.date))
      result.push({ kind: 'present', name, start, end: now, ongoing: true });
  }
  for (let i = 0; i < rows.length; i++) {
    const kind = anchor(clean(rows[i].question));
    if (!kind || kind === 'present' && primary >= 0) continue;
    const range = [];
    for (let j = i + 1; j < rows.length && j <= i + 18 && !anchor(clean(rows[j].question)); j++) range.push(rows[j]);
    const get = pattern => range.find(row => pattern.test(clean(row.question)))?.answer;
    const start = timelineDate(kind === 'present' ? get(/^Start Date$/i)
      : kind === 'work' ? get(/^Employment Date From$/i)
      : kind === 'education' ? get(/^Date of Attendance From$/i) : get(/^Date of Service From$/i));
    const endValue = kind === 'present' ? '' : kind === 'work' ? get(/^Employment Date To$/i)
      : kind === 'education' ? get(/^Date of Attendance To$/i) : get(/^Date of Service To$/i);
    const ongoing = kind === 'present' || /^(?:PRESENT|CURRENT|CURRENTLY|NOW)$/i.test(clean(endValue));
    const end = ongoing ? now : timelineDate(endValue);
    const name = kind === 'service' ? 'Служба' : clean(rows[i].answer);
    if (!start || !end || !name || /^(?:—|-|DOES NOT APPLY|NOT EMPLOYED)$/i.test(name) || !calendarDuration(start.date, end.date)) continue;
    result.push({ kind, name, start, end, ongoing });
  }
  return result.sort((a, b) => b.start.date - a.start.date);
}

export function renderCareerTimeline(container, source = [], today = new Date()) {
  const items = careerTimeline(source, today);
  container.replaceChildren();
  container.dataset.hasItems = String(Boolean(items.length));
  if (!items.length) { container.hidden = true; return; }
  const doc = container.ownerDocument;
  const heading = doc.createElement('div');
  heading.className = 'career-heading';
  heading.textContent = 'Хронология';
  container.append(heading);
  const min = Math.min(...items.map(item => +item.start.date));
  const max = Math.max(...items.map(item => +item.end.date));
  const span = Math.max(dayMs, max - min);
  const format = point => {
    const date = point.date;
    const month = String(date.getUTCMonth() + 1).padStart(2, '0');
    const year = date.getUTCFullYear();
    return point.monthOnly ? `${month}.${year}` : `${String(date.getUTCDate()).padStart(2, '0')}.${month}.${year}`;
  };
  for (const item of items) {
    const row = doc.createElement('div');
    row.className = `career-row career-${item.kind}`;
    const name = doc.createElement('div');
    name.className = 'career-name';
    name.textContent = item.name;
    name.title = item.name;
    const track = doc.createElement('div');
    track.className = 'career-track';
    const bar = doc.createElement('div');
    bar.className = 'career-bar';
    const startPercent = `${100 * (item.start.date - min) / span}%`;
    const widthPercent = `${100 * (item.end.date - item.start.date) / span}%`;
    bar.style.left = startPercent;
    bar.style.width = widthPercent;
    track.style.setProperty('--bar-start', startPercent);
    track.style.setProperty('--bar-width', widthPercent);
    const labels = doc.createElement('div');
    labels.className = 'career-labels';
    const duration = calendarDuration(item.start.date, item.end.date);
    const approximate = item.start.monthOnly || item.end.monthOnly ? '≈ ' : '';
    for (const value of [format(item.start), `${approximate}${duration.months} мес. ${duration.days} дн.`, format(item.end)]) {
      const label = doc.createElement('span');
      label.textContent = value;
      labels.append(label);
    }
    if (item.ongoing) labels.lastChild.title = 'Сегодня';
    track.append(bar, labels);
    row.append(name, track);
    container.append(row);
  }
}
