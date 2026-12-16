// Compare PDF contents, regardless of filename or modification time.
export async function uniqueFiles(files, existing = [], onDuplicate = () => {}) {
  const bySize = new Map();
  const buffers = new WeakMap();
  const bytes = file => {
    if (!buffers.has(file)) buffers.set(file, file.arrayBuffer().then(buffer => new Uint8Array(buffer)));
    return buffers.get(file);
  };
  const remember = file => {
    if (!file) return;
    const group = bySize.get(file.size) || [];
    group.push(file);
    bySize.set(file.size, group);
  };
  for (const file of existing) remember(file);
  const result = [];
  for (const file of files) {
    let duplicate = false;
    for (const other of bySize.get(file.size) || []) {
      if (file === other) { duplicate = true; break; }
      const [a, b] = await Promise.all([bytes(file), bytes(other)]);
      if (a.every((value, index) => value === b[index])) { duplicate = true; break; }
    }
    if (!duplicate) { result.push(file); remember(file); }
    else onDuplicate(file);
  }
  return result;
}
