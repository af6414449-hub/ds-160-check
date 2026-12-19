const key = value => String(value || '').normalize('NFKC').toUpperCase().replace(/[^\p{L}\p{N}]+/gu, '');
const idKey = value => String(value || '').toUpperCase().replace(/\s/g, '');

export function matchBatchI20Indices(tables, items) {
  const ids = new Set(), names = new Set(), exact = new Set();
  for (const table of tables || []) {
    const values = new Map(table.rows.map(({ field, value }) => [field, value]));
    const id = idKey(values.get('SEVIS ID'));
    const surname = key(values.get('SURNAME/PRIMARY NAME')), given = key(values.get('GIVEN NAME'));
    items.forEach((item, index) => {
      if (item.error) return;
      const fields = new Map(item.parsed?.svsEntries || []);
      const idMatches = Boolean(id && id === idKey(fields.get('SEVIS ID')));
      const nameMatches = Boolean(surname && given && surname === key(fields.get('Last Name')) && given === key(fields.get('Given Name')));
      if (idMatches) ids.add(index);
      if (nameMatches) names.add(index);
      if (idMatches && nameMatches) exact.add(index);
    });
  }
  if (exact.size) return [...exact];
  if (ids.size === 1 && !names.size) return [...ids];
  if (!ids.size && names.size === 1) return [...names];
  return [];
}

export function matchBatchI20(tables, items) {
  const matches = matchBatchI20Indices(tables, items);
  return matches.length === 1 ? matches[0] : null;
}
