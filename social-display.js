import { recordCheck } from './check-record.js';

export function socialDisplay(platform, identifier, { additional = false, index = '', noMainNetworks = false } = {}) {
  const name = String(platform || '').trim();
  const handle = String(identifier || '').trim();
  const suffix = index ? ` (${index})` : '';
  if (!additional && noMainNetworks && /^(?:NO|NONE|—|-)$/i.test(name) && /^(?:|NO|NONE|—|-)$/i.test(handle))
    return { question: 'Social Media', answer: 'NONE' };
  if (name && !/^(?:NO|NONE|—|-)$/i.test(name))
    return { question: name + suffix, answer: handle };
  return {
    question: (additional ? 'Additional Social Media' : 'Social Media') + suffix,
    answer: [name, handle].filter(Boolean).join('; '),
  };
}

export function socialIdentifierLimit(additional = false) {
  // CEAC complete_contact.aspx: Social Media Identifier / Additional Social Media Handle.
  return additional ? 40 : 50;
}


export function addSocialLengthChecks(entries) {
  for (const entry of entries) {
    if (!entry.socialMedia || !String(entry.socialIdentifier || '').trim()) continue;
    const limit = socialIdentifierLimit(entry.socialAdditional);
    const length = [...entry.socialIdentifier.trim()].length;
    recordCheck(entry, `Длина идентификатора соцсети (лимит ${limit})`);
    if (length < limit) continue;
    const message = `Достигнут лимит ${limit} символов. Возможно, ссылка указана не полностью.`;
    if (!String(entry.comment || '').includes(message)) entry.comment = [entry.comment, message].filter(Boolean).join('\n');
  }
}
