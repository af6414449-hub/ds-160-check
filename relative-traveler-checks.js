import { addLinkedComment } from './linked-comments.js';
import { recordCheck } from './check-record.js';

const absent = /^(?:|—|–|-|DO NOT KNOW|DOES NOT APPLY|N\/A)$/i;
const clean = value => String(value || '').trim();
const tokens = value => clean(value).normalize('NFKC').toUpperCase().match(/[\p{L}\p{N}]+/gu) || [];

// Displayed family names may include a date or a second surname.
function person(value) {
  const text = clean(value).split(';')[0].replace(/\b\d{1,2}\s+[A-Z]+\s+\d{4}\s*$/iu, '').replace(/,\s*$/u, '');
  if (absent.test(text)) return null;
  const parts = text.split(',').map(part => part.trim());
  if (parts.length < 2) return null;
  const surname = tokens(parts[0]), given = tokens(parts[1]);
  return surname.length && given.length && !absent.test(parts[1]) ? { surname, given } : null;
}

function samePerson(a, b) {
  return a.given[0] === b.given[0] && a.surname.some(part => b.surname.includes(part));
}

export function addRelativeTravelerChecks(entries, source = []) {
  const family = ['Spouse', 'Father', 'Mother'].map(label => {
    const entry = entries.find(e => clean(e.question).toUpperCase() === label.toUpperCase());
    return { label, entry, name: person(entry?.answer) };
  });
  const target = row => row && (entries.find(e => e.order === row.order)
    || entries.filter(e => e.order <= row.order).sort((a, b) => a.order - b.order).at(-1));
  const check = (entry, name, relation, isUsRelative = false) => {
    if (!entry || !name) return;
    if (isUsRelative && relation === 'PARENT') {
      const match = family.slice(1).find(item => item.name && samePerson(name, item.name));
      recordCheck(entry, 'Родство по данным анкеты');
      addLinkedComment(entry, match?.entry, 'Родители указываются отдельно от ближайших родственников в США. Сверьте сведения.');
      return;
    }
    const candidates = relation === 'SPOUSE' ? family.slice(0, 1)
      : relation === 'PARENT' ? family.slice(1) : [];
    if (!candidates.length) return;
    const known = candidates.filter(item => item.name);
    if (!known.length) return;
    recordCheck(entry, 'Родство по данным анкеты');
    const match = known.find(item => samePerson(name, item.name));
    if (!match && known.length === candidates.length) {
      const label = relation === 'SPOUSE' ? 'супруга' : 'родителя';
      for (const candidate of known) addLinkedComment(entry, candidate.entry,
        `Имя не совпадает с указанным в анкете для ${label}. Сверьте данные.`,
        `Данные сопровождающего или родственника с отношением ${relation} отличаются. Сверьте имена.`);
    }
  };
  for (const entry of entries) {
    if (!/^Person Traveling with You(?:\s*\(\d+\))?$/i.test(clean(entry.question))) continue;
    const [name, relation] = clean(entry.answer).split(/\s*\/\s*/u);
    check(entry, person(name), clean(relation).toUpperCase());
  }
  const rows = [...source].sort((a, b) => a.order - b.order);
  for (let i = 0; i < rows.length; i++) {
    if (!/^Relative's (?:Surnames|Name)(?:\s*\(\d+\))?$/i.test(clean(rows[i].question))) continue;
    let name = clean(rows[i].answer);
    let j = i + 1;
    if (/^Relative's Given Names(?:\s*\(\d+\))?$/i.test(clean(rows[j]?.question))) {
      name += ', ' + clean(rows[j].answer);
      j++;
    }
    if (/^Relationship to You(?:\s*\(\d+\))?$/i.test(clean(rows[j]?.question)))
      check(target(rows[i]), person(name), clean(rows[j].answer).toUpperCase(), true);
  }
}
