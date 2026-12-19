import { countryCode } from './personal-comments.js';
import { addLinkedComment } from './linked-comments.js';
import { recordCheck } from './check-record.js';
import { ceacCountryLabels } from './ceac-country-labels.js';
import { visaPostCities } from './visa-post-cities.js';

// Designated NIV posts supplied for this project. Cities are scoped to countries.
const designated = {
  AF: ['Islamabad, PK'], BY: ['Vilnius, LT', 'Warsaw, PL'],
  TD: ['Yaoundé, CM'], CU: ['Georgetown, GY'], HT: ['Nassau, BS'],
  IR: ['Dubai, AE'], LY: ['Tunis, TN'], NE: ['Ouagadougou, BF'],
  RU: ['Astana, KZ', 'Warsaw, PL'], SO: ['Nairobi, KE'],
  SS: ['Nairobi, KE'], SD: ['Cairo, EG'], SY: ['Amman, JO'],
  UA: ['Krakow, PL', 'Warsaw, PL'], VE: ['Bogota, CO'],
  YE: ['Riyadh, SA'], ZW: ['Johannesburg, ZA'],
};
const clean = value => String(value || '').trim();
const absent = /^(?:|—|–|-|DOES NOT APPLY|DO NOT KNOW|N\/A)$/i;
// CEAC labels that differ from Intl region names or are absent from the shared ISO list.
const ceacAliases = new Map(Object.entries({
  'ANTIGUA AND BARBUDA': 'AG', 'CABO VERDE': 'CV', 'HONG KONG BNO': 'HK',
  'ITALY': 'IT', 'SAO TOME AND PRINCIPE': 'ST', 'ST. KITTS AND NEVIS': 'KN',
  'ST. VINCENT AND THE GRENADINES': 'VC', 'TRINIDAD AND TOBAGO': 'TT',
  'TURKS AND CAICOS ISLANDS': 'TC', 'WALLIS AND FUTUNA ISLANDS': 'WF',
}));
const ceacCountries = new Set(ceacCountryLabels);
function locationCountryCode(value) {
  const label = clean(value).toUpperCase();
  return countryCode(label) || (ceacCountries.has(label) ? ceacAliases.get(label) : '') || '';
}
const cityKey = value => clean(value).normalize('NFD').replace(/\p{M}/gu, '')
  .toUpperCase().replace(/[^\p{L}\p{N}]+/gu, ' ').trim()
  .replace(/^CRACOW$|^KRAKOW$/, 'KRAKOW').replace(/^ASTANA CITY$/, 'ASTANA');
const postKey = value => {
  const [city, country] = value.split(', ');
  return cityKey(city) + '|' + country;
};

function countryAtEnd(value) {
  const parts = clean(value).split(',').map(clean).filter(Boolean);
  for (let i = 0; i < parts.length; i++) {
    const code = locationCountryCode(parts.slice(i).join(', '));
    if (code) return { code, prefix: parts.slice(0, i).join(', ') };
  }
  return { code: '', prefix: '' };
}

function submissionPlace(value) {
  const end = countryAtEnd(value);
  if (end.code) return end;
  const parts = clean(value).split(',').map(clean).filter(Boolean);
  // CEAC can display a UK constituent country after the city.
  if (parts.length === 2 && /^(?:ENGLAND|SCOTLAND|WALES|NORTHERN IRELAND)$/i.test(parts[1])) {
    const city = cityKey(parts[0]);
    const post = visaPostCities.find(([name, country]) => cityKey(name) === city && locationCountryCode(country) === 'GB');
    if (post) return { code: 'GB', prefix: parts[0] };
  }
  for (let i = parts.length - 1; i > 0; i--) {
    const code = locationCountryCode(parts.slice(0, i).join(', '));
    if (code) return { code, prefix: parts.slice(i).join(', ') };
  }
  return end;
}

function homeCountry(home, source) {
  const start = source.findIndex(row => row.order === home.order);
  if (start >= 0) {
    for (const row of source.slice(start + 1, start + 7)) {
      if (/^Country\/Region$/i.test(row.question)) return locationCountryCode(row.answer);
      if (!/^(?:Home Address(?: \(Line 2\))?|Street Address \(Line 2\)|City|State\/Province|Postal Zone\/(?:ZIP|Zip) Code|ZIP Code|Postal Code)$/i.test(row.question)) break;
    }
  }
  return countryAtEnd(home.answer).code;
}

export function addResidenceLocationChecks(entries, source = []) {
  // Older address checks linked a redundant warning to nationality as well.
  const legacyWarnings = new Set([
    'Страна проживания отличается от гражданства. Сверьте адрес и статус проживания.',
    'Гражданство отличается от страны проживания. Сверьте адрес и статус проживания.',
  ]);
  for (const entry of entries) {
    if (entry.comment) entry.comment = String(entry.comment).split('\n')
      .filter(message => !legacyWarnings.has(message.trim())).join('\n');
  }
  const primary = entries.find(e => /^Country\/Region of Origin \(Nationality\)$/i.test(e.question));
  const otherAnswer = entries.find(e => /^Do you hold or have you held any nationality other than/i.test(e.question));
  const residenceAnswer = entries.find(e => /^Are you a permanent resident of a country\/region other than/i.test(e.question));
  const other = /^YES$/i.test(clean(otherAnswer?.answer))
    ? entries.filter(e => /^Other Country\/Region of Origin \(Nationality\)(?:\s*\(\d+\))?$/i.test(clean(e.question))) : [];
  const residences = /^YES$/i.test(clean(residenceAnswer?.answer))
    ? entries.filter(e => /^Other Permanent Resident Country\/Region(?:\s*\(\d+\))?$/i.test(clean(e.question))) : [];
  const codes = row => clean(row?.answer).split(/\s*;\s*/u).map(locationCountryCode).filter(Boolean);
  const nationalities = [primary, ...other].flatMap(codes);
  const allowed = new Set([...nationalities, ...residences.flatMap(codes)]);
  // Incomplete citizenship/residence data cannot establish a mismatch.
  if (!nationalities.length || !locationCountryCode(primary?.answer)
      || (/^YES$/i.test(clean(otherAnswer?.answer)) && (!other.length || other.some(e => !codes(e).length)))
      || (/^YES$/i.test(clean(residenceAnswer?.answer)) && (!residences.length || residences.some(e => !codes(e).length)))) return;
  const home = entries.find(e => /^Home Address$/i.test(e.question));
  const homeCode = home && homeCountry(home, source);
  if (homeCode) {
    recordCheck(home, 'Страна домашнего адреса и гражданство / проживание');
    if (!allowed.has(homeCode)) addLinkedComment(home, null,
      'Страна домашнего адреса не совпадает с основным или дополнительным гражданством либо страной постоянного проживания. Проверьте, есть ли разрешение на постоянное проживание в этой стране и правильно ли указан адрес.');
  }
  const location = entries.find(e => /^Location where you will be submitting your application$/i.test(e.question))
    || entries.find(e => /^Current Location$/i.test(e.question))
    || entries.find(e => /^Location(?:\s*\(\d+\))?$/i.test(e.question) && e.section === 'Location and Assistance');
  if (!location || absent.test(clean(location.answer))) return;
  const purpose = entries.find(e => /^Purpose of Trip to the U\.S\. \(1\)(?: \/ Specify)?$/i.test(e.question));
  // State Department guidance excludes these visa classes from the location rule.
  if (/(?:^|[^A-Z0-9])(?:[AG]\s*[-–]?\s*[1-5]|C\s*[-–]?\s*[23]|NATO(?:\s*[-–]?\s*[1-7])?)(?![A-Z0-9])/iu.test(clean(purpose?.answer))) return;
  const { code, prefix } = submissionPlace(location.answer);
  if (!code) {
    recordCheck(location, 'Место собеседования и гражданство / проживание');
    addLinkedComment(location, null, 'Не удалось определить страну места подачи. Проверьте город и страну подачи.');
    return;
  }
  const post = cityKey(prefix);
  if (!post) return;
  recordCheck(location, 'Место собеседования и гражданство / проживание');
  if (allowed.has(code)) return;
  const designatedPosts = nationalities.flatMap(n => designated[n] || []).map(postKey);
  if (designatedPosts.includes(post + '|' + code)) return;
  addLinkedComment(location, null,
    'Место подачи не совпадает с допустимым перечнем посольств/консульств для указанных стран гражданства и постоянного проживания. Проверьте возможность прохождения собеседования в указанном городе.');
}
