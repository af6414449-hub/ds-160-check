function pageText(items) {
  const lines = [];
  let line = '';
  let previous;
  for (const item of items) {
    if (typeof item.str !== 'string') continue;
    const [, , , scale, x, y] = item.transform;
    const movedLine = previous && Math.abs(y - previous.y) > Math.max(2, Math.abs(scale) * 0.4);
    if (movedLine && line.trim()) {
      lines.push(line.trimEnd());
      line = '';
    }
    if (line && item.str && !/\s$/.test(line) && !/^\s/.test(item.str)) {
      const gap = previous ? x - previous.end : 0;
      if (gap > Math.max(0.8, Math.abs(scale) * 0.12)) line += gap > 20 ? '  ' : ' ';
    }
    line += item.str;
    if (item.hasEOL && line.trim()) {
      lines.push(line.trimEnd());
      line = '';
    }
    previous = { y, end: x + item.width };
  }
  if (line.trim()) lines.push(line.trimEnd());
  return lines.join('\n');
}

// Some I-20 PDFs place the date in a separate text object after a format
// hint. Recover it from the area directly below the Date of Birth label.
function birthDateNearLabel(items) {
  const label = items.find(item => /\bdate\s+of\s+birth\b/i.test(item.str || ''));
  if (!label?.transform) return '';
  const [, , , , lx, ly] = label.transform;
  const date = /\b(?:\d{1,2}\/\d{1,2}\/\d{4}|\d{4}-\d{1,2}-\d{1,2}|\d{1,2}\s+[a-z]{3,9}\s+\d{4}|[a-z]{3,9}\s+\d{1,2},?\s+\d{4})\b/i;
  // PDF.js may return the day, month and year as separate text items.
  // Restrict extraction to the birth-date column and the line below its label.
  const rightLabel = items.filter(item => item.transform && Math.abs(item.transform[5] - ly) <= 2
    && item.transform[4] > lx + 5 && /[A-Z]{3}/i.test(item.str || ''))
    .map(item => item.transform[4]).sort((a, b) => a - b)[0];
  const right = Math.min(lx + 170, rightLabel ?? Infinity);
  const lines = [];
  for (const item of items) {
    if (!item.transform || !String(item.str || '').trim()) continue;
    const [, , , , x, y] = item.transform;
    const below = ly - y;
    if (below < 3 || below > 22 || x < lx - 3 || x >= right) continue;
    let line = lines.find(row => Math.abs(row.y - y) <= 2);
    if (!line) { line = { y, items: [] }; lines.push(line); }
    line.items.push({ x, str: item.str });
  }
  for (const line of lines.sort((a, b) => b.y - a.y)) {
    const text = line.items.sort((a, b) => a.x - b.x).map(item => item.str.trim()).join(' ');
    const match = text.match(date);
    if (match) return match[0];
  }
  return '';
}

export async function extractI20Text(bytes, { pdfjsLib, signal, onProgress } = {}) {
  signal?.throwIfAborted();
  const task = pdfjsLib.getDocument({ data: bytes, isEvalSupported: false });
  let closing;
  const close = () => (closing ??= task.destroy().catch(() => {}));
  signal?.addEventListener('abort', close, { once: true });
  try {
    const document = await task.promise;
    if (document.numPages > 30) throw new RangeError('pages');
    const pages = [];
    for (let number = 1; number <= document.numPages; number++) {
      signal?.throwIfAborted();
      const page = await document.getPage(number);
      const { items } = await page.getTextContent();
      pages.push({ number, text: pageText(items), birthDate: birthDateNearLabel(items) });
      page.cleanup();
      onProgress?.(number / document.numPages);
    }
    signal?.throwIfAborted();
    return pages;
  } finally {
    signal?.removeEventListener('abort', close);
    await close();
  }
}
