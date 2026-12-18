import { countryCode, romanizeRussian } from './personal-comments.js';
import { normalizeRussianCity } from './russian-regions.js';
import { isAddressReference } from './address-reference.js';
import { recordCheck } from './check-record.js';
import { addLinkedComment } from './linked-comments.js';

const clean = value => String(value || '').trim();
const absent = /^(?:|—|–|-|DOES NOT APPLY|DO NOT KNOW|N\/A|OTHER\s*\(\s*SPECIFY ADDRESS\s*\))$/i;
const aliases = new Map([
  ['WIEN', 'VIENNA'], ['MUNICH', 'MUNCHEN'], ['ROME', 'ROMA'],
  ['FLORENCE', 'FIRENZE'], ['MILAN', 'MILANO'], ['PRAGUE', 'PRAHA'],
  ['WARSAW', 'WARSZAWA'], ['LISBON', 'LISBOA'], ['MOSCOW', 'MOSKVA'],
  ['KIEV', 'KYIV'], ['BAKI', 'BAKU']
]);
function cityKey(value, country) {
  const russian = country === 'RU' ? normalizeRussianCity(value, 'RUS') : '';
  let key = romanizeRussian(russian || value).normalize('NFD').replace(/\p{M}/gu, '')
    .toUpperCase().replace(/^ST\.?\s+/u, 'SAINT ').replace(/[^\p{L}\p{N}]/gu, '');
  if (/^(?:SAINTPETERSBURG|SANKTPETERBURG|SAINTPETERBURG)$/u.test(key)) key = 'SANKTPETERBURG';
  return aliases.get(key) || key;
}

function addressCity(entry, source) {
  if (!entry || isAddressReference(entry.answer) || absent.test(clean(entry.answer))) return null;
  const start = source.findIndex(row => row.order === entry.order);
  if (start >= 0) {
    // The displayed answer may combine several original PDF fields.
    const rows = source.slice(start + 1, start + 10);
    let city = '', country = '';
    for (const row of rows) {
      const label = clean(row.question);
      if (/^City$/i.test(label)) city = clean(row.answer);
      else if (/^Country\/Region$/i.test(label)) { country = clean(row.answer); break; }
      else if (!/^(?:State\/Province|Postal Zone\/(?:ZIP|Zip) Code|(?:Home |Street |Present Employer or School )?Address \(Line 2\))$/i.test(label)) break;
    }
    if (!absent.test(city)) return { city, country: countryCode(country) };
  }
  const parts = clean(entry.answer).split(',').map(clean).filter(Boolean);
  if (parts.length < 3 || isAddressReference(entry.answer)) return null;
  const country = countryCode(parts.at(-1));
  if (!country) return null;
  parts.pop();
  if (/^[A-Z\d -]*\d[A-Z\d -]*$/iu.test(parts.at(-1))) parts.pop();
  else if (/\s\d{4,6}(?:-\d{4})?$/u.test(parts.at(-1)))
    parts[parts.length - 1] = parts.at(-1).replace(/\s\d{4,6}(?:-\d{4})?$/u, '');
  if (parts.length < 2) return null;
  if (parts.length > 2 && /\b(?:REGION|OBLAST|KRAI|KRAY|PROVINCE|STATE|REPUBLIC|COUNTY)\b/i.test(parts.at(-1))) parts.pop();
  const city = parts.at(-1);
  return absent.test(city) || /\d/u.test(city) ? null : { city, country };
}

export function addWorkCityCheck(entries, source = []) {
  const home = entries.find(entry => /^Home Address$/i.test(entry.question));
  const work = entries.find(entry => /^Present Employer or School Address$/i.test(entry.question));
  const homeCity = addressCity(home, source), workCity = addressCity(work, source);
  if (!homeCity || !workCity) return;
  const homeKey = cityKey(homeCity.city, homeCity.country), workKey = cityKey(workCity.city, workCity.country);
  if (!homeKey || !workKey) return;
  recordCheck(work, 'Сравнение города работы с домашним адресом');
  if (homeKey !== workKey || (homeCity.country && workCity.country && homeCity.country !== workCity.country))
    addLinkedComment(work, null, 'Город работы отличается от города в Home Address. Сверьте адреса.');
}
