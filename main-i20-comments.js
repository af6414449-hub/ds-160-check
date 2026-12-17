import { equivalent, selectI20 } from './svs-compare.js';
import { recordCheck } from './check-record.js';
import { isAddressReference } from './address-reference.js';
import { travelI20Checks } from './travel-i20-checks.js';

const clean = value => String(value || '').trim();
const present = value => Boolean(clean(value) && !/^(?:—|–|-|DOES NOT APPLY|DO NOT KNOW|N\/A)$/i.test(clean(value)));
const key = value => clean(value).normalize('NFKC').toUpperCase().replace(/[^\p{L}\p{N}]+/gu, ' ').trim();
const nameKey = value => key(value).split(/\s+/).sort().join(' ');
function organizationMatches(left, right) {
  const a = key(left), b = key(right);
  if (a === b) return true;
  const [shorter, longer] = a.length < b.length ? [a, b] : [b, a];
  // Accept a complete multiword name embedded in a legal or trading name.
  return shorter.split(' ').length >= 2 && (' ' + longer + ' ').includes(' ' + shorter + ' ');
}
const majorKey = value => key(clean(value).replace(/\s+\d{2}\.\d{4}\s*$/, ''));
const states = ['Alabama:AL','Alaska:AK','Arizona:AZ','Arkansas:AR','California:CA','Colorado:CO','Connecticut:CT',
  'Delaware:DE','District of Columbia:DC','Florida:FL','Georgia:GA','Hawaii:HI','Idaho:ID','Illinois:IL','Indiana:IN',
  'Iowa:IA','Kansas:KS','Kentucky:KY','Louisiana:LA','Maine:ME','Maryland:MD','Massachusetts:MA','Michigan:MI',
  'Minnesota:MN','Mississippi:MS','Missouri:MO','Montana:MT','Nebraska:NE','Nevada:NV','New Hampshire:NH',
  'New Jersey:NJ','New Mexico:NM','New York:NY','North Carolina:NC','North Dakota:ND','Ohio:OH','Oklahoma:OK',
  'Oregon:OR','Pennsylvania:PA','Rhode Island:RI','South Carolina:SC','South Dakota:SD','Tennessee:TN','Texas:TX',
  'Utah:UT','Vermont:VT','Virginia:VA','Washington:WA','West Virginia:WV','Wisconsin:WI','Wyoming:WY'];
const addressKey = value => key(value)
  .replace(/\b(?:UNITED STATES OF AMERICA|UNITED STATES|U S A|USA|US)\b/g, '')
  .replace(/\bSTREET\b/g, 'ST').replace(/\bAVENUE\b/g, 'AVE').replace(/\bBOULEVARD\b/g, 'BLVD')
  .replace(/\bROAD\b/g, 'RD').replace(/\bSUITE\b/g, 'STE')
  .replace(new RegExp('\\b(' + states.map(state => state.split(':')[0]).join('|') + ')\\b', 'gi'),
    state => states.find(item => item.split(':')[0].toUpperCase() === state.toUpperCase()).split(':')[1])
  .replace(/\s+/g, ' ').trim();

function addressParts(value) {
  let base = addressKey(value);
  const postal = base.match(/\b(\d{5})(?: \d{4})?$/);
  if (postal) base = base.slice(0, postal.index).trim();
  const unit = base.match(/\bSTE\s+([0-9][A-Z0-9]*)\b/);
  if (unit) base = base.replace(unit[0], '');
  // PDF extraction can leave the suite label immediately before the city.
  base = base.replace(/\bSTE\b/g, '').replace(/\s+/g, ' ').trim();
  const last = base.split(' ').at(-1);
  const state = states.some(item => item.split(':')[1] === last) ? last : '';
  return { base, postal: postal?.[1] || '', state };
}

export function compareSchoolAddress(actual, expected) {
  const a = addressParts(actual), b = addressParts(expected);
  if (a.postal && b.postal && a.postal !== b.postal) return 'different';
  if (a.base === b.base) return 'equal';
  // A state may be omitted in one PDF. Compare the remaining street and city.
  if (a.state && a.base.slice(0, -(a.state.length + 1)) === b.base) return 'equal';
  if (b.state && b.base.slice(0, -(b.state.length + 1)) === a.base) return 'equal';
  return 'different';
}

export function mainI20Comments(entries, source, tables) {
  const comments = new Map();
  if (!tables?.length) return comments;
  const find = pattern => source.find(entry => pattern.test(entry.question));
  const fullName = clean(find(/^Name Provided$/i)?.answer).split(',').map(clean);
  const selected = selectI20([
    ['SEVIS ID', find(/^SEVIS ID$/i)?.answer], ['Last Name', fullName[0]], ['Given Name', fullName.slice(1).join(' ')],
  ], tables);
  if (!selected) return comments;
  const read = field => clean(selected.get(field));
  const target = pattern => entries.find(entry => pattern.test(entry.question));
  const add = (entry, label, actual, expected, equal) => {
    if (!entry || !present(actual) || !present(expected)) return;
    recordCheck(entry, label + ' по I-20', 'i20');
    if (equal(actual, expected)) return;
    const message = `${label} отличается от I-20 (${expected.replace(/\s+/g, ' ')}). Сверьте данные.`;
    comments.set(entry, [...(comments.get(entry) || []), message]);
  };
  const same = (a, b) => key(a) === key(b);
  const nameEntry = target(/^Name Provided$/i);
  const iName = [read('SURNAME/PRIMARY NAME'), read('GIVEN NAME')].filter(Boolean).join(', ');
  add(nameEntry, 'Имя и фамилия', nameEntry?.answer, iName, (a, b) => nameKey(a) === nameKey(b));
  const dob = target(/^Date of Birth$/i);
  add(dob, 'Дата рождения', dob?.answer, read('DATE OF BIRTH'), (a, b) => equivalent('Date of Birth', a, b));
  const birth = target(/^Country\/Region of Birth$/i);
  add(birth, 'Страна рождения', clean(birth?.answer).split(',').at(-1)?.trim(), read('COUNTRY OF BIRTH'), (a, b) => equivalent('Country of Birth', a, b));
  const nationality = target(/^Country\/Region of Origin \(Nationality\)$/i);
  add(nationality, 'Гражданство', nationality?.answer, read('COUNTRY OF CITIZENSHIP'), (a, b) => equivalent('Country of Citizenship', a, b));
  const trip = target(/^Purpose of Trip to the U\.S\. \(1\) \/ Specify$/i);
  const specify = find(/^Specify$/i);
  add(trip, 'Specify', specify?.answer, read('CLASS OF ADMISSION'), (a, b) => equivalent('Specify', a, b));
  for (const [pattern, field, label, equal] of [
    [/^SEVIS ID$/i, 'SEVIS ID', 'SEVIS ID', same],
    [/^Course of Study$/i, 'MAJOR 1', 'Направление обучения', (a, b) => majorKey(a) === majorKey(b)],
  ]) {
    const start = source.findIndex(item => /^SEVIS ID$/i.test(item.question));
    const fieldEntry = start >= 0 ? source.slice(start, start + 4).find(item => pattern.test(item.question)) : null;
    const row = field === 'SEVIS ID' ? target(/^SEVIS ID$/i)
      : field === 'MAJOR 1' ? target(/^School Name and Major 1$/i) : target(/^School Address$/i);
    add(row, label, fieldEntry?.answer, read(field), equal);
  }
  const sevisStart = source.findIndex(item => /^SEVIS ID$/i.test(item.question));
  const schoolAddress = sevisStart >= 0 ? source.slice(sevisStart, sevisStart + 4).find(item => /^Street Address$/i.test(item.question)) : null;
  const schoolRow = target(/^School Address$/i);
  const schoolExpected = read('SCHOOL ADDRESS');
  if (schoolRow && present(schoolAddress?.answer) && present(schoolExpected)
      && !isAddressReference(schoolAddress.answer) && !isAddressReference(schoolExpected)) {
    recordCheck(schoolRow, 'Адрес школы по I-20', 'i20');
    const result = compareSchoolAddress(schoolAddress.answer, schoolExpected);
    if (result === 'different') {
      add(schoolRow, 'Адрес школы', schoolAddress.answer, schoolExpected, () => false);
    }
  }
  const contact = target(/^Contact Person Name in the U\.S\. \/ Organization Name in the U\.S\.$/i);
  const person = find(/^Contact Person Name in the U\.S\.$/i);
  const organization = find(/^Organization Name in the U\.S\.$/i);
  const official = read('SCHOOL OFFICIAL TO CONTACT UPON ARRIVAL').split('\n')[0];
  add(contact, 'Контактное лицо', person?.answer, official, (a, b) => nameKey(a) === nameKey(b));
  add(contact, 'Организация', organization?.answer, read('SCHOOL NAME').replace(/\s+/g, ' '), organizationMatches);
  const contactIndex = source.findIndex(item => item === person || item === organization);
  if (contactIndex >= 0) {
    const rest = source.slice(contactIndex + 1);
    const addressStart = rest.findIndex(item => /^(?:U\.S\. Contact Address|Address|Street Address)$/i.test(item.question));
    if (addressStart >= 0 && addressStart < 4) {
      const addressEntry = entries.find(entry => entry.order === rest[addressStart].order);
      const addressParts = rest.slice(addressStart, addressStart + 5).filter(item => /^(?:U\.S\. Contact Address|Address|Street Address|City|State\/Province|Postal Zone\/(?:ZIP|Zip) Code|Country\/Region)$/i.test(item.question)).map(item => item.answer).filter(present).join(', ');
      if (!isAddressReference(addressParts) && !isAddressReference(read('SCHOOL ADDRESS')))
        add(addressEntry, 'Адрес контакта в США', addressParts, read('SCHOOL ADDRESS'), (a, b) => compareSchoolAddress(a, b) === 'equal');
    }
  }
  for (const [entry, messages] of travelI20Checks(entries, source, selected))
    comments.set(entry, [...(comments.get(entry) || []), ...messages]);
  return comments;
}
