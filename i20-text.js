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

export async function extractI20Text(bytes, { pdfjsLib, signal } = {}) {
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
      pages.push({ number, text: pageText(items) });
      page.cleanup();
    }
    signal?.throwIfAborted();
    return pages;
  } finally {
    signal?.removeEventListener('abort', close);
    await close();
  }
}
