// The number in a grouped list is its length, not a field identifier.
export function comparisonListKind(entry) {
  const question = String(entry?.question || '').trim();
  if (entry?.section === 'Additional' && /^Country\/Region(?:\s*\(\d+\))?$/i.test(question)) return 'Countries';
  if (entry?.section === 'Additional' && /^Language Name(?:\s*\(\d+\))?$/i.test(question)) return 'Language Name';
  if (entry?.section === 'Travel' && /^Location(?:\s*\(\d+\))?$/i.test(question)) return 'Location';
  return '';
}

export function compareListValues(left, right) {
  const split = value => String(value || '').split(';').map(part => part.trim())
    .filter(part => part && !/^(?:—|–|-)$/.test(part));
  const a = split(left), b = split(right);
  const key = value => value.replace(/\s+/gu, ' ').toUpperCase();
  const mark = (values, other) => {
    const counts = new Map();
    for (const value of other) counts.set(key(value), (counts.get(key(value)) || 0) + 1);
    return values.map(text => {
      const count = counts.get(key(text)) || 0;
      if (count) counts.set(key(text), count - 1);
      return { text, different: !count };
    });
  };
  return [mark(a, b), mark(b, a)];
}

// A field present in only one form must remain visible even if normally hidden.
export function comparisonVisiblePair(left, right, showHidden = false) {
  const pair = [left, right];
  const hasValue = entry => Boolean(String(entry?.answer ?? '').trim().replace(/^(?:—|–|-)$/, ''));
  const oneSided = hasValue(left) !== hasValue(right);
  const hasVisibleField = pair.some(entry => entry && !entry.hiddenField);
  return pair.map(entry => entry && (!entry.hiddenField || showHidden || ((oneSided || hasVisibleField) && hasValue(entry))) ? entry : null);
}

// Match repeated questions within their original section by occurrence.
export function alignComparisonEntries(left, right, sections) {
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
  const a = index(left), b = index(right);
  const keys = new Set([...a.keys(), ...b.keys()]);
  const rank = section => {
    const n = sections.indexOf(section);
    return n < 0 ? sections.length : n;
  };
  return [...keys].map(key => {
    const first = a.get(key), second = b.get(key);
    const entry = first || second;
    return { section: entry.section, question: comparisonListKind(entry) || entry.question, left: first, right: second,
      order: Math.min(first?.order ?? Infinity, second?.order ?? Infinity) };
  }).sort((x, y) => rank(x.section) - rank(y.section) || x.order - y.order);
}
