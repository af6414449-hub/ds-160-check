// The number in a grouped list is its length, not a field identifier.
export function comparisonListKind(entry) {
  const question = String(entry?.question || '').trim();
  if (entry?.section === 'Additional' && /^Country\/Region(?:\s*\(\d+\))?$/i.test(question)) return 'Countries';
  if (entry?.section === 'Additional' && /^Language Name(?:\s*\(\d+\))?$/i.test(question)) return 'Language Name';
  if (entry?.section === 'Travel' && /^Location(?:\s*\(\d+\))?$/i.test(question)) return 'Location';
  return '';
}

export function compareListValues(left, right) {
  return compareMultipleListValues([left, right]);
}

export function compareMultipleListValues(values) {
  const split = value => String(value || '').split(';').map(part => part.trim())
    .filter(part => part && !/^(?:—|–|-)$/.test(part));
  const lists = values.map(split);
  const key = value => value.replace(/\s+/gu, ' ').toUpperCase();
  const countsByList = lists.map(list => {
    const counts = new Map();
    for (const value of list) counts.set(key(value), (counts.get(key(value)) || 0) + 1);
    return counts;
  });
  return lists.map(list => {
    const used = new Map();
    return list.map(text => {
      const occurrence = (used.get(key(text)) || 0) + 1;
      used.set(key(text), occurrence);
      const common = Math.min(...countsByList.map(counts => counts.get(key(text)) || 0));
      return { text, different: occurrence > common };
    });
  });
}

// A field present in only one form must remain visible even if normally hidden.
export function comparisonVisiblePair(left, right, showHidden = false) {
  return comparisonVisibleEntries([left, right], showHidden);
}

export function comparisonVisibleEntries(pair, showHidden = false) {
  const hasValue = entry => Boolean(String(entry?.answer ?? '').trim().replace(/^(?:—|–|-)$/, ''));
  const oneSided = pair.some(hasValue) && !pair.every(hasValue);
  const hasVisibleField = pair.some(entry => entry && !entry.hiddenField);
  return pair.map(entry => entry && (!entry.hiddenField || showHidden || ((oneSided || hasVisibleField) && hasValue(entry))) ? entry : null);
}

// Match repeated questions within their original section by occurrence.
export function alignComparisonEntries(left, right, sections) {
  return alignMultipleComparisonEntries([left, right], sections).map(row => ({ ...row, left: row.entries[0], right: row.entries[1] }));
}

export function alignMultipleComparisonEntries(forms, sections) {
  const index = entries => {
    const counts = new Map(), result = new Map();
    for (const entry of entries) {
      const base = JSON.stringify([entry.section, comparisonListKind(entry) || String(entry.question).trim().toLowerCase()]);
      const count = counts.get(base) || 0;
      counts.set(base, count + 1);
      result.set(base + ':' + count, entry);
    }
    return result;
  };
  const indexes = forms.map(index);
  const keys = new Set(indexes.flatMap(item => [...item.keys()]));
  const rank = section => {
    const n = sections.indexOf(section);
    return n < 0 ? sections.length : n;
  };
  return [...keys].map(key => {
    const entries = indexes.map(item => item.get(key));
    const entry = entries.find(Boolean);
    return { section: entry.section, question: comparisonListKind(entry) || entry.question, entries,
      order: Math.min(...entries.map(item => item?.order ?? Infinity)) };
  }).sort((x, y) => rank(x.section) - rank(y.section) || x.order - y.order);
}
