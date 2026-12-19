import test from 'node:test';
import assert from 'node:assert/strict';

test('viewer receives the file only from the matching window and origin', async () => {
  let listener, openedUrl, sent;
  const view = { postMessage: (...args) => { sent = args; } };
  globalThis.location = { href: 'https://example.test/app/index.html', origin: 'https://example.test' };
  globalThis.window = {
    addEventListener: (_, fn) => { listener = fn; },
    open: url => { openedUrl = url; return view; },
  };
  try {
    const { openPdfViewer } = await import('./pdf-viewer-open.js');
    const file = { name: 'form.pdf' };
    assert.equal(openPdfViewer(file), true);
    const url = new URL(openedUrl);
    assert.equal(url.pathname, '/app/pdf-viewer.html');
    const data = { type: 'pdf-viewer-ready', id: url.hash.slice(1) };
    listener({ origin: 'https://other.test', source: view, data });
    listener({ origin: location.origin, source: {}, data });
    assert.equal(sent, undefined);
    listener({ origin: location.origin, source: view, data });
    assert.equal(sent[0].file, file);
    assert.equal(sent[1], location.origin);
    assert.equal(openPdfViewer(null), false);
  } finally {
    delete globalThis.window;
    delete globalThis.location;
  }
});
