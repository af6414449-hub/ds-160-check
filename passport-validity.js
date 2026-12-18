import { countryCode } from './personal-comments.js';
import { ceacCountryLabels } from './ceac-country-labels.js';

// Countries supplied for the six-month exception, expressed as CEAC country codes.
const exemptCodes = new Set(`AD AO AG AR AM AW AU AT BS BB BE BZ BM BO BA BR BG MM CA CL CO CR CI HR CY CZ
DK DM DO EG SV EE ET FJ FI FR GA GE DE GR GD GT GN GY HT HK HU IS IN ID IE IL IT JM JP XK LV LB LY LI LT LU
MO MK MG MV MY MT MR MU MX MC MN ME MZ NP NL NZ NI NG NO PK PW PA PG PY PE PH PL PT QA RO RU SM SA RS SC SG
SK SI ZA KR ES LK KN LC VC SR SE CH TW TH TT TN TR TV UA AE GB UY UZ VA VE ZW`.split(/\s+/u));
const aliases = new Map([
  ['HONG KONG', 'HK'], ['MACEDONIA', 'MK'],
  ['ANTIGUA AND BARBUDA', 'AG'], ['BAHAMAS, THE', 'BS'],
  ['ST. KITTS AND NEVIS', 'KN'], ['ST. LUCIA', 'LC'],
  ['ST. VINCENT AND THE GRENADINES', 'VC'], ['TRINIDAD AND TOBAGO', 'TT'],
  ['VATICAN (HOLY SEE)', 'VA'], ['SEYCHELES', 'SC'],
  ['HONG KONG (CERTIFICATES OF IDENTITY AND PASSPORTS)', 'HK'],
  ['NICARAGUA (FOR ALL PASSPORTS)', 'NI'],
]);
const codeFor = value => aliases.get(String(value || '').trim().replace(/\s+/gu, ' ').toUpperCase()) || countryCode(value);
const exemptLabels = new Set(ceacCountryLabels.filter(label => exemptCodes.has(codeFor(label))));

export function passportStayExempt(nationality) {
  // Antilles is a historical label without a current ISO country code.
  if (/^(?:ANTILLES|NETHERLANDS ANTILLES)$/i.test(String(nationality || '').trim())) return true;
  return exemptCodes.has(codeFor(nationality)) || exemptLabels.has(String(nationality || '').trim().toUpperCase());
}

export function addCalendarMonths(date, count) {
  const first = new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth() + count, 1));
  const last = new Date(Date.UTC(first.getUTCFullYear(), first.getUTCMonth() + 1, 0)).getUTCDate();
  return new Date(Date.UTC(first.getUTCFullYear(), first.getUTCMonth(), Math.min(date.getUTCDate(), last)));
}

export function passportValidityWarnings(expiry, arrival, departure, nationality) {
  if (!expiry) return [];
  const warnings = [];
  if (arrival && expiry < addCalendarMonths(arrival, 6)) warnings.push('arrival');
  if (departure && expiry < (passportStayExempt(nationality) ? departure : addCalendarMonths(departure, 6)))
    warnings.push('departure');
  return warnings;
}
