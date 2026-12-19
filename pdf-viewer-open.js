// Transfer the local file to the viewer so it survives changes in the questionnaire.
const pending = new Map();
let sequence = 0;

window.addEventListener('message', event => {
  if (event.origin !== location.origin || event.data?.type !== 'pdf-viewer-ready') return;
  const item = pending.get(event.data.id);
  if (!item || event.source !== item.view) return;
  clearTimeout(item.timer);
  pending.delete(event.data.id);
  item.view.postMessage({ type: 'pdf-viewer-file', id: event.data.id, file: item.file }, location.origin);
});

export function openPdfViewer(file) {
  if (!file) return false;
  const id = String(++sequence);
  const url = new URL('./pdf-viewer.html', location.href);
  url.hash = id;
  const view = window.open(url.href, '_blank');
  if (!view) return false;
  const timer = setTimeout(() => pending.delete(id), 60000);
  pending.set(id, { view, file, timer });
  return true;
}
