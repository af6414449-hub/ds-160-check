import { phoneAddressCountry } from './phone-context.js';
import { addLinkedComment } from './linked-comments.js';
import { phoneComment, emailComment } from './address-comments.js';
import { recordCheck } from './check-record.js';

const absent = /^(?:|—|-|–|DOES NOT APPLY|DO NOT KNOW|N\/A)$/i;
const clean = value => String(value || '').trim();
const add = (entry, message) => {
  if (entry && message && !String(entry.comment || '').includes(message))
    entry.comment = [entry.comment, message].filter(Boolean).join('\n');
};

export function addContactChecks(entries, source = []) {
  const ordered = [...entries].sort((a, b) => a.order - b.order);
  const targetFor = row => ordered.find(entry => entry.order === row.order)
    || ordered.filter(entry => entry.order <= row.order).at(-1);
  for (const raw of source) {
    const label = clean(raw.question);
    if (/^(?:Have|Has|Do|Did|Does|Are|Is|Were)\b/i.test(label)) continue;
    const phone = /\b(?:Phone|Telephone) Number\b/i.test(label);
    const email = /\bEmail Address\b/i.test(label);
    if (!phone && !email) continue;
    const target = targetFor(raw);
    const value = clean(raw.answer);
    if (!target || absent.test(value)) continue;
    if (phone && email) {
      const parts = value.split(/\s*\/\s*|[;|]/u).map(clean).filter(Boolean);
      if (parts.length === 2) {
        const phoneFirst = label.search(/(?:Phone|Telephone) Number/i) < label.search(/Email Address/i);
        const [phoneValue, emailValue] = phoneFirst ? parts : [...parts].reverse();
        if (!absent.test(phoneValue)) { recordCheck(target, 'Формат телефона'); add(target, phoneComment(phoneValue, phoneAddressCountry(raw, source))); }
        if (!absent.test(emailValue)) { recordCheck(target, 'Формат email'); add(target, emailComment(emailValue)); }
        continue;
      }
      const emails = value.match(/[^\s,;|/]+@[^\s,;|/]+/gu) || [];
      const remainder = emails.reduce((text, item) => text.replace(item, ''), value).replace(/^[\s,;/|]+|[\s,;/|]+$/gu, '');
      for (const item of emails) { recordCheck(target, 'Формат email'); add(target, emailComment(item)); }
      if (remainder && !absent.test(remainder)) { recordCheck(target, 'Формат телефона'); add(target, phoneComment(remainder, phoneAddressCountry(raw, source))); }
      continue;
    }
    const tokens = value.split(email ? /[,;|\s]+/u : /[,;|\/\n]+|(?=\+)/u).map(clean).filter(Boolean);
    for (const token of tokens) {
      if (absent.test(token)) continue;
      recordCheck(target, email ? 'Формат email' : 'Формат телефона');
      add(target, email ? emailComment(token) : phoneComment(token, phoneAddressCountry(raw, source)));
    }
  }
}

export function addSchoolContactCheck(entries, source = []) {
  const purpose = source.findIndex(row => /^Purpose of Trip to the U\.S\. \(1\)$/i.test(row.question));
  const specify = purpose >= 0 && /^Specify$/i.test(source[purpose + 1]?.question || '') ? source[purpose + 1].answer : '';
  if (!/\bF\s*[-–—]?\s*[12]\b/i.test(clean(specify))) return;
  const contact = source.findIndex(row => /^Contact Person Name in the U\.S\.$|^Organization Name in the U\.S\.$/i.test(row.question));
  if (contact < 0) return;
  const relationship = source.slice(contact + 1, contact + 12).find(row => /^Relationship to You$/i.test(row.question));
  const row = relationship || source[contact];
  const target = entries.find(entry => entry.order === row.order)
    || [...entries].filter(entry => entry.order <= row.order).sort((a,b) => a.order - b.order).at(-1);
  if (!target) return;
  recordCheck(target, 'Отношение контакта к заявителю для F-1/F-2');
  if (!/^SCHOOL\s+OFFICIAL$/i.test(clean(relationship?.answer)))
    addLinkedComment(target, entries.find(entry => entry.order === source[purpose].order),
      'Для F-1/F-2 проверьте Relationship to You: ожидается School Official.',
      'Категория F-1/F-2 не согласуется с указанной связью контакта. Сверьте Relationship to You.');
}
