import './pdf.min.js';

pdfjsLib.GlobalWorkerOptions.workerSrc = './pdf.worker.min.js';
const id = location.hash.slice(1);
const status = document.querySelector('#status');
const pages = document.querySelector('#pages');
const openerWindow = window.opener;
let received = false;

document.querySelector('#return-to-form').addEventListener('click', () => {
  try {
    if (openerWindow && !openerWindow.closed && openerWindow.location.origin === location.origin) {
      openerWindow.focus();
      window.close();
      return;
    }
  } catch { /* The original tab may have navigated away. */ }
  location.replace(new URL('./index.html', location.href).href);
});

async function showFile(file) {
  status.textContent = file.name;
  document.title = file.name;
  const pdf = await pdfjsLib.getDocument({ data: await file.arrayBuffer() }).promise;
  const states = [];
  const observer = new IntersectionObserver(entries => {
    for (const entry of entries) {
      const state = states[Number(entry.target.dataset.index)];
      state.visible = entry.isIntersecting;
      if (state.visible) render(state);
      else if (state.task) state.task.cancel();
      else state.element.replaceChildren();
    }
  }, { rootMargin: '700px 0px' });
  async function render(state) {
    if (state.task || state.element.firstChild || !state.visible) return;
    try {
      const width = state.element.clientWidth;
      const base = state.page.getViewport({ scale: 1 });
      const scale = width / base.width * Math.min(window.devicePixelRatio || 1, 2);
      const viewport = state.page.getViewport({ scale });
      const canvas = document.createElement('canvas');
      canvas.width = Math.ceil(viewport.width);
      canvas.height = Math.ceil(viewport.height);
      state.element.append(canvas);
      state.task = state.page.render({ canvasContext: canvas.getContext('2d'), viewport });
      await state.task.promise;
    } catch (error) {
      state.element.replaceChildren();
      if (error?.name !== 'RenderingCancelledException') status.textContent = 'Не удалось отобразить страницу PDF.';
    } finally {
      state.task = null;
      if (!state.visible) state.element.replaceChildren();
      else if (!state.element.firstChild && !state.retry) {
        state.retry = true;
        render(state);
      }
    }
  }
  for (let number = 1; number <= pdf.numPages; number++) {
    const page = await pdf.getPage(number);
    const viewport = page.getViewport({ scale: 1 });
    const element = document.createElement('div');
    element.className = 'page';
    element.dataset.index = String(number - 1);
    element.style.aspectRatio = viewport.width + ' / ' + viewport.height;
    pages.append(element);
    states.push({ page, element, visible: false, task: null });
    observer.observe(element);
  }
}

window.addEventListener('message', event => {
  if (received || event.origin !== location.origin || event.source !== openerWindow
      || event.data?.type !== 'pdf-viewer-file' || event.data.id !== id || !event.data.file) return;
  received = true;
  showFile(event.data.file).catch(() => { status.textContent = 'Не удалось открыть PDF.'; });
});
if (openerWindow && id) {
  openerWindow.postMessage({ type: 'pdf-viewer-ready', id }, location.origin);
  setTimeout(() => { if (!received) status.textContent = 'Файл не получен. Откройте его снова из анкеты.'; }, 60000);
} else status.textContent = 'Откройте PDF из анкеты.';
