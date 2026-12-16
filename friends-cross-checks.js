import { recordCheck } from './check-record.js';

const clean = value => String(value || '').trim();
const absent = /^(?:|—|–|-|DOES NOT APPLY|DO NOT KNOW|N\/A)$/i;
const key = value => clean(value).normalize('NFKC').toUpperCase().replace(/\s+/gu, ' ');
const surname = value => key(clean(value).split(',')[0].split(';')[0]).replace(/[’'`]/gu, '');
const add = (entry, message) => {
  if (entry && !String(entry.comment || '').includes(message))
    entry.comment = [entry.comment, message].filter(Boolean).join('\n');
};

function contacts(value) {
  const text = clean(value);
  const emails = text.match(/[^\s,;|/]+@[^\s,;|/]+/gu) || [];
  const rest = emails.reduce((s, email) => s.replace(email, ' '), text);
  const phones = (rest.match(/\+?\d[\d\s().-]*\d/gu) || [])
    .map(phone => phone.replace(/\D/gu, '')).filter(phone => phone.length >= 7);
  return { emails: emails.map(email => email.toLowerCase()), phones };
}

export function addFriendsChecks(entries, source = []) {
  const relatives = entries.filter(entry => /^(?:Name Provided|Father|Mother|Spouse)$/i.test(entry.question))
    .map(entry => surname(entry.answer)).filter(value => value && !absent.test(value));
  const relativeParts = relatives.flatMap(value => [value, ...value.split(/\s+/u)]);
  const phones = new Set(), emails = new Set();
  // Generic Email Address labels also occur for sponsors and US contacts.
  const start = source.findIndex(row => /^Home Address(?: \(Line 1\))?$/i.test(clean(row.question)));
  const end = source.findIndex((row, index) => index > start && /^Passport\/Travel Document Type$/i.test(clean(row.question)));
  const applicantContacts = start < 0 ? [] : source.slice(start, end < 0 ? undefined : end);
  for (const row of applicantContacts) {
    if (!/^(?:(?:Primary|Secondary|Work|Additional|Other) )?(?:(?:Phone|Telephone) Number|Email Address)(?:\s*\(\d+\))?$/i.test(clean(row.question))) continue;
    const parsed = contacts(row.answer);
    parsed.phones.forEach(phone => phones.add(phone));
    parsed.emails.forEach(email => emails.add(email));
  }
  for (const entry of entries) {
    if (/^Friend's Name\s*\(\d+\)$/i.test(entry.question) && !absent.test(clean(entry.answer))) {
      const last = surname(entry.answer);
      if (!last) continue;
      recordCheck(entry, 'Фамилия знакомого и родственников');
      if (relativeParts.includes(last) || last.split(/\s+/u).some(part => relatives.includes(part)))
        add(entry, 'Фамилия совпадает с фамилией заявителя, супруга или родителя. Проверьте данные знакомого.');
    }
    if (!/^Friend's Contacts\s*\(\d+\)$/i.test(entry.question) || absent.test(clean(entry.answer))) continue;
    const parsed = contacts(entry.answer);
    if (parsed.phones.length && phones.size) {
      recordCheck(entry, 'Телефон знакомого и заявителя');
      if (parsed.phones.some(phone => phones.has(phone))) add(entry, 'Телефон совпадает с телефоном заявителя. Проверьте контакт знакомого.');
    }
    if (parsed.emails.length && emails.size) {
      recordCheck(entry, 'Email знакомого и заявителя');
      if (parsed.emails.some(email => emails.has(email))) add(entry, 'Email совпадает с email заявителя. Проверьте контакт знакомого.');
    }
  }
}

function formKey(source, kind) {
  const label = kind === 'sevis' ? /^SEVIS ID$/i : /^Passport\/Travel Document Number$/i;
  const value = clean(source.find(row => label.test(clean(row.question)))?.answer);
  if (absent.test(value)) return '';
  const normalized = key(value).replace(/\s/gu, '');
  if (kind === 'sevis') return /^N\d{10}$/u.test(normalized) ? normalized : '';
  return /^[A-Z0-9]{5,}$/u.test(normalized) ? normalized : '';
}

// Compute against all loaded DS forms, including forms loaded after this one.
export function crossFormComments(entries, source, otherSources = []) {
  const messages = new Map();
  const name = key(source.find(row => /^Name Provided$/i.test(clean(row.question)))?.answer);
  if (absent.test(name)) return messages;
  for (const [kind, label, targetPattern, message] of [
    ['sevis', 'SEVIS ID', /^SEVIS ID$/i, 'SEVIS ID совпадает с другой загруженной DS-160 на другое имя. Проверьте SEVIS ID.'],
    ['passport', 'Номер паспорта', /^Passport\/Travel Document (?:Type \/ Passport\/Travel Document Number|Number)$/i, 'Номер паспорта совпадает с другой загруженной DS-160 на другое имя. Проверьте номер паспорта.'],
  ]) {
    const value = formKey(source, kind);
    if (!value) continue;
    const others = otherSources.filter(other => other !== source && formKey(other, kind));
    const target = entries.find(entry => targetPattern.test(clean(entry.question)));
    if (!target || !others.length) continue;
    recordCheck(target, label + ' в загруженных DS-160');
    if (others.some(other => {
      const otherName = key(other.find(row => /^Name Provided$/i.test(clean(row.question)))?.answer);
      return !absent.test(otherName) && otherName !== name && formKey(other, kind) === value;
    })) messages.set(target, [...(messages.get(target) || []), message]);
  }
  return messages;
}
