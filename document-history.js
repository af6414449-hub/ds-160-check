const DB_NAME = 'ds160-document-history';
const STORE = 'records';

export function openHistory() {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, 1);
    request.onupgradeneeded = () => request.result.createObjectStore(STORE, { keyPath: 'id' });
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
    request.onblocked = () => reject(Error('История занята другой вкладкой.'));
  });
}

export async function historyTransaction(operation) {
  const db = await openHistory();
  try {
    return await new Promise((resolve, reject) => {
      const tx = db.transaction(STORE, 'readwrite');
      const request = operation(tx.objectStore(STORE));
      tx.oncomplete = () => resolve(request?.result);
      tx.onerror = () => reject(tx.error);
      tx.onabort = () => reject(tx.error || Error('Запись истории прервана.'));
    });
  } finally { db.close(); }
}

export const readHistory = () => historyTransaction(store => store.getAll());
export const saveHistory = record => historyTransaction(store => store.put(record));
export const deleteHistory = id => historyTransaction(store => store.delete(id));

const hashes = new WeakMap();
export function fileHash(file) {
  if (!hashes.has(file)) hashes.set(file, file.arrayBuffer().then(bytes => crypto.subtle.digest('SHA-256', bytes))
    .then(bytes => Array.from(new Uint8Array(bytes), x => x.toString(16).padStart(2, '0')).join('')));
  return hashes.get(file);
}

export async function readHandle(handle, requestPermission = false) {
  if (!handle) return null;
  try {
    return await handle.getFile();
  } catch (error) {
    if (!requestPermission || !handle.requestPermission || !['NotAllowedError', 'SecurityError'].includes(error?.name)) return null;
    try {
      if (await handle.requestPermission({ mode: 'read' }) === 'granted') return await handle.getFile();
    } catch { /* Browser denied access or the file was removed. */ }
    return null;
  }
}

// Prefer the File already granted to this page. A stored handle may still need
// permission even while the original File remains readable in the current tab.
export async function inspectDocumentAccess(handle, liveFile = null, requestPermission = false) {
  const readable = async file => {
    if (!file) return false;
    try { await file.slice(0, 1).arrayBuffer(); return true; } catch { return false; }
  };
  if (await readable(liveFile)) return { state: 'available', file: liveFile };
  if (!handle) return { state: 'unlinked', file: null };
  try {
    const file = await handle.getFile();
    return await readable(file) ? { state: 'available', file } : { state: 'missing', file: null };
  } catch (error) {
    if (!['NotAllowedError', 'SecurityError'].includes(error?.name)) return { state: 'missing', file: null };
    if (!requestPermission) return { state: 'permission', file: null };
    const file = await readHandle(handle, requestPermission);
    return file && await readable(file) ? { state: 'available', file } : { state: 'permission', file: null };
  }
}

export function historyDateParts(timestamp) {
  const date = new Date(timestamp);
  if (!Number.isFinite(date.getTime())) return ['—', ''];
  return [date.toLocaleDateString('ru-RU'), date.toLocaleTimeString('ru-RU', { hour: '2-digit', minute: '2-digit' })];
}
