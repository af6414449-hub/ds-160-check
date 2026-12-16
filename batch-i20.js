const key = value => String(value || '').normalize('NFKC').toUpperCase().replace(/[^\p{L}\p{N}]+/gu, '');
const idKey = value => String(value || '').toUpperCase().replace(/\s/g, '');

export function matchBatchI20(tables, items) {
  const ids = new Set(), names = new Set();
  for (const table of tables || []) {
    const values = new Map(table.rows.map(({ field, value }) => [field, value]));
    const id = idKey(values.get('SEVIS ID'));
    const surname = key(values.get('SURNAME/PRIMARY NAME')), given = key(values.get('GIVEN NAME'));
    items.forEach((item, index) => {
      if (item.error) return;
      const fields = new Map(item.parsed?.svsEntries || []);
      if (id && id === idKey(fields.get('SEVIS ID'))) ids.add(index);
      if (surname && given && surname === key(fields.get('Last Name')) && given === key(fields.get('Given Name'))) names.add(index);
    });
  }
  const both = [...ids].filter(index => names.has(index));
  if (both.length === 1) return both[0];
  if (both.length > 1) return null;
  if (ids.size === 1 && (!names.size || names.has([...ids][0]))) return [...ids][0];
  if (!ids.size && names.size === 1) return [...names][0];
  return null;
}
