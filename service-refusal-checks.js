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
    entry.comment = [entry.comment, message].filter(Boolean).join(' ');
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
const findTarget = (entries, row) => row && (entries.find(entry => entry.order === row.order)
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
  if (compareSchoolAddress(school.answer, address) !== 'equal')
    append(school, 'Адрес школы отличается от U.S. Contact Address. Сверьте оба адреса.');
}

const months = ['JANUARY','FEBRUARY','MARCH','APRIL','MAY','JUNE','JULY','AUGUST','SEPTEMBER','OCTOBER','NOVEMBER','DECEMBER'];
const monthPattern = months.map(month => month + '|' + month.slice(0, 3)).join('|');
function dateAt(year, month = 1, day = 1) {
  const date = new Date(year, month - 1, day);
  return date.getFullYear() === year && date.getMonth() === month - 1 && date.getDate() === day ? date : null;
}
function recentDate(text, today) {
  const now = new Date(today.getFullYear(), today.getMonth(), today.getDate());
  const year = now.getFullYear() - 5, month = now.getMonth();
  const cutoff = new Date(year, month, Math.min(now.getDate(), new Date(year, month + 1, 0).getDate()));
  const ranges = [];
  let remaining = text.toUpperCase();
  const consume = (pattern, parse) => {
    remaining = remaining.replace(pattern, (...args) => {
      const date = parse(...args);
      if (date) ranges.push(date);
      return ' '.repeat(args[0].length);
    });
  };
  const monthNumber = name => months.findIndex(m => m === name || m.slice(0, 3) === name) + 1;
  consume(/\b(\d{4})-(\d{1,2})-(\d{1,2})\b/g, (_, y, m, d) => dateAt(+y, +m, +d));
  consume(new RegExp('\\b(\\d{1,2})\\s+(' + monthPattern + ')\\s*,?\\s*(\\d{4})\\b', 'g'),
    (_, d, m, y) => dateAt(+y, monthNumber(m), +d));
  consume(new RegExp('\\b(' + monthPattern + ')\\s+(\\d{1,2}),?\\s+(\\d{4})\\b', 'g'),
    (_, m, d, y) => dateAt(+y, monthNumber(m), +d));
  consume(/\b(\d{1,2})[/.](\d{1,2})[/.](\d{4})\b/g, (_, a, b, y) => {
    const options = [dateAt(+y, +a, +b), dateAt(+y, +b, +a)].filter(Boolean);
    return options.length ? new Date(Math.min(...options)) : null;
  });
  consume(new RegExp('\\b(' + monthPattern + ')\\s+(\\d{4})\\b', 'g'), (_, m, y) => dateAt(+y, monthNumber(m)));
  consume(/\b(20\d{2}|19\d{2})\b/g, (_, y) => dateAt(+y));
  // For a month or year without a day, its first day is the conservative bound.
  return ranges.some(date => date > cutoff && date <= now);
}

const countryNames = countryNamesForMatching().sort((a, b) => b[0].length - a[0].length);
const cityAliases = [...visaPostCities, ['Moskva','Russia'], ['Peking','China'], ['New Delhi','India'],
  ['St Petersburg','Russia'], ['Saint Petersburg','Russia']];
const ambiguousCities = new Set(['NICE','MOBILE','VICTORIA','HAMILTON','MALE','GEORGETOWN','SAN JOSE']);
function mentionedCountries(text) {
  const normalized = ' ' + key(text) + ' ';
  const codes = new Set();
  let remaining = normalized;
  for (const [name, code] of countryNames) {
    if (remaining.includes(' ' + name + ' ')) {
      codes.add(code);
      remaining = remaining.replaceAll(' ' + name + ' ', ' ');
    }
  }
  for (const [city, country] of cityAliases) {
    const name = key(city);
    if (ambiguousCities.has(name) || !normalized.includes(' ' + name + ' ')) continue;
    const code = countryCode(country);
    if (code) codes.add(code);
  }
  return [...codes];
}

export function addRefusalTravelCheck(entries, source = [], today = new Date()) {
  const radio = entries.find(row => /^Have you traveled to any countries\/regions within the last five years\??$/i.test(row.question));
  // The check also runs when the refusal or its explanation is absent.
  if (radio) recordCheck(radio, 'Страна и дата визового отказа за последние пять лет');
  const refusal = source.findIndex(row => /^Have you ever been refused a U\.S\. visa, or been refused admission to the United States/i.test(row.question));
  if (refusal < 0 || !/^YES$/i.test(clean(source[refusal].answer))) return;
  const explanation = source.slice(refusal + 1, refusal + 3).find(row => /^Explain$/i.test(row.question));
  if (!explanation || !recentDate(clean(explanation.answer), today)) return;
  const mentioned = mentionedCountries(explanation.answer);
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
    append(target, 'Возможно, в списке поездок не указана страна предыдущего обращения за визой: ' + names + '. Проверьте.');
  }
}
