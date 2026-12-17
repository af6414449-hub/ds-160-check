// Match repeated questions within their original section by occurrence.
export function alignComparisonEntries(left, right, sections) {
  const index = entries => {
    const counts = new Map(), result = new Map();
    for (const entry of entries) {
      const base = JSON.stringify([entry.section, String(entry.question).trim().toLowerCase()]);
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
    return { section: entry.section, question: entry.question, left: first, right: second,
      order: Math.min(first?.order ?? Infinity, second?.order ?? Infinity) };
  }).sort((x, y) => rank(x.section) - rank(y.section) || x.order - y.order);
}
