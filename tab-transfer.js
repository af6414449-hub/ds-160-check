// Transfer local PDFs to a new same-origin tab without uploading or persisting them.
const prefix = '#transfer=';
const channelName = token => 'ds160-transfer-' + token;

export function openFormInNewTab(files, selectedIndex = 0) {
  if (!files.length) return false;
  const token = crypto.randomUUID();
  const channel = new BroadcastChannel(channelName(token));
  const url = new URL(location.href);
  url.hash = prefix.slice(1) + token;
  const close = () => { clearTimeout(timer); channel.close(); };
  const timer = setTimeout(close, 30000);
  channel.onmessage = event => {
    if (event.data?.type === 'ready') channel.postMessage({ type: 'files', files, selectedIndex });
    if (event.data?.type === 'received') close();
  };
  const tab = window.open(url.href, '_blank');
  if (!tab) { close(); return false; }
  try { tab.opener = null; } catch { /* The tab may already have navigated. */ }
  return true;
}

export function receiveFormFromTab(onFiles, onError) {
  if (!location.hash.startsWith(prefix)) return;
  const token = location.hash.slice(prefix.length);
  if (!/^[0-9a-f-]{36}$/i.test(token)) return;
  const channel = new BroadcastChannel(channelName(token));
  const close = () => { clearTimeout(timer); channel.close(); };
  const timer = setTimeout(() => {
    close();
    history.replaceState(null, '', location.pathname + location.search);
    onError('Не удалось получить анкету из исходной вкладки.');
  }, 30000);
  channel.onmessage = event => {
    if (event.data?.type !== 'files' || !Array.isArray(event.data.files)
        || !event.data.files.every(file => file instanceof File)) return;
    channel.postMessage({ type: 'received' });
    close();
    history.replaceState(null, '', location.pathname + location.search);
    const selectedIndex = Number.isInteger(event.data.selectedIndex) && event.data.selectedIndex >= 0
      && event.data.selectedIndex < event.data.files.length ? event.data.selectedIndex : 0;
    onFiles(event.data.files, selectedIndex);
  };
  channel.postMessage({ type: 'ready' });
}
