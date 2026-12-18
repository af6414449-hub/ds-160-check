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

// Merge overlapping periods before looking for gaps. Month-only end dates
// cover the entire month, so adjacent months do not create a false gap.
export function careerGaps(items = [], today = new Date()) {
  if (!items.length) return [];
  const now = utc(today.getFullYear(), today.getMonth(), today.getDate());
  const boundary = addMonths(now, -60);
  const periods = items.map(({ start, end, ongoing }) => ({
    start: start.date,
    end: ongoing ? end.date : end.monthOnly
      ? utc(end.date.getUTCFullYear(), end.date.getUTCMonth() + 1, 1)
      : new Date(+end.date + dayMs),
  })).filter(p => p.start < now && p.end >= p.start)
    .map(p => ({ start: p.start, end: p.end > now ? now : p.end }))
    .sort((a, b) => a.start - b.start);
  if (!periods.length) return [];
  const merged = [];
  for (const period of periods) {
    const last = merged.at(-1);
    if (last && period.start <= last.end) {
      if (period.end > last.end) last.end = period.end;
    } else merged.push({ ...period });
  }
  const gaps = [];
  const completedJobs = items.filter(item => item.kind === 'work' && !item.ongoing && item.end.date <= now);
  const add = (start, end) => {
    if (end <= start) return;
    const push = (a, b, recent) => {
      if (b <= a) return;
      const laterJobs = completedJobs.filter(item => item.start.date >= b).length;
      gaps.push({ start: a, end: b, recent, warning: recent && b > addMonths(a, 6) && laterJobs < 2,
        duration: calendarDuration(a, b) });
    };
    if (start < boundary && end > boundary) {
      push(start, boundary, false);
      push(boundary, end, true);
    } else push(start, end, start >= boundary);
  };
  if (merged[0].start > boundary) add(boundary, merged[0].start);
  for (let i = 1; i < merged.length; i++) add(merged[i - 1].end, merged[i].start);
  if (merged.at(-1).end < now) add(merged.at(-1).end, now);
  return gaps;
}

export function formatCareerDuration({ months: count, days }) {
  const years = Math.floor(count / 12), monthsLeft = count % 12;
  return [[years, 'г.'], [monthsLeft, 'мес.'], [days, 'д.']].filter(([n]) => n > 0)
    .map(([n, unit]) => `${n} ${unit}`).join(' ') || '0 д.';
}

export function formatMobileCareerDuration({ months, days }) {
  if (!months) return `${days} д.`;
  if (months < 12) return `${months} м.`;
  const years = Math.floor(months / 12);
  const plus = months % 12 > 6 || (months % 12 === 6 && days > 0);
  return `${years}${plus ? '+' : ''} г.`;
}

export function formatWideCareerDuration({ months, days }) {
  if (!months) return `${days} д.`;
  if (months < 12) return `${months} мес.`;
  const years = Math.round((months + days / 30.44) / 12 * 10) / 10;
  return `${String(years).replace('.', ',')} г.`;
}

// Use the same gaps as the timeline, including clipping at the five-year boundary.
export function careerGapComments(source = [], today = new Date()) {
  const dateText = date => [
    String(date.getUTCDate()).padStart(2, '0'),
    String(date.getUTCMonth() + 1).padStart(2, '0'),
    date.getUTCFullYear(),
  ].join('.');
  return careerGaps(careerTimeline(source, today), today)
    .filter(gap => gap.warning)
    .map(gap => `Перерыв в хронологии с ${dateText(gap.start)} по ${dateText(new Date(+gap.end - dayMs))} (${formatCareerDuration(gap.duration)}). Проверьте период.`);
}

// Place labels inside their bars when possible, otherwise beside them.
// Hide labels that would cover a neighbouring bar or label.
function layoutCareerTrack(track) {
  const bounds = track.getBoundingClientRect();
  if (!bounds.width) return;
  const mobile = track.ownerDocument.defaultView.matchMedia('(max-width: 700px)').matches;
  const bars = [...track.querySelectorAll('.career-bar, .career-gap')];
  const occupied = bars.map(bar => {
    const r = bar.getBoundingClientRect();
    return [r.left - bounds.left, r.right - bounds.left];
  });
  const labels = [...track.querySelectorAll('.career-labels')];
  const placed = [];
  labels.forEach((label, index) => {
    if (mobile && !label.classList.contains('career-duration')) {
      label.style.removeProperty('left');
      label.style.removeProperty('visibility');
      return;
    }
    const [left, right] = occupied[index];
    label.style.visibility = 'hidden';
    if (mobile) label.style.removeProperty('max-width');
    if (!mobile && label.classList.contains('career-duration')) {
      const available = right - left >= 54 ? right - left - 8 : 80;
      label.style.maxWidth = Math.max(1, Math.min(115, available, bounds.width - 6)) + 'px';
    }
    const width = Math.ceil(label.getBoundingClientRect().width);
    const fits = (a, b) => a >= 0 && b <= bounds.width
      && !placed.some(([x,y]) => a < y + 3 && b > x - 3);
    const clear = (a, b) => !occupied.some(([x,y], i) => i !== index && a < y + 3 && b > x - 3);
    const candidates = right - left >= width + 8
      ? [left + 4, right + 4, left - width - 4] : [right + 4, left - width - 4];
    const x = candidates.find(a => fits(a, a + width) && clear(a, a + width));
    if (x == null) return;
    label.classList.toggle('is-left-of-bar', x + width <= left);
    label.style.left = x + 'px';
    label.style.visibility = 'visible';
    placed.push([x, x + width]);
  });
}

function observeCareerTracks(container) {
  container._careerObserver?.disconnect();
  const tracks = [...container.querySelectorAll('.career-track')];
  const layout = () => tracks.forEach(layoutCareerTrack);
  if (typeof ResizeObserver !== 'undefined') {
    container._careerObserver = new ResizeObserver(layout);
    tracks.forEach(track => container._careerObserver.observe(track));
  }
  requestAnimationFrame(layout);
}

export function renderCareerTimeline(container, source = [], today = new Date()) {
  const items = careerTimeline(source, today);
  container._hideBoundaryTooltip?.();
  container.replaceChildren();
  container.dataset.hasItems = String(Boolean(items.length));
  if (!items.length) { container.hidden = true; return; }
  const doc = container.ownerDocument;
  const heading = doc.createElement('div');
  heading.className = 'career-heading';
  heading.textContent = 'Хронология';
  container.append(heading);
  const gaps = careerGaps(items, today);
  const boundary = addMonths(utc(today.getFullYear(), today.getMonth(), today.getDate()), -60).getTime();
  const min = Math.min(boundary, ...items.map(item => +item.start.date), ...gaps.map(gap => +gap.start));
  const max = Math.max(boundary, ...items.map(item => +item.end.date), ...gaps.map(gap => +gap.end));
  const span = Math.max(dayMs, max - min);
  const markBoundary = track => {
    if (boundary < min || boundary > max) return;
    track.style.setProperty('--five-year-position', (100 * (boundary - min) / span) + '%');
    track.classList.add('has-five-year-boundary');
    const marker = doc.createElement('span');
    marker.className = 'career-boundary-marker';
    const date = new Date(boundary);
    const dateText = [date.getUTCDate(), date.getUTCMonth() + 1].map(n => String(n).padStart(2, '0')).join('.')
      + '.' + date.getUTCFullYear();
    marker.tabIndex = 0;
    marker.setAttribute('aria-label', '5 лет назад, ' + dateText);
    let tip;
    const show = () => {
      if (tip) return;
      tip = doc.createElement('div');
      container._hideBoundaryTooltip?.();
      container._hideBoundaryTooltip = hide;
      tip.className = 'career-boundary-tooltip';
      tip.textContent = '5 лет назад\n' + dateText;
      doc.body.append(tip);
      const rect = marker.getBoundingClientRect();
      tip.style.left = Math.max(4, Math.min(rect.right + 8, doc.documentElement.clientWidth - tip.offsetWidth - 4)) + 'px';
      tip.style.top = Math.max(4, Math.min(rect.top, doc.documentElement.clientHeight - tip.offsetHeight - 4)) + 'px';
    };
    const hide = () => { tip?.remove(); tip = null; };
    marker.addEventListener('pointerenter', show);
    marker.addEventListener('pointerleave', hide);
    marker.addEventListener('focus', show);
    marker.addEventListener('blur', hide);
    track.append(marker);
  };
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
    const nameText = doc.createElement('span');
    nameText.className = 'career-name-text';
    nameText.textContent = item.name;
    name.append(nameText);
    name.title = item.name;
    const track = doc.createElement('div');
    track.className = 'career-track';
    markBoundary(track);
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
    const tooltip = item.name + ': ' + format(item.start) + ' — ' + (item.ongoing ? 'Сегодня' : format(item.end));
    bar.title = tooltip;
    labels.title = tooltip;
    track.title = tooltip;
    for (const value of [format(item.start), item.ongoing ? 'Сегодня' : format(item.end)]) {
      const label = doc.createElement('span');
      label.textContent = value;
      labels.append(label);
    }
    track.append(bar, labels);
    row.append(name, track);
    container.append(row);
  }
  if (gaps.length) {
    const row = doc.createElement('div');
    row.className = 'career-row career-gap-row';
    const name = doc.createElement('div');
    name.className = 'career-name';
    name.textContent = 'Перерыв';
    const track = doc.createElement('div');
    track.className = 'career-track';
    markBoundary(track);
    for (const gap of gaps) {
      const bar = doc.createElement('div');
      bar.className = 'career-gap' + (gap.warning ? ' is-warning' : '');
      bar.style.left = `${100 * (gap.start - min) / span}%`;
      bar.style.width = `${100 * (gap.end - gap.start) / span}%`;
      const duration = formatCareerDuration(gap.duration);
      bar.title = `${format({ date: gap.start })} — ${format({ date: gap.end })}: ${duration}`;
      const label = doc.createElement('div');
      label.className = 'career-labels career-duration';
      const full = doc.createElement('span');
      full.className = 'career-duration-full';
      full.textContent = formatWideCareerDuration(gap.duration).replace(' ', '\u00a0');
      const compact = doc.createElement('span');
      compact.className = 'career-duration-compact';
      compact.textContent = formatMobileCareerDuration(gap.duration).replace(' ', '\u00a0');
      label.append(full, compact);
      label.title = bar.title;
      track.append(bar, label);
    }
    row.append(name, track);
    container.append(row);
  }
  observeCareerTracks(container);

}
