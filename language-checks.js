import { languageNames } from './language-names.js';
import { countryCode } from './personal-comments.js';
import { recordCheck } from './check-record.js';

const key = value => String(value || '').normalize('NFD').replace(/\p{M}/gu, '')
  .toLowerCase().replace(/[^\p{L}\p{N}]+/gu, ' ').trim().replace(/\s+/gu, ' ');
const aliases = {
  rus: ['Russian language', 'Russian (Russia)', 'Russian Federation', 'Русский', 'Русский язык'],
  eng: ['English language'], fra: ['French language'], deu: ['German language', 'Deutsch'],
  spa: ['Spanish language', 'Castilian'], fas: ['Farsi', 'Persian'], zho: ['Chinese'],
  cmn: ['Mandarin', 'Mandarin Chinese'], yue: ['Cantonese', 'Cantonese Chinese'],
  ell: ['Greek', 'Modern Greek'], ukr: ['Ukrainian language'], kaz: ['Kazakh language'],
  kir: ['Kirghiz'], tgk: ['Tajik language'], hye: ['Armenian'], kat: ['Georgian'],
  aze: ['Azerbaijani'], bel: ['Belarusian', 'Byelorussian'], uzb: ['Uzbek'],
};
let index;
function languageIndex() {
  if (index) return index;
  index = new Map();
  for (const [code, name, inverted] of languageNames) {
    for (const label of [name, inverted]) if (label) index.set(key(label), code);
  }
  for (const [code, labels] of Object.entries(aliases)) for (const label of labels) index.set(key(label), code);
  return index;
}

export function languageCode(value) {
  const names = languageIndex();
  const direct = names.get(key(value));
  if (direct) return direct;
  // Common qualifiers such as "Russian (Russia)" or "French language".
  const base = String(value || '').replace(/\s*\([^)]*\)\s*$/u, '').replace(/\s+language\s*$/iu, '');
  return names.get(key(base)) || '';
}

const addressField = /^(?:Home Address|Mailing Address|Present Employer or School Address|Employer Address|Address of Institution|School Address)(?: \(\d+\))?$/i;
const nationalityField = /^(?:Country\/Region of Origin \(Nationality\)|Other Country\/Region of Origin \(Nationality\)(?: \(\d+\))?|Other Permanent Resident Country\/Region)$/i;
const countryIsRussia = value => countryCode(String(value || '').trim()) === 'RU';
const hasRussia = value => String(value || '').split(/[,;|\n]+/u).some(countryIsRussia);

export function addRussianLanguageCheck(entries, source = []) {
  const trigger = entries.find(entry =>
    (nationalityField.test(entry.question) || addressField.test(entry.question)) && hasRussia(entry.answer));
  // Also support PDFs that keep the address components in separate rows.
  let sourceTrigger = null;
  if (!trigger) {
    for (let i = 0; i < source.length; i++) {
      if (nationalityField.test(source[i].question) && countryIsRussia(source[i].answer)) { sourceTrigger = source[i]; break; }
      if (!addressField.test(source[i].question) && !/^Home Address \(Line 1\)$|^Mailing Address \(Line 1\)$/i.test(source[i].question)) continue;
      const country = source.slice(i + 1, i + 6).find(row => /^Country\/Region$/i.test(row.question));
      if (country && countryIsRussia(country.answer)) { sourceTrigger = source[i]; break; }
    }
  }
  if (!trigger && !sourceTrigger) return;
  const languageRows = entries.filter(entry => /^Language Name(?: \(\d+\))?$/i.test(entry.question));
  const languages = languageRows.flatMap(entry => String(entry.answer || '').split(/[;|\n]+/u))
    .map(value => value.trim()).filter(Boolean);
  const hasRussian = languages.some(value => languageCode(value) === 'rus'
    || value.split(',').some(part => languageCode(part) === 'rus'));
  const target = languageRows[0] || entries.find(entry => /^Provide a List of Languages You Speak$/i.test(entry.question))
    || trigger || entries.find(entry => entry.order === sourceTrigger?.order);
  if (!target) return;
  recordCheck(target, 'Русский язык при связи с Россией');
  if (!hasRussian) {
    const message = 'В связи с указанными данными о России проверьте, следует ли указать Russian в списке языков.';
    target.comment = [target.comment, message].filter(Boolean).join(' ');
    if (target.hiddenField) target.hiddenField = false;
  }
}
