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
    if (handle.queryPermission && await handle.queryPermission({ mode: 'read' }) !== 'granted') {
      if (!requestPermission || !handle.requestPermission || await handle.requestPermission({ mode: 'read' }) !== 'granted') return null;
    }
    return await handle.getFile();
  } catch { return null; }
}

export function historyDateParts(timestamp) {
  const date = new Date(timestamp);
  if (!Number.isFinite(date.getTime())) return ['—', ''];
  return [date.toLocaleDateString('ru-RU'), date.toLocaleTimeString('ru-RU', { hour: '2-digit', minute: '2-digit' })];
}
