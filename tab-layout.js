export function balancedTabRows(count, width, minimum = 100, gap = 6) {
  if (!count) return [];
  const capacity = Math.max(1, Math.floor((width + gap) / (minimum + gap)));
  const rows = Math.ceil(count / capacity);
  const base = Math.floor(count / rows);
  const extra = count % rows;
  return Array.from({ length: rows }, (_, index) => base + (index < extra ? 1 : 0));
}

export function nextTabIndex(index, count, direction) {
  if (count < 1 || index < 0 || index >= count) return -1;
  return (index + direction + count) % count;
}
