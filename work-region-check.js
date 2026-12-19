import { countryCode, romanizeRussian } from './personal-comments.js';
import { normalizeRussianRegion } from './russian-regions.js';
import { isAddressReference } from './address-reference.js';
import { recordCheck } from './check-record.js';
import { addLinkedComment } from './linked-comments.js';

const clean = value => String(value || '').trim();
const absent = /^(?:|—|–|-|DOES NOT APPLY|DO NOT KNOW|N\/A|OTHER\s*\(\s*SPECIFY ADDRESS\s*\))$/i;
const postal = /^(?:[A-Z\d][A-Z\d -]*\d[A-Z\d -]*|\d+)$/i;

function addressRegion(entry, source) {
  if (!entry || isAddressReference(entry.answer) || absent.test(clean(entry.answer))) return null;
  const start = source.findIndex(row => row.order === entry.order);
  if (start >= 0) {
    let region = '', country = '';
    for (const row of source.slice(start + 1, start + 10)) {
      const label = clean(row.question);
      if (/^State\/Province$/i.test(label)) region = clean(row.answer);
      else if (/^Country\/Region$/i.test(label)) { country = clean(row.answer); break; }
      else if (!/^(?:City|Postal Zone\/(?:ZIP|Zip) Code|(?:Home |Street |Present Employer or School )?Address \(Line 2\))$/i.test(label)) break;
    }
    if (region || country) return absent.test(region) ? null : { region, country: countryCode(country) };
  }
  // Combined answers may contain street, city, region, postal code and country.
  const parts = clean(entry.answer).split(',').map(clean).filter(Boolean);
  const country = countryCode(parts.at(-1));
  if (!country) return null;
  parts.pop();
  if (postal.test(parts.at(-1) || '')) parts.pop();
  if (parts.length < 3) return null;
  const region = parts.at(-1);
  return absent.test(region) ? null : { region, country };
}

function regionKey(region, country) {
  const russian = country === 'RU' ? normalizeRussianRegion(region, 'RUS') : '';
  return romanizeRussian(russian || region).normalize('NFD').replace(/\p{M}/gu, '')
    .toUpperCase().replace(/\b(?:REGION|OBLAST|OBL\.?|KRAI|KRAY|PROVINCE|STATE|REPUBLIC|TERRITORY)\b\.?/gu, '')
    .replace(/[^\p{L}\p{N}]/gu, '');
}

export function addWorkRegionCheck(entries, source = []) {
  const home = entries.find(entry => /^Home Address$/i.test(entry.question));
  const work = entries.find(entry => /^Present Employer or School Address$/i.test(entry.question));
  const homeRegion = addressRegion(home, source), workRegion = addressRegion(work, source);
  if (!homeRegion || !workRegion) return;
  const homeKey = regionKey(homeRegion.region, homeRegion.country);
  const workKey = regionKey(workRegion.region, workRegion.country);
  if (!homeKey || !workKey) return;
  recordCheck(work, 'Сравнение региона работы с домашним адресом');
  if (homeKey !== workKey || (homeRegion.country && workRegion.country && homeRegion.country !== workRegion.country))
    addLinkedComment(work, null, 'Регион работы отличается от региона в Home Address. Сверьте адреса.');
}
