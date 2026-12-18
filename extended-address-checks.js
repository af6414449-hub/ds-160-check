import { addressWords } from './address-comments.js';
import { countryCode } from './personal-comments.js';
import { postalPatterns } from './postal-patterns.js';
import { recordCheck } from './check-record.js';
import { isAddressReference } from './address-reference.js';

const clean = value => String(value || '').trim();
const absent = /^(?:|—|–|-|DOES NOT APPLY|DO NOT KNOW|N\/A)$/i;
const addressChoice = /^(?:OTHER\s*\(\s*SPECIFY\s+ADDRESS\s*\)|(?:HOME|MAILING|SAME AS HOME)(?:\s+ADDRESS)?)$/i;
const addressField = /^(?:Home Address|Mailing Address|Street Address|Employer Address|Address of Institution|Present Employer or School Address|School Address|U\.S\. Contact Address|Address where you will stay in the U\.S\.|Friend's Address|Address)(?:\s*\(\d+\))?$/i;
const postalField = /^(?:Postal Zone\/(?:ZIP|Zip) Code|Postal Code|ZIP Code)(?:\s*\(\d+\))?$/i;
const fixedUS = /^(?:U\.S\. Contact Address|Address where you will stay in the U\.S\.)$/i;
const addressSourceField = /^(?:Street Address|Address|Home Address|Mailing Address|Employer Address|Address of Institution|Present Employer or School Address|School Address|U\.S\. Contact Address|Address where you will stay in the U\.S\.)(?:\s*\((?:Line 1|\d+)\))?$/i;
export const isAddressQuestion = question => addressField.test(question)
  || /(?:^| \/ )(?:Street Address|Address)(?: \/ |$)/i.test(question)
  || (/\bAddress\b/i.test(question) && !/\b(?:Email|E-mail|Web|URL|Phone|Telephone)\b/i.test(question)
    && !/[?]/u.test(question) && /\bAddress(?:\s*\(\d+\))?$/i.test(question));
const patterns = new Map(Object.entries(postalPatterns).map(([code, values]) => [code, values.map(value => new RegExp(value, 'iu'))]));

export function postalComment(postal, country) {
  const code = countryCode(country), value = clean(postal).toUpperCase();
  if (!code || absent.test(value) || !patterns.has(code)) return '';
  if (code === 'AZ' && /^(?:AZ[\s-]*)?\d{4}$/u.test(value)) return '';
  return patterns.get(code).some(pattern => pattern.test(value)) ? ''
    : 'Почтовый индекс не соответствует формату для указанной страны. Проверьте индекс и страну.';
}

// A street can contain a district followed by a comma and the street name.
export function streetForHouseCheck(value) {
  const parts = clean(value).split(',').map(clean).filter(Boolean);
  // A building name may follow a complex name before the city.
  if (parts.length >= 3 && !/\d/u.test(parts[0]) && /\p{L}/u.test(parts[1])
      && /\b\d{1,4}[A-Z]?\b/iu.test(parts[1]) && !/\b\d{5,}\b/u.test(parts[1]))
    return parts.slice(0, 2).join(', ');
  if (parts.length > 1 && /\b(?:ST|STREET|RD|ROAD|AVE|AVENUE|CAD|CADDE|CADDESI|SOK|SOKAK|BLVD|BOULEVARD|LANE|UL|ULITSA|STR|STRASSE|VIA)\.?\b/iu.test(parts[1]))
    return parts.slice(0, 2).join(', ');
  return parts[0] || '';
}

function fromDisplayedAddress(entry) {
  const parts = clean(entry.answer).split(',').map(clean).filter(Boolean);
  let country = parts.length > 1 && countryCode(parts.at(-1)) ? parts.pop() : '';
  if (!country && (fixedUS.test(entry.question) || entry.section === 'U.S. Contact' || entry.section === 'SEVIS')) country = 'US';
  if (!country || !parts.length) return { country, postal: '' };
  const tail = parts.at(-1);
  if (absent.test(tail)) return { country, postal: '' };
  const match = tail.match(/(?:^|\s)([A-Z]{1,2}\d[A-Z\d]?\s*\d[A-Z]{2}|[A-Z]\d[A-Z]\s?\d[A-Z]\d|\d{3}-\d{4}|\d{3}\s\d{3}|\d{3,10}(?:-\d{3,4})?)$/iu);
  if (match && /\b(?:APT|APARTMENT|STE|SUITE|UNIT|FLOOR|FL)\.?\s*$/iu.test(tail.slice(0, match.index))) return { country, postal: '' };
  return { country, postal: match?.[1] || '' };
}

export function addExtendedAddressChecks(entries, source = []) {
  for (const entry of entries) {
    if (!isAddressQuestion(clean(entry.question)) || absent.test(clean(entry.answer)) || addressChoice.test(clean(entry.answer)) || isAddressReference(entry.answer)) continue;
    let start = source.findIndex(row => row.order === entry.order);
    // A combined row can start with a radio answer or a person's name.
    if (start >= 0 && !addressSourceField.test(clean(source[start].question))
      && !isAddressQuestion(clean(source[start].question))) {
      const offset = source.slice(start + 1, start + 10).findIndex(row => addressSourceField.test(clean(row.question)));
      start = offset < 0 ? -1 : start + 1 + offset;
    }
    let street = streetForHouseCheck(entry.answer), line2 = '', country = '', postal = '';
    let addressText = entry.answer;
    if (start >= 0) {
      addressText = clean(source[start].answer) || addressText;
      if (addressChoice.test(addressText) || isAddressReference(addressText)) continue;
      street = streetForHouseCheck(addressText) || street;
      for (const row of source.slice(start + 1, start + 7)) {
        const label = clean(row.question);
        if (/^(?:(?:Home |Mailing |Street |Employer )?Address\s*\(?Line\s*2\)?|Street\s+Line\s*2|Line\s*2)$/i.test(label)) line2 = clean(row.answer);
        else if (postalField.test(label)) postal = clean(row.answer);
        else if (/^Country\/Region$/i.test(label)) { country = clean(row.answer); break; }
        else if (!/^(?:City|State\/Province|(?:Home |Mailing |Street )?Address \(Line 2\))$/i.test(label)) break;
      }
    }
    if (!country || !postal) {
      const fallback = fromDisplayedAddress({ ...entry, answer: addressText });
      country ||= fallback.country;
      postal ||= fallback.postal;
    }
    const append = message => {
      if (message && !String(entry.comment || '').includes(message)) entry.comment = [entry.comment, message].filter(Boolean).join('\n');
    };
    if (street && !/^(?:Home|Mailing) Address$/i.test(entry.question)) {
      const student = entries.some(row => /^Primary Occupation$/i.test(row.question) && /^STUDENT$/i.test(clean(row.answer)));
      const school = entry.section === 'Education' || /^(?:Address of Institution|School Address)$/i.test(entry.question)
        || student && /^Present Employer or School Address$/i.test(entry.question);
      const checkHouse = !school || countryCode(country) === 'RU';
      if (checkHouse) recordCheck(entry, 'Номер дома в адресе');
      recordCheck(entry, 'Повторяющиеся слова в адресе');
      const displayedStreet = streetForHouseCheck(entry.answer);
      const hasNumber = /\d/u.test(street) || /\d/u.test(line2) || /\d/u.test(displayedStreet);
      if (checkHouse && !hasNumber) append('В адресе нет номера дома. Проверьте адрес.');
      const words = addressWords(street);
      const repeats = [...new Set(words.filter((word, i) => words.indexOf(word) !== i))];
      if (repeats.length) append('В адресе повторяются слова: ' + repeats.join(', ') + '. Проверьте адрес.');
    }
    if (countryCode(country) && patterns.has(countryCode(country)) && !absent.test(postal)) {
      recordCheck(entry, 'Формат почтового индекса по стране');
      append(postalComment(postal, country));
    }
  }
}
