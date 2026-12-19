import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';

test('early drops are prevented and delivered once the app connects', () => {
  const handlers = {}, notice = {}, zone = { classList: { toggle() {} } };
  const window = { addEventListener: (type, handler) => { handlers[type] = handler; } };
  const document = { querySelector: selector => selector === '#dropzone' ? zone : notice };
  runInNewContext(readFileSync(new URL('./drag-bootstrap.js', import.meta.url), 'utf8'), {
    window, document, setTimeout: () => 1, clearTimeout() {},
  });
  let prevented = false;
  const file = { name: 'form.pdf' };
  handlers.drop({ dataTransfer: { types: ['Files'], files: [file] }, preventDefault() { prevented = true; } });
  assert.equal(prevented, true);
  assert.equal(notice.hidden, false);
  const received = [];
  window.fileDropBootstrap.connect(files => received.push(...files));
  assert.deepEqual(received, [file]);
  assert.equal(notice.hidden, true);
  handlers.drop({ dataTransfer: { types: ['Files'], files: [file] }, preventDefault() {} });
  assert.deepEqual(received, [file, file]);
});
