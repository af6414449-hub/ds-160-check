import { countryCode } from './personal-comments.js';
import { phoneCountryData } from './phone-country-data.js';

const clean = value => String(value || '').trim();
const address = /^(?:Home Address|Mailing Address|Present Employer or School Address|Employer Address|U\.S\. Contact Address|Address where you will stay in the U\.S\.|Address of Institution|School Address|Street Address|Friend's Address|Address of Person\/Company Paying for Trip)(?:\s*\((?:Line 1|\d+)\))?$/i;
const identity = /^(?:Name \(\d+\)|Employer Name(?: \(\d+\))?|Present Employer or School Name|Contact Person Name in the U\.S\.|Organization Name in the U\.S\.|Name of Person Paying for Your Trip|Person\/Entity Paying for Your Trip|Home Address|Mailing Address)$/i;
const component = /^(?:City|State\/Province|Postal Zone\/(?:ZIP|Zip) Code|Postal Code|ZIP Code|(?:Home |Mailing |Street )?Address \(Line 2\))$/i;

function addressCountry(source, index) {
  const row = source[index];
  if (/^(?:U\.S\. Contact Address|Address where you will stay in the U\.S\.)$/i.test(row.question)) return 'US';
  for (const next of source.slice(index + 1, index + 8)) {
    if (/^Country\/Region$/i.test(next.question)) return countryCode(next.answer);
    if (!component.test(next.question)) break;
  }
  // Some PDFs contain one combined address.
  return countryCode(clean(row.answer).split(',').at(-1));
}

export function phoneAddressCountry(raw, source) {
  const index = source.findIndex(row => row.order === raw.order);
  if (index < 0) return '';
  const label = clean(raw.question);
  const primaryIndex = source.findIndex(row => /^Primary Phone Number$/i.test(row.question));
  const applicantWork = /^Work Phone Number$/i.test(label) && primaryIndex >= 0
    && index > primaryIndex && index - primaryIndex <= 3;
  if (applicantWork) {
    const work = source.findIndex(row => /^Present Employer or School Address$/i.test(row.question));
    const country = work < 0 ? '' : addressCountry(source, work);
    if (country) return country;
  }
  if (/^(?:(?:Primary|Secondary) Phone Number|(?:Additional|Other) Phone Number)$/i.test(label) || applicantWork) {
    const home = source.findIndex(row => /^Home Address(?: \(Line 1\))?$/i.test(row.question));
    return home < 0 ? '' : addressCountry(source, home);
  }
  const candidates = [];
  for (let i = Math.max(0, index - 14); i < Math.min(source.length, index + 15); i++) {
    if (!address.test(clean(source[i].question))) continue;
    const between = source.slice(Math.min(i, index) + 1, Math.max(i, index));
    if (between.some(row => identity.test(clean(row.question)))) continue;
    const country = addressCountry(source, i);
    if (country) candidates.push({ country, distance: Math.abs(i - index) });
  }
  candidates.sort((a,b) => a.distance - b.distance);
  if (candidates.length && (candidates.length === 1 || candidates[0].distance !== candidates[1].distance
    || candidates[0].country === candidates[1].country)) return candidates[0].country;
  // US contact addresses do not always include a country row.
  const contact = source.slice(Math.max(0, index - 12), index).findLast(row =>
    /^(?:Contact Person Name in the U\.S\.|Organization Name in the U\.S\.)$/i.test(row.question));
  if (contact && !source.slice(source.indexOf(contact) + 1, index).some(row =>
    /^(?:Name \(\d+\)|Employer Name|Present Employer or School Name)$/i.test(row.question))) return 'US';
  return '';
}

export function possibleMissingPhoneCode(value, country) {
  const info = phoneCountryData[countryCode(country)];
  if (!info || !/^[+\d\s().-]+$/u.test(clean(value))) return '';
  const digits = clean(value).replace(/\D/gu, '');
  const [code, lengths] = info;
  if (digits.startsWith(code)) return '';
  return lengths.includes(digits.length) && code.length + digits.length <= 15
    ? 'Возможно, не указан код +' + code + '.' : '';
}
