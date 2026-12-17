import { addLinkedComment } from './linked-comments.js';
import { recordCheck } from './check-record.js';
import { compareSchoolAddress } from './main-i20-comments.js';
import { isAddressReference } from './address-reference.js';
import { countryCode, countryDisplayName, countryNamesForMatching } from './personal-comments.js';
import { visaPostCities } from './visa-post-cities.js';

const clean = value => String(value || '').trim();
const absent = /^(?:|—|-|–|DOES NOT APPLY|DO NOT KNOW|N\/A)$/i;
const key = value => clean(value).normalize('NFD').replace(/\p{M}/gu, '').toUpperCase()
  .replace(/[^\p{L}\p{N}]+/gu, ' ').trim().replace(/\s+/gu, ' ');
const append = (entry, message) => {
  if (entry && message && !String(entry.comment || '').includes(message))
    entry.comment = [entry.comment, message].filter(Boolean).join('\n');
};

export function addVisitedCountryChecks(entries) {
  // Exact CEAC country label from the field catalog (PRK).
  const northKorea = 'KOREA, DEMOCRATIC REPUBLIC OF (NORTH)';
  for (const entry of entries) {
    if (entry.section !== 'Additional' || !/^Country\/Region(?: \(\d+\))?$/i.test(entry.question)
        || absent.test(clean(entry.answer))) continue;
    recordCheck(entry, 'Посещённые страны: Северная Корея');
    if (clean(entry.answer).toUpperCase().replace(/\s+/gu, ' ').includes(northKorea))
      append(entry, `В списке посещённых стран указано ${northKorea}. Проверьте ответ.`);
  }
}
const findTarget = (entries, row) => row && Number.isFinite(row.order) && (entries.find(entry => entry.order === row.order)
  || [...entries].filter(entry => entry.order <= row.order).sort((a, b) => a.order - b.order).at(-1));

export function addServiceChecks(entries, source = []) {
  const id = entries.find(entry => /^SEVIS ID$/i.test(entry.question));
  if (id && !absent.test(clean(id.answer))) {
    recordCheck(id, 'Формат SEVIS ID');
    if (!/^N00\d{8}$/.test(clean(id.answer))) append(id, 'SEVIS ID должен содержать латинскую N, два нуля и ещё 8 цифр. Сверьте номер.');
  }
  const school = entries.find(entry => /^School Address$/i.test(entry.question) && entry.section === 'SEVIS')
    || entries.find(entry => /^School Address$/i.test(entry.question));
  if (!school || absent.test(clean(school.answer))) return;
  const contact = source.findIndex(row => /^Contact Person Name in the U\.S\.$|^Organization Name in the U\.S\.$/i.test(row.question));
  if (contact < 0) return;
  const rest = source.slice(contact + 1, contact + 13);
  const start = rest.findIndex(row => /^(?:U\.S\. Contact Address|Address|Street Address)$/i.test(row.question));
  if (start < 0 || start > 3) return;
  const parts = rest.slice(start, start + 5).filter(row =>
    /^(?:U\.S\. Contact Address|Address|Street Address|City|State\/Province|Postal Zone\/(?:ZIP|Zip) Code|Country\/Region)$/i.test(row.question));
  const address = parts.map(row => clean(row.answer)).filter(value => !absent.test(value)).join(', ');
  if (!address || isAddressReference(address) || isAddressReference(school.answer)) return;
  recordCheck(school, 'Адрес школы и U.S. Contact Address');
  if (compareSchoolAddress(school.answer, address) === 'different') {
    const contactAddress = findTarget(entries, rest[start]);
    addLinkedComment(school, contactAddress, 'Адрес школы отличается от U.S. Contact Address. Сверьте оба адреса.',
      'Адрес контакта в США отличается от адреса школы. Сверьте оба адреса.');
  }
}

const months = ['JANUARY','FEBRUARY','MARCH','APRIL','MAY','JUNE','JULY','AUGUST','SEPTEMBER','OCTOBER','NOVEMBER','DECEMBER'];
const spaced = value => [...value].join('\\s*');
const monthPattern = [...months, ...months.map(month => month.slice(0, 3))].map(spaced).join('|');
const yearPattern = '(?:1\\s*9|2\\s*0)\\s*\\d\\s*\\d';
const dayPattern = '\\d(?:\\s*\\d)?';
const compactNumber = value => Number(String(value).replace(/\s/gu, ''));
function dateAt(year, month = 1, day = 1) {
  const date = new Date(year, month - 1, day);
  return date.getFullYear() === year && date.getMonth() === month - 1 && date.getDate() === day ? date : null;
}
function recentDates(text, today) {
  const now = new Date(today.getFullYear(), today.getMonth(), today.getDate());
  const year = now.getFullYear() - 5, month = now.getMonth();
  const cutoff = new Date(year, month, Math.min(now.getDate(), new Date(year, month + 1, 0).getDate()));
  const found = [], occupied = [];
  const consume = (pattern, parse) => {
    const bounded = new RegExp('(?<![\\p{L}\\p{N}])(?:' + pattern + ')(?![\\p{L}\\p{N}])', 'gu');
    for (const match of text.matchAll(bounded)) {
      const start = match.index, end = start + match[0].length;
      if (occupied.some(span => start < span.end && end > span.start)) continue;
      occupied.push({ start, end });
      const date = parse(...match.slice(1));
      if (date && date > cutoff && date <= now) found.push({ start, end });
    }
  };
  const monthNumber = name => {
    const compact = name.replace(/\s/gu, '');
    return months.findIndex(m => m === compact || m.slice(0, 3) === compact) + 1;
  };
  consume(`(${yearPattern})\\s*-\\s*(${dayPattern})\\s*-\\s*(${dayPattern})`,
    (y, m, d) => dateAt(compactNumber(y), compactNumber(m), compactNumber(d)));
  consume(`(${dayPattern})\\s*(${monthPattern})\\s*,?\\s*(${yearPattern})`,
    (d, m, y) => dateAt(compactNumber(y), monthNumber(m), compactNumber(d)));
  consume(`(${monthPattern})\\s*(${dayPattern})\\s*,?\\s*(${yearPattern})`,
    (m, d, y) => dateAt(compactNumber(y), monthNumber(m), compactNumber(d)));
  consume(`(${dayPattern})\\s*[/.]\\s*(${dayPattern})\\s*[/.]\\s*(${yearPattern})`, (a, b, y) => {
    const options = [dateAt(compactNumber(y), compactNumber(a), compactNumber(b)), dateAt(compactNumber(y), compactNumber(b), compactNumber(a))].filter(Boolean);
    return options.length ? new Date(Math.min(...options)) : null;
  });
  consume(`(${monthPattern})\\s*(${yearPattern})`, (m, y) => dateAt(compactNumber(y), monthNumber(m)));
  consume(`(${yearPattern})`, y => dateAt(compactNumber(y)));
  // For a month or year without a day, its first day is the conservative bound.
  return found;
}

const countryNames = countryNamesForMatching().sort((a, b) => b[0].length - a[0].length);
const cityAliases = [...visaPostCities, ['Moskva','Russia'], ['Peking','China'], ['New Delhi','India'],
  ['St Petersburg','Russia'], ['Saint Petersburg','Russia']];
const ambiguousCities = new Set(['NICE','MOBILE','VICTORIA','HAMILTON','MALE','GEORGETOWN','SAN JOSE']);
function mentionedCountriesNearDates(text, dates) {
  const words = [...text.matchAll(/[\p{L}\p{N}]+/gu)].map(match => ({
    value: match[0], start: match.index, end: match.index + match[0].length,
  }));
  const mentions = [];
  const collect = (name, code) => {
    const parts = key(name).split(' ');
    if (!code || !parts[0]) return;
    for (let i = 0; i <= words.length - parts.length; i++) {
      if (!parts.every((part, offset) => words[i + offset].value === part)) continue;
      const start = words[i].start, end = words[i + parts.length - 1].end;
      if (!mentions.some(span => start < span.end && end > span.start)) mentions.push({ start, end, code });
    }
  };
  for (const [name, code] of countryNames) collect(name, code);
  for (const [city, country] of cityAliases) {
    if (!ambiguousCities.has(key(city))) collect(city, countryCode(country));
  }
  return [...new Set(mentions.filter(mention => dates.some(date => {
    if (mention.start < date.end && mention.end > date.start) return false;
    const [left, right] = mention.end <= date.start ? [mention.end, date.start] : [date.end, mention.start];
    return words.filter(word => word.start >= left && word.end <= right).length <= 5;
  })).map(mention => mention.code))];
}

export function addRefusalTravelCheck(entries, source = [], today = new Date()) {
  const radio = entries.find(row => /^Have you traveled to any countries\/regions within the last five years\??$/i.test(row.question));
  // The check also runs when the refusal or its explanation is absent.
  if (radio) recordCheck(radio, 'Страна и дата визового отказа за последние пять лет');
  const refusal = source.findIndex(row => /^Have you ever been refused a U\.S\. visa, or been refused admission to the United States/i.test(row.question));
  if (refusal < 0 || !/^YES$/i.test(clean(source[refusal].answer))) return;
  const explanation = source.slice(refusal + 1, refusal + 3).find(row => /^Explain$/i.test(row.question));
  if (!explanation) return;
  const text = clean(explanation.answer).normalize('NFD').replace(/\p{M}/gu, '').toUpperCase();
  const dates = recentDates(text, today);
  if (!dates.length) return;
  const mentioned = mentionedCountriesNearDates(text, dates);
  if (!mentioned.length) return;
  const lists = entries.filter(row => row.section === 'Additional' && /^Country\/Region(?: \(\d+\))?$/i.test(row.question)
    && !absent.test(clean(row.answer)));
  const listed = new Set(lists.flatMap(row => clean(row.answer).split(/[;|\n]+/u)).map(countryCode).filter(Boolean));
  const missing = mentioned.filter(code => !listed.has(code));
  const target = lists[0] || radio;
  if (!target) return;
  recordCheck(target, 'Страны из пояснения об отказе за последние пять лет');
  if (missing.length) {
    const names = missing.map(countryDisplayName).join(', ');
    addLinkedComment(target, findTarget(entries, explanation),
      'Возможно, в списке поездок не указана страна предыдущего обращения за визой: ' + names + '. Проверьте.',
      'В пояснении об отказе упоминается страна, которой нет в списке поездок: ' + names + '. Сверьте список.');
  }
}
