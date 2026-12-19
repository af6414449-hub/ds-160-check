// This script runs before the application modules finish loading.
(() => {
  let receive = null;
  const pending = [];
  let warningTimer;
  const loadWarning = 'Пожалуйста обновите страницу и подгрузите файлы повторно. Если ошибка сохранится, проверьте интернет-соединение.';
  const hasFiles = event => Array.from(event.dataTransfer?.types || []).includes('Files')
    || Array.from(event.dataTransfer?.items || []).some(item => item.kind === 'file');
  const highlight = active => document.querySelector('#dropzone')?.classList.toggle('is-over', active);
  const notice = message => {
    const element = document.querySelector('#upload-notice');
    if (!element) return;
    element.textContent = message;
    element.hidden = !message;
  };
  for (const type of ['dragenter', 'dragover']) {
    window.addEventListener(type, event => {
      if (!hasFiles(event)) return;
      event.preventDefault();
      event.dataTransfer.dropEffect = 'copy';
      highlight(true);
    });
  }
  window.addEventListener('dragleave', event => { if (!event.relatedTarget) highlight(false); });
  window.addEventListener('dragend', () => highlight(false));
  window.addEventListener('drop', event => {
    if (!hasFiles(event) && !event.dataTransfer?.files.length) return;
    event.preventDefault();
    highlight(false);
    const files = Array.from(event.dataTransfer.files || []);
    if (!files.length) return;
    if (receive) { receive(files); return; }
    pending.push(files);
    notice(loadWarning);
    clearTimeout(warningTimer);
    warningTimer = setTimeout(() => {
      pending.length = 0;
      notice(loadWarning);
    }, 30000);
  });
  window.fileDropBootstrap = {
    connect(handler) {
      if (receive) return;
      receive = handler;
      clearTimeout(warningTimer);
      if (pending.length) notice('');
      pending.splice(0).forEach(files => receive(files));
    },
  };
})();
