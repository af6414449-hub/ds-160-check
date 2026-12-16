// Record only checks that actually ran on a usable value.
export function recordCheck(entry, label, group = 'local') {
  if (!entry || !label) return;
  const property = group === 'i20' ? 'i20Checks' : 'checks';
  (entry[property] ||= new Set()).add(label);
}
