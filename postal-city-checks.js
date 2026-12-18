import { countryCode, romanizeRussian } from './personal-comments.js';
import { isAddressQuestion } from './extended-address-checks.js';
import { isAddressReference } from './address-reference.js';
import { postalCountries } from './postal-countries.js';
import { postalSupplements } from './postal-supplements.js';

const clean = value => String(value || '').trim();
const absent = /^(?:|—|–|-|DOES NOT APPLY|DO NOT KNOW|N\/A)$/i;
const postalKey = (value, country = '') => {
  const key = clean(value).toUpperCase().replace(/[\s-]/gu, '');
  return country === 'AZ' && /^\d{4}$/u.test(key) ? 'AZ' + key : key;
};
const nameKey = value => clean(value).normalize('NFD').replace(/\p{M}/gu, '')
  .replace(/ı/gu, 'i').replace(/ə/giu, 'a')
  .toUpperCase().replace(/\b(?:VILLAGE|TOWN|SETTLEMENT|SELO|DEREVNYA|STANITSA|KHUTOR|GOROD)\s+OF\s+/gu, '')
  .replace(/\b(?:CITY|VILLAGE|TOWN|SETTLEMENT|SELO|DEREVNYA|STANITSA|KHUTOR|GOROD|REGION|PROVINCE|STATE|DISTRICT|OBLAST|KRAI|KRAY)\b/gu, '')
  .replace(/\s+\d+$/u, '')
  .replace(/[^\p{L}\p{N}]/gu, '');
const cityAliases = new Map([
  ['BAKI', 'BAKU'],
  ['MOSCOW', 'MOSKVA'], ['SAINTPETERSBURG', 'SANKTPETERBURG'], ['STPETERSBURG', 'SANKTPETERBURG'],
  ['KIEV', 'KYIV'], ['KYYIV', 'KYIV'], ['KHARKIV', 'KHARKIV'], ['KHARKOV', 'KHARKIV'],
  ['MINSK', 'MINSK'], ['ODESSA', 'ODESA'], ['LVOV', 'LVIV'],
]);
function comparableName(value) {
  const cyrillic = clean(value).replace(/і/giu, 'и').replace(/ї/giu, 'йи')
    .replace(/є/giu, 'е').replace(/ґ/giu, 'г');
  const key = nameKey(romanizeRussian(cyrillic)).replace(/^(?:SAINT|ST)PETERBURG$/u, 'SANKTPETERBURG');
  return cityAliases.get(key) || key;
}
function latinPlace(value) {
  const text = clean(value).replace(/і/giu, 'и').replace(/ї/giu, 'йи')
    .replace(/є/giu, 'е').replace(/ґ/giu, 'г');
  const latin = romanizeRussian(text);
  return /[^\p{Script=Latin}\p{M}\p{N}\s.,'’()-]/u.test(latin) ? '' : latin;
}
function similarName(a, b) {
  if (Math.abs(a.length - b.length) > 2 || Math.min(a.length, b.length) < 5) return false;
  let previous = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    const current = [i];
    for (let j = 1; j <= b.length; j++)
      current[j] = Math.min(current[j - 1] + 1, previous[j] + 1, previous[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
    previous = current;
  }
  return previous[b.length] <= 2;
}
const addressRow = /^(?:(?:Home|Mailing|Street|Employer|School|U\.S\. Contact|Present Employer or School) Address|Address of Institution|Address where you will stay in the U\.S\.|Street Address|Address)(?:\s*\((?:Line 1|\d+)\))?$/i;
const postalRow = /^(?:Postal Zone\/(?:ZIP|Zip) Code|Postal Code|ZIP Code)(?:\s*\(\d+\))?$/i;
const cityRow = /^(?:City|(?:Employer|School|Contact) City)(?:\s*\(\d+\))?$/i;
const countryRow = /^Country\/Region(?:\s*\(\d+\))?$/i;
const componentRow = /^(?:State\/Province|(?:Home |Mailing |Street |Employer )?Address\s*\(?Line\s*2\)?|Street Line 2|Line 2)(?:\s*\(\d+\))?$/i;

// Use the original components when available. Skip references and ambiguous layouts.
export function collectPostalAddresses(entries, source = []) {
  const found = [];
  for (const target of entries) {
    if (!isAddressQuestion(clean(target.question)) || isAddressReference(target.answer)) continue;
    let start = source.findIndex(row => row.order === target.order);
    if (start >= 0 && !addressRow.test(clean(source[start].question))) {
      const offset = source.slice(start + 1, start + 10).findIndex(row => addressRow.test(clean(row.question)));
      start = offset < 0 ? -1 : start + 1 + offset;
    }
    let city = '', state = '', postal = '', country = '';
    if (start >= 0 && !isAddressReference(source[start].answer)) {
      for (const row of source.slice(start + 1, start + 9)) {
        const label = clean(row.question);
        if (cityRow.test(label)) city = clean(row.answer);
        else if (/^State\/Province(?:\s*\(\d+\))?$/i.test(label)) state = clean(row.answer);
        else if (postalRow.test(label)) postal = clean(row.answer);
        else if (countryRow.test(label)) { country = clean(row.answer); break; }
        else if (!componentRow.test(label)) break;
      }
    }
    if (!country && (target.section === 'U.S. Contact' || target.section === 'SEVIS'
      || /^Address where you will stay in the U\.S\./i.test(target.question))) country = 'US';
    if (!city || !postal || !country) {
      const parts = clean(target.answer).split(',').map(clean).filter(Boolean);
      const lastCountry = parts.length > 1 && countryCode(parts.at(-1)) ? parts.pop() : '';
      country ||= lastCountry;
      if (parts.length >= 2 && country) {
        const tail = parts.at(-1);
        const match = tail.match(/(?:^|\s)([A-Z]{1,2}\d[A-Z\d]?\s*\d[A-Z]{2}|[A-Z]\d[A-Z]\s?\d[A-Z]\d|\d{3}-\d{4}|\d{3}\s\d{3}|\d{3,10}(?:-\d{3,4})?)$/iu);
        if (match) {
          postal ||= match[1];
          const before = tail.slice(0, match.index).trim();
          // A separate state may precede the ZIP. A city must have its own component.
          if (!city && before && parts.length >= 3) {
            city = parts.at(-2);
            state ||= before;
          }
          else if (!city && !before && parts.length >= 3) {
            const previous = parts.at(-2);
            city = parts.length >= 4 ? parts.at(-3) : previous;
          }
        }
      }
    }
    const iso = countryCode(country);
    // PDF exports sometimes repeat the state at the end of the city field.
    if (state && !absent.test(state)) {
      const cityWords = city.split(/\s+/u), stateWords = state.split(/\s+/u);
      if (cityWords.length > stateWords.length
        && nameKey(cityWords.slice(-stateWords.length).join(' ')) === nameKey(state))
        city = cityWords.slice(0, -stateWords.length).join(' ');
    }
    if (iso && (postalCountries.has(iso) || postalSupplements[iso]) && !absent.test(city) && !absent.test(postal))
      found.push({ target, city, postal, country: iso,
        localities: clean(target.answer).split(',').map(clean).slice(1, -1) });
  }
  return found;
}

function matchesRussianDistrict(city, record) {
  // GeoNames often lists a locality under its district rather than its parent city.
  const district = clean(record[2]).replace(/\s+(?:район|городской округ|муниципальный округ|district|raion)$/iu, '');
  if (!district || district === clean(record[2]) && !/(?:skiy|sky|skii|skij)$/iu.test(district)) return false;
  const districtKey = comparableName(district);
  const stem = districtKey.replace(/(?:INSKIY|INSKY|INSKII|INSKIJ|SKIY|SKY|SKII|SKIJ)$/u, '');
  const cityKey = comparableName(city);
  return stem.length >= 5 && stem !== districtKey
    && (cityKey === stem || cityKey.replace(/[AOE]$/u, '') === stem);
}

export function postalCityComment(city, postal, records, country = '', localities = []) {
  if (!Array.isArray(records) || !records.length) return '';
  // A postal locality may be listed alongside its parent city in the address.
  // Match complete components against the postal locality, never against a street substring.
  const supplied = [city, ...localities].flatMap(value => clean(value).split(',')).map(comparableName).filter(Boolean);
  if (records.some(([locality]) => supplied.includes(comparableName(locality)))) return '';
  const input = nameKey(city);
  if (!input) return '';
  const names = records.flat().filter(Boolean);
  if (names.some(name => nameKey(name) === input)) return '';
  const comparable = comparableName(city);
  const candidates = names.map(comparableName);
  if (candidates.some(name => name === comparable || similarName(name, comparable))) return '';
  // Some postal datasets append the post-office number to the locality name.
  const digits = postalKey(postal, country).replace(/\D/gu, '');
  if (records.some(([locality]) => {
    const match = clean(locality).match(/^(.+?)[\s-]+(\d{2,4})$/u);
    return match && digits.endsWith(match[2]) && comparableName(match[1]) === comparable;
  })) return '';
  if (country === 'RU' && records.some(record => matchesRussianDistrict(city, record))) return '';
  // GeoNames often uses local scripts. Different scripts alone cannot prove a mismatch.
  const script = value => /\p{Script=Cyrillic}/u.test(value) ? 'cyrillic'
    : /\p{Script=Latin}/u.test(value) ? 'latin' : 'other';
  if (!names.some(name => script(name) === script(city))
    && !names.some(name => /\p{Script=Cyrillic}/u.test(name) && /\p{Script=Latin}/u.test(city))) return '';
  const seen = new Set();
  const places = records.map(row => latinPlace(row[0])).filter(place => {
    const key = comparableName(place);
    if (!key || seen.has(key)) return false;
    seen.add(key);
    return true;
  });
  if (!places.length) return 'Индекс ' + postal + ' не совпадает с указанным городом. Проверьте город и индекс.';
  return 'Индекс ' + postal + ' указан для: ' + places.slice(0, 3).join(', ')
    + '. Проверьте город и индекс.';
}

const cache = new Map();
async function loadCountry(country) {
  if (cache.has(country)) return cache.get(country);
  const promise = (async () => {
    const response = await fetch(new URL('./postal-data/' + country + '.bin', import.meta.url));
    if (!response.ok) return null;
    const bytes = new Uint8Array(await response.arrayBuffer());
    const stream = new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip'));
    return JSON.parse(await new Response(stream).text());
  })().catch(() => null);
  if (cache.size >= 8) cache.delete(cache.keys().next().value);
  cache.set(country, promise);
  return promise;
}

export async function checkPostalCity(city, postal, country, onChecked = () => {}, localities = []) {
  const supplement = postalSupplements[country]?.[postalKey(postal, country)];
  if (supplement) {
    onChecked();
    return postalCityComment(city, postal, supplement, country, localities);
  }
  if (!postalCountries.has(country)) return '';
  const data = await loadCountry(country);
  const key = postalKey(postal, country);
  const records = data?.[key] || (country === 'US' && /^\d{9}$/.test(key) ? data?.[key.slice(0, 5)] : null)
    || (country === 'CA' && /^[A-Z]\d[A-Z]\d[A-Z]\d$/.test(key) ? data?.[key.slice(0, 3)] : null);
  if (!records?.length) return '';
  onChecked();
  return postalCityComment(city, postal, records, country, localities);
}
