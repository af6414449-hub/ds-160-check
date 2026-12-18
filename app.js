import { checkCurrentSalary } from './income-check.js';
import { formatComments, documentCommentEntries } from './comment-format.js';
import { addFamilyBirthDateChecks } from './birth-date-checks.js';
import { addCareerFamilyChecks } from './career-family-checks.js';
import { addPersonalComments, addNameOrderComments, checkBirthPlace, checkAddressPlace } from './personal-comments.js';
import { addAddressComments } from './address-comments.js';
import { addExtendedAddressChecks } from './extended-address-checks.js';
import { addPassportComments } from './passport-comments.js';
import { extractI20Text } from './i20-text.js';
import { i20Tables } from './i20-table.js';
import { compareSvs } from './svs-compare.js';
import { mainI20Comments } from './main-i20-comments.js';
import { matchBatchI20 } from './batch-i20.js';
import { uniqueFiles } from './duplicate-file.js';
import { recordCheck } from './check-record.js';
import { addPlaceholderComments } from './placeholder-checks.js';
import { addFriendsChecks, crossFormComments } from './friends-cross-checks.js';
import { addPositiveAnswerChecks } from './positive-answer-checks.js';
import { collectGeographyFields } from './geography-fields.js';
import { dsDocumentLabel, i20DocumentLabel } from './document-labels.js';
import { addLanguageSpellingChecks, addRussianLanguageCheck } from './language-checks.js';
import { addContactChecks, addSchoolContactCheck } from './contact-checks.js';
import { addServiceChecks, addRefusalTravelCheck, addVisitedCountryChecks } from './service-refusal-checks.js';
import { balancedTabRows, nextTabIndex } from './tab-layout.js';
import { includeInComments, isShortMarriageExplanation } from './comments-view.js';
import { socialDisplay, addSocialLengthChecks } from './social-display.js';
import { renderCareerTimeline, careerGapComments } from './career-timeline.js';
import { addResidenceLocationChecks } from './residence-location-checks.js';
import { alignMultipleComparisonEntries, comparisonListKind, compareMultipleListValues, comparisonVisibleEntries } from './form-comparison.js';
import { openFormInNewTab, receiveFormFromTab } from './tab-transfer.js';
import { readHistory, saveHistory, deleteHistory, fileHash, readHandle, inspectDocumentAccess, historyDateParts } from './document-history.js';

pdfjsLib.GlobalWorkerOptions.workerSrc = 'pdf.worker.min.js';

const dropzone = document.querySelector('#dropzone');
const fileInput = document.querySelector('#file-input');
const chooseButton = document.querySelector('#choose-button');
const openI20Button = document.querySelector('#open-i20-button');
const tableControls = document.querySelector('#table-controls');
const workspace = document.querySelector('.workspace');
const batchToggle = document.querySelector('#batch-toggle');
const batchPanel = document.querySelector('#batch-panel');
const batchList = document.querySelector('#batch-list');
const historyRefresh = document.querySelector('#history-refresh');
const compareToggle = document.querySelector('#compare-toggle');
const comparePrompt = document.querySelector('#compare-prompt');
const comparisonPanel = document.querySelector('#comparison-panel');
const comparisonTabs = document.querySelector('#comparison-tabs');
const comparisonHiddenToggle = document.querySelector('#comparison-hidden-toggle');
const comparisonOpenButtons = [
  document.querySelector('#comparison-open-left'),
  document.querySelector('#comparison-open-right'),
  document.querySelector('#comparison-open-third'),
  document.querySelector('#comparison-open-fourth'),
];
const comparisonTable = document.querySelector('#comparison-table');
const processingStatus = document.querySelector('#processing-status');
const processingLabel = document.querySelector('#processing-label');
const processingProgress = document.querySelector('#processing-progress');
const progressCount = document.querySelector('#progress-count');
const openPdfButton = document.querySelector('#open-pdf-button');
const tableShell = document.querySelector('#table-shell');
const rowsEl = document.querySelector('#rows');
const sectionTabsEl = document.querySelector('#section-tabs');
const careerTimelineEl = document.querySelector('#career-timeline');
const hiddenFieldsToggle = document.querySelector('#hidden-fields-toggle');
const svsToggle = document.querySelector('#svs-toggle');
const svsPanel = document.querySelector('#svs-panel');
const svsRows = document.querySelector('#svs-rows');
const svsWarning = document.querySelector('#svs-warning');
const emptyState = document.querySelector('#empty-state');
const fileLabel = document.querySelector('#file-label');
const applicantName = document.querySelector('#applicant-name');
const applicationIdLabel = document.querySelector('#application-id');
const uploadedFileName = document.querySelector('#uploaded-file-name');
const linkedI20Name = document.querySelector('#linked-i20-name');
let loadedPdfFile = null;
let loadedPdfUrl = null;
let svsActive = false;
let loadedI20 = null;
let loadedI20Url = null;
let i20Request = 0;
let svsFields = [];
let mainI20Entries = [];
let mainI20Source = [];
let batchItems = [];
let batchView = false;
let compareSelecting = false;
let compareView = false;
let compareHiddenVisible = false;
let compareSection = 'all';
let compareForms = [];
const compareSelection = new Set();
let activeBatchIndex = null;
let batchRequest = 0;
let dsUploadSequence = 0;
let uploadRun = 0;
let unmatchedI20 = [];
const historyRecords = new Map();
const fileHandles = new WeakMap();
const fileUploadTimes = new WeakMap();
let historyReady = false;
let historySync = Promise.resolve();
let historyInitialization = Promise.resolve();
let noticeTimer;
const unreadablePdfUrls = new WeakMap();
function openUnreadablePdf(file) {
  let url = unreadablePdfUrls.get(file);
  if (!url) {
    url = URL.createObjectURL(file);
    unreadablePdfUrls.set(file, url);
  }
  window.open(url, '_blank', 'noopener,noreferrer');
}

function showDuplicateNotice(files) {
  const notice = document.querySelector('#upload-notice');
  const message = document.createElement('span');
  message.textContent = files.length === 1 ? 'Этот файл уже подгружен.' : `Эти файлы уже подгружены: ${files.length}.`;
  const names = document.createElement('span');
  names.className = 'upload-notice-names';
  names.textContent = files.map(file => file.name).join('\n');
  notice.replaceChildren(message, names);
  notice.title = files.map(file => file.name).join('\n');
  notice.hidden = false;
  clearTimeout(noticeTimer);
  noticeTimer = setTimeout(() => { notice.hidden = true; }, 2000);
}

function renderCommentCell(row, extra = row._i20Messages || []) {
  const cell = row.children[2];
  if (cell) {
    cell.textContent = formatComments(row._checkEntry?.comment, extra);
    row.classList.toggle('has-comment', Boolean(cell.textContent.trim()));
  }
}

function syncCommentCheck(row) {
  const cell = row.children[2];
  if (!cell) return;
  cell.querySelector('.comment-check')?.remove();
  if (cell.textContent.trim()) return;
  const checks = [...new Set([...(row._checkEntry?.checks || []), ...(row._checkEntry?.i20Checks || [])])];
  const indicator = document.createElement('span');
  indicator.className = 'comment-check' + (checks.length ? '' : ' is-unchecked');
  indicator.title = checks.length === 1 ? checks[0]
    : checks.length ? 'Пройденные проверки:\n' + checks.map(label => '• ' + label).join('\n') : 'Проверок нет';
  indicator.setAttribute('aria-label', indicator.title);
  if (checks.length) indicator.tabIndex = 0;
  if (checks.length) {
    const count = document.createElement('span');
    count.className = 'check-count';
    count.setAttribute('aria-hidden', 'true');
    count.textContent = String(checks.length);
    indicator.append(count);
  } else {
    const minus = document.createElement('span');
    minus.className = 'check-count';
    minus.setAttribute('aria-hidden', 'true');
    minus.textContent = '−';
    indicator.append(minus);
  }
  cell.append(indicator);
}

function setBatchProgress(file, index, total, completed = false, fraction = 0) {
  workspace.classList.toggle('is-processing', Boolean(file));
  processingStatus.hidden = !file;
  dropzone.setAttribute('aria-busy', String(Boolean(file)));
  const known = Boolean(file && Number.isFinite(total) && total > 0 && Number.isFinite(index));
  const done = known ? Math.max(0, Math.min(total, index - (completed ? 0 : 1) + (completed ? 0 : fraction * 0.9))) : 0;
  const percent = known ? Math.round(done / total * 100) : 0;
  processingProgress.classList.toggle('is-indeterminate', !known);
  processingProgress.style.setProperty('--progress', String(percent));
  if (known) processingProgress.setAttribute('aria-valuenow', String(percent));
  else processingProgress.removeAttribute('aria-valuenow');
  progressCount.textContent = known ? `${index} из ${total}` : '';
  processingLabel.textContent = file ? (known ? file.name : 'Распознавание PDF…') : '';
  processingLabel.title = file?.name || '';
}

async function finishBatchFile(file, index, total) {
  setBatchProgress(file, index, total, true);
  if (index === total) await new Promise(resolve => setTimeout(resolve, 260));
}

function localBatchEntries(parsed) {
  const entries = parsed.filter(entry => entry.question !== 'DS-160 ID').map(entry => ({ ...entry, hiddenField: false }));
  const hidden = (parsed.hiddenEntries || []).filter(item => !entries.some(entry => entry.order === item.order && entry.question === item.question))
    .map(entry => ({ ...entry, hiddenField: true }));
  const assigned = assignSections([...entries, ...hidden].sort((a, b) => a.order - b.order))
    .map(entry => ({ ...entry, section: entry.hiddenField ? (sectionForHiddenEntry(entry) || entry.section) : entry.section }));
  addPersonalComments(assigned);
  addFamilyBirthDateChecks(assigned);
  addCareerFamilyChecks(assigned, parsed.addressSource || []);
  addNameOrderComments(assigned);
  addRussianLanguageCheck(assigned, parsed.addressSource || []);
  addLanguageSpellingChecks(assigned);
  addContactChecks(assigned, parsed.addressSource || []);
  addSchoolContactCheck(assigned, parsed.addressSource || []);
  addServiceChecks(assigned, parsed.addressSource || []);
  addRefusalTravelCheck(assigned, parsed.addressSource || []);
  addVisitedCountryChecks(assigned);
  addPlaceholderComments(assigned, parsed.addressSource || []);
  addSocialLengthChecks(assigned);
  addFriendsChecks(assigned, parsed.addressSource || []);
  addPositiveAnswerChecks(assigned);
  addAddressComments(assigned, parsed.addressSource || []);
  addExtendedAddressChecks(assigned, parsed.addressSource || []);
  addResidenceLocationChecks(assigned, parsed.addressSource || []);
  addPassportComments(assigned, parsed.addressSource || []);
  return assigned;
}

function attachBatchI20(record) {
  const index = matchBatchI20(record.tables, batchItems);
  if (index == null) return false;
  if (batchItems[index].i20) {
    record.error = 'Для соответствующей DS-160 уже загружена I-20.';
    return false;
  }
  batchItems[index].i20 = record;
  return true;
}

function displayLinkedI20(record) {
  resetI20();
  if (!record) return;
  loadedI20 = record;
  loadedI20Url = URL.createObjectURL(record.file);
  openI20Button.disabled = false;
  openI20Button.title = 'Открыть ' + record.name + ' в новой вкладке';
  linkedI20Name.textContent = record.name;
  linkedI20Name.title = record.name;
  linkedI20Name.hidden = false;
  renderSvs(svsFields);
  updateMainI20Comments();
}

function documentSummary(item) {
  if (item.error) return [{ question: 'DS-160', message: item.error }];
  const entries = item.detailEntries || item.localEntries;
  const source = item.parsed.addressSource || [];
  const notes = new Map(mainI20Comments(entries, source, item.i20?.tables));
  const cross = crossFormComments(entries, source, batchItems.map(x => x.parsed?.addressSource).filter(Boolean));
  const fields = entries.map(entry => ({ question: entry.question, values: [entry.comment, notes.get(entry), cross.get(entry)] }));
  const gaps = careerGapComments(source);
  if (gaps.length) fields.push({ question: 'Хронология', values: gaps });
  return documentCommentEntries(fields);
}

function appendSummary(cell, summary) {
  if (!summary?.length) { cell.classList.add('is-empty'); cell.textContent = 'Комментариев нет'; return; }
  summary.forEach(({ question, message }, index) => {
    if (index) cell.append(document.createTextNode('\n'));
    const label = document.createElement('strong');
    label.textContent = (summary.length > 1 ? `${index + 1}. ` : '') + question;
    cell.append(label, document.createTextNode(' — ' + message));
  });
}

function historyDateCell(time) {
  const cell = document.createElement('span');
  cell.className = 'batch-date';
  const [day, hour] = historyDateParts(time);
  cell.append(day, document.createElement('br'), hour);
  return cell;
}

function fileDescriptor(file) {
  return fileHash(file).then(hash => ({ hash, name: file.name, handle: fileHandles.get(file) || null,
    uploadedAt: fileUploadTimes.get(file) || Date.now() }));
}

function syncDocumentHistory() {
  historySync = historySync.catch(() => {}).then(async () => {
    if (!historyReady) return;
    const records = [];
    for (const item of batchItems) {
      const ds = await fileDescriptor(item.file);
      const previous = historyRecords.get(ds.hash);
      const i20 = item.i20 ? await fileDescriptor(item.i20.file) : previous?.i20 || null;
      if (!ds.handle && previous?.ds?.handle) ds.handle = previous.ds.handle;
      if (previous?.ds) ds.uploadedAt = previous.ds.uploadedAt;
      if (i20 && !i20.handle && previous?.i20?.handle) i20.handle = previous.i20.handle;
      const record = { id: ds.hash, ds, i20, error: item.error || '', label: dsDocumentLabel(item.parsed) || ds.name,
        matchFields: (item.parsed?.svsEntries || []).filter(([key]) => ['SEVIS ID', 'Last Name', 'Given Name'].includes(key)),
        i20Label: i20DocumentLabel(item.i20?.tables) || previous?.i20Label, summary: documentSummary(item), unavailable: false };
      item.historyId = record.id;
      item.uploadedAt = ds.uploadedAt;
      records.push(record);
      if (i20 && historyRecords.has(i20.hash) && i20.hash !== record.id) {
        historyRecords.delete(i20.hash); await deleteHistory(i20.hash);
      }
    }
    for (const item of unmatchedI20) {
      const i20 = await fileDescriptor(item.file);
      const previous = historyRecords.get(i20.hash);
      if (!i20.handle && previous?.i20?.handle) i20.handle = previous.i20.handle;
      if (previous?.i20) i20.uploadedAt = previous.i20.uploadedAt;
      item.historyId = i20.hash; item.uploadedAt = i20.uploadedAt;
      const matchTables = (item.tables || []).map(table => ({ rows: table.rows.filter(row => ['SEVIS ID', 'SURNAME/PRIMARY NAME', 'GIVEN NAME'].includes(row.field)) }));
      records.push({ id: i20.hash, ds: null, i20, matchTables, i20Label: i20DocumentLabel(item.tables),
        summary: [{ question: 'I-20', message: item.error || 'Не найдена форма DS-160, соответствующая данной форме I-20.' }], unavailable: false });
    }
    for (const record of records) { historyRecords.set(record.id, record); await saveHistory(record); }
    await pairHistoricalDocuments();
    if (historyRecords.size) batchToggle.disabled = false;
    if (batchView) showBatchList();
  }).catch(error => console.warn('Не удалось сохранить историю', error));
  return historySync;
}

async function pairHistoricalDocuments() {
  const ds = [...historyRecords.values()].filter(record => record.ds && !record.i20 && !record.error);
  for (const orphan of [...historyRecords.values()].filter(record => !record.ds && record.matchTables?.length)) {
    const index = matchBatchI20(orphan.matchTables, ds.map(record => ({ parsed: { svsEntries: record.matchFields || [] } })));
    if (index == null) continue;
    const record = ds[index];
    record.i20 = orphan.i20; record.i20Label = orphan.i20Label;
    await saveHistory(record); await deleteHistory(orphan.id); historyRecords.delete(orphan.id);
    ds.splice(index, 1);
    unmatchedI20 = unmatchedI20.filter(item => item.historyId !== orphan.id);
  }
}

function addDeleteControl(row, id) {
  const button = document.createElement('button');
  button.type = 'button';
  button.className = 'history-delete';
  button.textContent = '×';
  button.title = 'Удалить из истории';
  button.setAttribute('aria-label', button.title);
  let timer;
  const cancel = () => { clearTimeout(timer); timer = null; row.classList.remove('is-deleting'); };
  const remove = async () => {
    try { await deleteHistory(id); historyRecords.delete(id); }
    catch (error) { cancel(); console.warn('Не удалось удалить запись', error); return; }
    const index = batchItems.findIndex(item => item.historyId === id);
    if (index >= 0) { batchItems.splice(index, 1); activeBatchIndex = null; }
    unmatchedI20 = unmatchedI20.filter(item => item.historyId !== id);
    row.style.maxHeight = `${row.getBoundingClientRect().height}px`;
    requestAnimationFrame(() => row.classList.add('is-removed'));
    setTimeout(() => { if (batchView) showBatchList(); }, 350);
  };
  const start = event => {
    event.preventDefault(); event.stopPropagation();
    if (timer) { cancel(); return; }
    row.classList.add('is-deleting');
    timer = setTimeout(remove, 3000);
  };
  button.addEventListener('click', start);
  row.addEventListener('click', event => { if (timer) { event.preventDefault(); event.stopImmediatePropagation(); cancel(); } }, true);
  row.append(button);
}

async function materializeHistory(record, requestPermission = true) {
  const existing = batchItems.findIndex(item => item.historyId === record.id);
  if (existing >= 0) return existing;
  if (!record.ds) return -1;
  const file = await readHandle(record.ds.handle, requestPermission);
  if (!file) {
    const access = await inspectDocumentAccess(record.ds.handle);
    record.unavailable = access.state === 'missing' || access.state === 'unlinked';
    renderHistoryRows(); return -1;
  }
  try {
    const parsed = parseKeyValue(await extractText(file));
    if (!parsed.some(entry => /^(?:Name Provided|DS-160 ID)$/i.test(entry.question))) throw Error('Не удалось прочитать DS-160.');
    const item = { file, parsed, localEntries: localBatchEntries(parsed), historyId: record.id,
      uploadedAt: record.ds.uploadedAt, uploadOrder: ++dsUploadSequence };
    fileHandles.set(file, record.ds.handle); fileUploadTimes.set(file, record.ds.uploadedAt);
    if (record.i20) {
      const i20File = await readHandle(record.i20.handle, requestPermission);
      if (i20File) {
        const pages = await extractI20Text(new Uint8Array(await i20File.arrayBuffer()), { pdfjsLib });
        item.i20 = { file: i20File, name: i20File.name, tables: i20Tables(pages) };
        fileHandles.set(i20File, record.i20.handle); fileUploadTimes.set(i20File, record.i20.uploadedAt);
      }
    }
    record.unavailable = false;
    batchItems.push(item);
    return batchItems.length - 1;
  } catch (error) { console.warn(error); return -1; }
}

function renderHistoryRows() {
  if (!batchView) return;
  batchList.querySelectorAll('.history-only').forEach(row => row.remove());
  batchList.querySelectorAll('.batch-item').forEach(row => {
    const item = row.dataset.batchIndex != null ? batchItems[Number(row.dataset.batchIndex)]
      : unmatchedI20.find(entry => entry.file?.name === row.dataset.fileName);
    if (!item) return;
    row.dataset.uploadedAt = String(item.uploadedAt || fileUploadTimes.get(item.file) || 0);
    const record = historyRecords.get(item.historyId);
    if (record?.unavailable) {
      row.classList.add('is-unavailable');
      const comments = row.querySelector('.batch-comments');
      if (comments) comments.textContent = 'Файл не доступен на устройстве';
    }
    if (record?.i20 && !item.i20 && row.dataset.batchIndex != null) {
      const cell = row.querySelector('.batch-i20-name');
      if (cell) { cell.textContent = record.i20Label || record.i20.name; cell.title = record.i20.name; }
    }
    if (item.historyId && !row.querySelector('.history-delete')) addDeleteControl(row, item.historyId);
  });
  const liveIds = new Set([...batchItems, ...unmatchedI20].map(item => item.historyId));
  const makeCell = (text, className) => { const el = document.createElement('span'); el.className = className; el.textContent = text || '—'; return el; };
  for (const record of historyRecords.values()) {
    if (liveIds.has(record.id)) continue;
    const row = document.createElement('div');
    row.className = 'batch-item history-only'; row.tabIndex = 0; row.setAttribute('role', 'button');
    row.dataset.historyId = record.id;
    row.dataset.uploadedAt = String(record.ds?.uploadedAt || record.i20?.uploadedAt || 0);
    if (record.unavailable) row.classList.add('is-unavailable');
    const ds = makeCell(record.label, 'batch-name has-file-name');
    if (record.ds) {
      const label = makeCell(record.label, 'batch-document-label');
      const filename = makeCell(record.ds.name, 'batch-original-name');
      filename.title = record.ds.name; ds.replaceChildren(label, filename);
    }
    const i20 = makeCell(record.i20Label || record.i20?.name, 'batch-i20-name');
    if (!record.i20) i20.classList.add('is-empty');
    if (record.i20) i20.title = record.i20.name;
    const comments = makeCell('', 'batch-comments');
    if (record.unavailable) comments.textContent = 'Файл не доступен на устройстве';
    else appendSummary(comments, record.summary);
    const activate = async () => {
      if (record.error && record.ds) {
        const file = await readHandle(record.ds.handle, true);
        if (file) openUnreadablePdf(file); else {
          const access = await inspectDocumentAccess(record.ds.handle);
          record.unavailable = access.state === 'missing' || access.state === 'unlinked'; renderHistoryRows();
        }
        return;
      }
      if (!record.ds) {
        const file = await readHandle(record.i20?.handle, true);
        if (file) openUnreadablePdf(file); else {
          const access = await inspectDocumentAccess(record.i20?.handle);
          record.unavailable = access.state === 'missing' || access.state === 'unlinked'; renderHistoryRows();
        }
        return;
      }
      const index = await materializeHistory(record);
      if (index < 0) return;
      if (compareSelecting) { row.dataset.batchIndex = String(index); selectForComparison(index); }
      else { showBatchList(); await openBatchItem(index); }
    };
    row.addEventListener('click', () => { void activate(); });
    row.addEventListener('keydown', event => { if (event.target === row && ['Enter', ' '].includes(event.key)) { event.preventDefault(); void activate(); } });
    row.append(historyDateCell(Number(row.dataset.uploadedAt)), ds, i20, comments);
    addDeleteControl(row, record.id);
    batchList.append(row);
  }
  const rows = [...batchList.children];
  rows.sort((a, b) => Number(b.dataset.uploadedAt || 0) - Number(a.dataset.uploadedAt || 0));
  batchList.append(...rows);
  if (compareSelecting) syncComparisonSelection();
}

async function loadBatchI20(fileList, progress = null) {
  const files = Array.from(fileList || []).filter(file => file.type === 'application/pdf' || /\.pdf$/i.test(file.name));
  if (!files.length) return;
  batchRequest++;
  const request = ++i20Request;
  try {
    for (const [index, file] of files.entries()) {
      const position = progress ? ++progress.done : index + 1;
      const total = progress?.total ?? files.length;
      setBatchProgress(file, position, total);
      await new Promise(resolve => requestAnimationFrame(() => setTimeout(resolve, 0)));
      if (request !== i20Request) return;
      try {
        if (file.size > 25 * 1024 * 1024) throw Error('Размер PDF превышает 25 МБ.');
        const pages = await extractI20Text(new Uint8Array(await file.arrayBuffer()), { pdfjsLib, onProgress: fraction => { if (request === i20Request) setBatchProgress(file, position, total, false, fraction); } });
        const tables = i20Tables(pages);
        if (!tables.length) throw Error('Не удалось прочитать поля I-20.');
        if (request !== i20Request) return;
        const record = { file, name: file.name, tables };
        if (!attachBatchI20(record)) unmatchedI20.push(record);
      } catch (error) {
        if (request !== i20Request) return;
        unmatchedI20.push({ file, name: file.name, error: /^[А-ЯЁ]/u.test(error.message || '') ? error.message : 'Не удалось прочитать I-20.' });
      }
      await finishBatchFile(file, position, total);
    }
    if (request === i20Request) {
      if (!batchView && batchItems.length === 1 && activeBatchIndex === 0
          && batchItems[0].i20 && !unmatchedI20.length) {
        displayLinkedI20(batchItems[0].i20);
      } else {
        showBatchList();
      }
    }
  } finally {
    if (!progress && request === i20Request) setBatchProgress(null);
  }
}

function showBatchList() {
  if (!compareView && !batchView && activeBatchIndex != null && batchItems[activeBatchIndex]) batchItems[activeBatchIndex].opened = true;
  if (!compareView && activeBatchIndex != null && batchItems[activeBatchIndex]) batchItems[activeBatchIndex].detailEntries = mainI20Entries;
  compareView = false;
  compareSelecting = false;
  compareSelection.clear();
  comparisonPanel.hidden = true;
  comparisonHiddenToggle.hidden = true;
  comparisonOpenButtons.forEach(button => { button.hidden = true; });
  workspace.classList.remove('is-comparing');
  compareToggle.hidden = false;
  historyRefresh.hidden = false;
  compareToggle.classList.remove('is-active', 'is-ready');
  compareToggle.textContent = 'Сравнить';
  compareToggle.disabled = batchItems.filter(item => !item.error).length
    + [...historyRecords.values()].filter(record => record.ds && !record.error && !batchItems.some(item => item.historyId === record.id)).length < 2;
  compareToggle.setAttribute('aria-pressed', 'false');
  comparePrompt.hidden = true;
  batchView = true;
  historyRefresh.hidden = false;
  dropzone.classList.add('is-loaded');
  fileLabel.hidden = false;
  batchToggle.disabled = false;
  renderGeneration++;
  workspace.classList.add('is-batch-view');
  batchPanel.hidden = false;
  tableShell.hidden = true;
  svsPanel.hidden = true;
  tableControls.hidden = false;
  chooseButton.setAttribute('aria-label', 'Файл');
  chooseButton.title = 'Файл';
  batchToggle.classList.add('is-active');
  batchToggle.setAttribute('aria-pressed', 'true');
  const liveIds = new Set([...batchItems, ...unmatchedI20].map(item => item.historyId).filter(Boolean));
  const archived = [...historyRecords.values()].filter(record => !liveIds.has(record.id));
  const dsCount = batchItems.length + archived.filter(record => record.ds).length;
  const i20Count = batchItems.filter(item => item.i20 || historyRecords.get(item.historyId)?.i20).length
    + unmatchedI20.length + archived.filter(record => record.i20).length;
  applicantName.classList.add('is-count-summary');
  applicantName.removeAttribute('title');
  applicationIdLabel.removeAttribute('title');
  uploadedFileName.removeAttribute('title');
  const count = value => {
    const number = document.createElement('b');
    number.textContent = String(value);
    return number;
  };
  applicantName.replaceChildren(count(dsCount), ' DS-160, ', count(i20Count), ' I-20');
  applicationIdLabel.textContent = '';
  uploadedFileName.textContent = '';
  linkedI20Name.hidden = true;
  linkedI20Name.textContent = '';
  batchList.replaceChildren();
  function fileCell(filename, className, label = '') {
    const cell = document.createElement('span');
    cell.className = className;
    cell.textContent = label || filename || '—';
    if (!label && !filename) cell.classList.add('is-empty');
    if (filename) cell.title = filename;
    return cell;
  }
  batchItems.map((item, index) => ({ item, index }))
    .sort((a, b) => b.item.uploadOrder - a.item.uploadOrder)
    .forEach(({ item, index }) => {
    const button = document.createElement('div');
    button.tabIndex = 0;
    button.setAttribute('role', 'button');
    button.className = 'batch-item';
    button.dataset.batchIndex = String(index);
    if (item.opened) button.classList.add('is-opened');
    const saved = historyRecords.get(item.historyId);
    const originalName = saved?.ds?.name || item.file.name;
    const documentLabel = dsDocumentLabel(item.parsed);
    const name = fileCell(originalName, 'batch-name', documentLabel);
    if (documentLabel) {
      name.classList.add('has-file-name');
      const label = document.createElement('span');
      label.className = 'batch-document-label';
      label.textContent = name.textContent;
      const filename = document.createElement('span');
      filename.className = 'batch-original-name';
      filename.textContent = originalName;
      name.replaceChildren(label, filename);
    }
    const i20 = fileCell(saved?.i20?.name || item.i20?.name, 'batch-i20-name', i20DocumentLabel(item.i20?.tables) || saved?.i20Label);
    const comments = document.createElement('span');
    comments.className = 'batch-comments';
    if (item.error) {
      comments.textContent = item.error;
      button.title = 'Открыть исходный PDF';
      button.addEventListener('click', () => {
        if (compareSelecting) return;
        openUnreadablePdf(item.file);
        item.opened = true;
        button.classList.add('is-opened');
      });
    } else {
      const entries = item.detailEntries || item.localEntries;
      const notes = new Map(mainI20Comments(entries, item.parsed.addressSource || [], item.i20?.tables));
      const cross = crossFormComments(entries, item.parsed.addressSource || [], batchItems.map(x => x.parsed?.addressSource).filter(Boolean));
      const fields = entries.map(entry => ({
        question: entry.question,
        values: [entry.comment, notes.get(entry), cross.get(entry)],
      }));
      const gaps = careerGapComments(item.parsed.addressSource || []);
      if (gaps.length) fields.push({ question: 'Хронология', values: gaps });
      const summary = documentCommentEntries(fields);
      if (!summary.length) {
        comments.classList.add('is-empty');
        comments.textContent = 'Комментариев нет';
      } else {
        summary.forEach(({ question, message }, index) => {
          if (index) comments.append(document.createTextNode('\n'));
          const label = document.createElement('strong');
          label.textContent = (summary.length > 1 ? `${index + 1}. ` : '') + question;
          comments.append(label, document.createTextNode(' — ' + message));
        });
      }
      button.addEventListener('click', () => {
        if (compareSelecting) selectForComparison(index);
        else openBatchItem(index);
      });
    }
    button.addEventListener('keydown', event => { if (event.target === button && ['Enter', ' '].includes(event.key)) { event.preventDefault(); button.click(); } });
    button.append(historyDateCell(item.uploadedAt || fileUploadTimes.get(item.file)), name, i20, comments);
    batchList.append(button);
  });
  for (const item of unmatchedI20) {
    const row = document.createElement('div');
    if (item.file) {
      row.tabIndex = 0; row.setAttribute('role', 'button');
      row.title = 'Открыть исходную форму I-20';
      row.addEventListener('click', () => {
        if (compareSelecting) return;
        openUnreadablePdf(item.file);
        item.opened = true;
        row.classList.add('is-opened');
      });
    }
    row.className = 'batch-item is-unmatched';
    row.dataset.fileName = item.file?.name || '';
    if (item.opened) row.classList.add('is-opened');
    const comment = document.createElement('span');
    comment.className = 'batch-comments';
  comment.textContent = item.error || 'Не найдена форма DS-160, соответствующая данной форме I-20.';
    row.append(historyDateCell(item.uploadedAt || fileUploadTimes.get(item.file)), fileCell(null, 'batch-name'), fileCell(item.name, 'batch-i20-name', i20DocumentLabel(item.tables)), comment);
    batchList.append(row);
  }
  renderHistoryRows();
}

function syncComparisonSelection() {
  compareToggle.classList.toggle('is-active', compareSelecting);
  compareToggle.classList.toggle('is-ready', compareSelecting && compareSelection.size >= 2);
  compareToggle.setAttribute('aria-pressed', String(compareSelecting));
  comparePrompt.hidden = !compareSelecting;
  compareToggle.textContent = compareSelecting ? `Сравнить (${compareSelection.size})` : 'Сравнить';
  comparePrompt.textContent = compareSelection.size < 2
    ? 'Выберите от двух до четырёх анкет и нажмите «Сравнить».'
    : 'Нажмите «Сравнить» для запуска или измените выбор (до четырёх анкет).';
  batchList.querySelectorAll('.batch-item').forEach(row => {
    const index = row.dataset.batchIndex;
    const selected = index != null && compareSelection.has(Number(index));
    const archived = historyRecords.get(row.dataset.historyId);
    const selectable = (index != null ? !batchItems[Number(index)]?.error : Boolean(archived?.ds && !archived.error && !archived.unavailable))
      && (selected || compareSelection.size < 4);
    row.classList.toggle('is-compare-selected', compareSelecting && selected);
    row.classList.toggle('is-not-selectable', compareSelecting && !selectable);
    if (compareSelecting && selectable) row.setAttribute('aria-pressed', String(selected));
    else row.removeAttribute('aria-pressed');
  });
}

function selectForComparison(index) {
  if (batchItems[index]?.error || !batchItems[index]) return;
  if (compareSelection.has(index)) compareSelection.delete(index);
  else if (compareSelection.size < 4) compareSelection.add(index);
  syncComparisonSelection();
}

function comparisonForm(item) {
  const entries = item.detailEntries || item.localEntries;
  const source = item.parsed.addressSource || [];
  const i20 = mainI20Comments(entries, source, item.i20?.tables);
  const cross = crossFormComments(entries, source, batchItems.map(x => x.parsed?.addressSource).filter(Boolean));
  return { item, source, entries, i20, cross, name: dsDocumentLabel(item.parsed) || item.file.name };
}

function openComparison(indices) {
  compareForms = indices.map(index => comparisonForm(batchItems[index]));
  compareView = true;
  compareSelecting = false;
  batchView = false;
  renderGeneration++;
  workspace.classList.remove('is-batch-view');
  workspace.classList.add('is-comparing');
  batchPanel.hidden = true;
  tableShell.hidden = true;
  svsPanel.hidden = true;
  tableControls.hidden = true;
  compareToggle.hidden = true;
  historyRefresh.hidden = true;
  comparisonPanel.hidden = false;
  compareHiddenVisible = false;
  comparisonHiddenToggle.hidden = false;
  comparisonOpenButtons.forEach((button, index) => {
    button.hidden = index >= compareForms.length;
    button.textContent = String(index + 1);
    button.title = `Открыть анкету ${index + 1} в новой вкладке`;
    button.setAttribute('aria-label', button.title);
  });
  comparisonPanel.style.setProperty('--comparison-count', String(compareForms.length));
  syncComparisonHiddenToggle();
  batchToggle.classList.remove('is-active');
  batchToggle.setAttribute('aria-pressed', 'false');
  applicantName.classList.remove('is-count-summary');
  applicantName.textContent = 'Сравнение анкет';
  applicationIdLabel.textContent = '';
  uploadedFileName.textContent = '';
  linkedI20Name.hidden = true;
  comparisonTabs.replaceChildren();
  for (const group of SECTION_TAB_GROUPS.filter(group => group.id !== 'comments')) {
    const tab = document.createElement('button');
    tab.type = 'button';
    tab.className = `section-tab tab-${group.id}`;
    tab.textContent = group.label;
    tab.setAttribute('role', 'tab');
    tab.dataset.group = group.id;
    tab.style.setProperty('--tab-color', tabColor(group.id, group.sections));
    tab.addEventListener('click', () => { compareSection = group.id; renderComparisonRows(); });
    comparisonTabs.append(tab);
  }
  compareSection = 'all';
  renderComparisonRows();
}

function syncComparisonHiddenToggle() {
  const label = compareHiddenVisible ? 'Скрыть скрытые поля' : 'Показать скрытые поля';
  comparisonHiddenToggle.classList.toggle('is-active', compareHiddenVisible);
  comparisonHiddenToggle.setAttribute('aria-pressed', String(compareHiddenVisible));
  comparisonHiddenToggle.setAttribute('aria-label', label);
  comparisonHiddenToggle.title = label;
}

function renderComparisonRows() {
  if (!compareView) return;
  const group = SECTION_TAB_GROUPS.find(item => item.id === compareSection);
  comparisonTabs.querySelectorAll('[role="tab"]').forEach(tab => {
    const active = tab.dataset.group === compareSection;
    tab.classList.toggle('is-active', active);
    tab.setAttribute('aria-selected', String(active));
  });
  const cell = (text, className = '', role = 'cell') => {
    const el = document.createElement('div');
    el.className = className;
    el.setAttribute('role', role);
    el.textContent = text;
    return el;
  };
  const heading = document.createElement('div');
  heading.className = 'comparison-row comparison-heading';
  heading.append(cell('Вопрос', '', 'columnheader'));
  for (const form of compareForms) {
    const filename = cell(form.item.file.name, 'comparison-filename', 'columnheader');
    filename.title = form.item.file.name;
    heading.append(filename);
  }
  comparisonTable.replaceChildren(heading);
  const rows = alignMultipleComparisonEntries(compareForms.map(form => form.entries), ALL_SECTIONS);
  let lastSection = '';
  for (const row of rows) {
    if (!group.sections.includes(row.section)) continue;
    const pair = row.entries;
    const visible = comparisonVisibleEntries(pair, compareHiddenVisible);
    if (visible.every(entry => !entry)) continue;
    if (row.section !== lastSection) {
      const section = document.createElement('div');
      const key = row.section === 'Прочее' ? 'other' : row.section.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
      section.className = 'section-heading section-' + key;
      section.append(cell(sectionDisplayName(row.section)));
      comparisonTable.append(section);
      lastSection = row.section;
    }
    const line = document.createElement('div');
    line.className = 'comparison-row';
    if (pair.some(entry => entry?.hiddenField)) line.classList.add('comparison-hidden-field');
    line.setAttribute('role', 'row');
    line.append(cell(row.question, 'comparison-question'));
    const values = visible.map(entry => String(entry?.answer || '').trim());
    const list = Boolean(comparisonListKind(pair.find(Boolean)));
    const lists = list ? compareMultipleListValues(values) : null;
    const normalize = value => value.replace(/\s+/gu, ' ').trim().replace(/^(?:—|–|-)$/, '');
    const different = list ? lists.some(items => items.some(item => item.different))
      : new Set(values.map(normalize)).size > 1;
    visible.forEach((entry, i) => {
      const answer = cell('', 'answer');
      const value = (text, changed) => {
        const span = document.createElement('span');
        span.className = 'comparison-answer-value' + (changed ? ' is-different' : '');
        span.textContent = text;
        answer.append(span);
      };
      if (list && lists[i].length) {
        lists[i].forEach((item, index) => {
          if (index) answer.append(document.createTextNode('; '));
          value(item.text, item.different);
        });
      } else value(values[i] || '—', different);
      line.append(answer);
    });
    comparisonTable.append(line);
  }
}
comparisonHiddenToggle.addEventListener('click', () => {
  if (!compareView) return;
  compareHiddenVisible = !compareHiddenVisible;
  syncComparisonHiddenToggle();
  renderComparisonRows();
});
comparisonOpenButtons.forEach((button, index) => {
  button.addEventListener('click', () => {
    const form = compareForms[index];
    if (!compareView || !form) return;
    const files = [form.item.file, form.item.i20?.file].filter(Boolean);
    if (!openFormInNewTab(files)) alert('Разрешите открытие новой вкладки в браузере.');
  });
});

async function openBatchItem(index) {
  const item = batchItems[index];
  if (!item || item.error) return;
  const saved = historyRecords.get(item.historyId);
  if (!item.i20 && saved?.i20) {
    const file = await readHandle(saved.i20.handle, true);
    if (file) {
      try {
        const pages = await extractI20Text(new Uint8Array(await file.arrayBuffer()), { pdfjsLib });
        item.i20 = { file, name: file.name, tables: i20Tables(pages) };
        fileHandles.set(file, saved.i20.handle);
      } catch (error) { console.warn(error); }
    }
  }
  item.opened = true;
  compareToggle.hidden = true;
  historyRefresh.hidden = true;
  activeBatchIndex = index;
  batchView = false;
  workspace.classList.remove('is-batch-view');
  batchPanel.hidden = true;
  batchToggle.classList.remove('is-active');
  batchToggle.setAttribute('aria-pressed', 'false');
  setSvsMode(false);
  await load(item.file, item.parsed);
  if (item.i20) displayLinkedI20(item.i20);
}

async function loadFiles(fileList, { forceList = false, progress = null } = {}) {
  const files = Array.from(fileList || []).filter(file => file.type === 'application/pdf' || /\.pdf$/i.test(file.name));
  if (!files.length) return;
  i20Request++;
  const request = ++batchRequest;
  const append = dropzone.classList.contains('is-loaded') && (batchItems.length > 0 || unmatchedI20.length > 0);
  // Preserve upload order even when parsing times differ. Linked I-20 files do not affect it.
  const uploadOrders = files.map(() => ++dsUploadSequence);
  if (append && !batchView && activeBatchIndex != null) batchItems[activeBatchIndex].detailEntries = mainI20Entries;
  try {
    const items = [];
    for (const [index, file] of files.entries()) {
      const position = progress ? ++progress.done : index + 1;
      const total = progress?.total ?? files.length;
      setBatchProgress(file, position, total);
      // Let the browser paint the indicator before parsing the next PDF.
      await new Promise(resolve => requestAnimationFrame(() => setTimeout(resolve, 0)));
      if (request !== batchRequest) return;
      try {
        const lines = await extractText(file, fraction => { if (request === batchRequest) setBatchProgress(file, position, total, false, fraction); });
        const parsed = parseKeyValue(lines);
        if (!parsed.some(entry => /^(?:Name Provided|DS-160 ID)$/i.test(entry.question))) throw Error('Не найдены поля DS-160.');
        items.push({ file, parsed, uploadOrder: uploadOrders[index], name: parsed.find(entry => /^Name Provided$/i.test(entry.question))?.answer,
          localEntries: localBatchEntries(parsed) });
      } catch (error) {
        items.push({ file, uploadOrder: uploadOrders[index], error: 'Не удалось прочитать DS-160. Проверьте текстовый слой PDF.' });
      }
      if (request !== batchRequest) return;
      await finishBatchFile(file, position, total);
      if (request !== batchRequest) return;
    }
    if (!append && items.length === 1 && !forceList) {
      if (items[0].error) { batchItems = items; dropzone.classList.add('is-loaded'); showBatchList(); return; }
      batchItems = items;
      items[0].opened = true;
      activeBatchIndex = 0;
      batchView = false;
      workspace.classList.remove('is-batch-view');
      batchPanel.hidden = true;
      batchToggle.disabled = true;
      batchToggle.classList.remove('is-active');
      batchToggle.setAttribute('aria-pressed', 'false');
      await load(items[0].file, items[0].parsed, request);
      return;
    }
    batchItems = append ? [...batchItems, ...items] : items;
    if (!append) {
      activeBatchIndex = null;
      unmatchedI20 = [];
      resetI20();
    }
    if (append && unmatchedI20.length) {
      unmatchedI20 = unmatchedI20.filter(record => record.error || !attachBatchI20(record));
    }
    dropzone.classList.add('is-loaded');
    fileLabel.hidden = false;
    tableControls.hidden = false;
    batchToggle.disabled = false;
    showBatchList();
  } finally {
    if (!progress && request === batchRequest) setBatchProgress(null);
  }
}

async function loadMixedFiles(fileList) {
  const incoming = Array.from(fileList || []).filter(file => file.type === 'application/pdf' || /\.pdf$/i.test(file.name));
  if (!incoming.length) return;
  await historyInitialization;
  const uploadedAt = Date.now();
  incoming.forEach((file, index) => { if (!fileUploadTimes.has(file)) fileUploadTimes.set(file, uploadedAt + index); });
  const request = ++batchRequest;
  const run = ++uploadRun;
  ++i20Request;
  const ds = [], i20 = [];
  const duplicates = [];
  try {
    setBatchProgress(incoming[0], null, null);
    const existing = [...batchItems.flatMap(item => [item.file, item.i20?.file]), ...unmatchedI20.map(item => item.file)].filter(Boolean);
    const files = await uniqueFiles(incoming, existing, file => duplicates.push(file));
    if (request !== batchRequest || !files.length) return;
    for (const [index, file] of files.entries()) {
      await new Promise(resolve => requestAnimationFrame(() => setTimeout(resolve, 0)));
      if (request !== batchRequest) return;
      try {
        const lines = await extractText(file);
        const text = lines.join('\n');
        const isI20 = /(?:Certificate of Eligibility|Form I-20|SURNAME\s*\/\s*PRIMARY NAME)/i.test(text)
          && !/\bName Provided\s*:/i.test(text);
        (isI20 ? i20 : ds).push(file);
      } catch {
        ds.push(file);
      }
      if (request !== batchRequest) return;
    }
    const progress = { done: 0, total: files.length };
    if (ds.length) await loadFiles(ds, { progress });
    if (run !== uploadRun) return;
    if (i20.length) {
      await loadBatchI20(i20, progress);
    }
  } finally {
    if (run === uploadRun) { await syncDocumentHistory(); setBatchProgress(null); }
    if (duplicates.length) showDuplicateNotice(duplicates);
  }
}

function updateMainI20Comments() {
  for (const entry of mainI20Entries) entry.i20Checks?.clear();
  const comments = mainI20Comments(mainI20Entries, mainI20Source, loadedI20?.tables);
  const rows = [...rowsEl.querySelectorAll('.table-row[data-entry-question]')];
  for (const row of rows) {
    row._i20Messages = comments.get(row._checkEntry) || [];
    renderCommentCell(row);
    syncCommentCheck(row);
  }
  if (selectedSectionGroup === 'comments') setActiveSection('comments');
}

function resetI20() {
  i20Request++;
  loadedI20 = null;
  linkedI20Name.hidden = true;
  linkedI20Name.textContent = '';
  linkedI20Name.removeAttribute('title');
  if (loadedI20Url) URL.revokeObjectURL(loadedI20Url);
  loadedI20Url = null;
  openI20Button.disabled = true;
  openI20Button.title = 'Сначала загрузите I-20';
}

function renderSvs(fields) {
  svsFields = fields || [];
  const specify = (fields || []).find(([label]) => label === 'Specify')?.[1] || '';
  // Match a complete visa code, including forms such as F-1 and J 3.
  const supportedVisa = /(?<![\p{L}\p{N}])([FJM])[\s\p{Pd}._/]*[13](?![\p{L}\p{N}])/iu.test(specify);
  svsWarning.hidden = supportedVisa;
  svsRows.replaceChildren();
  const comparison = compareSvs(svsFields, loadedI20?.tables);
  const notice = document.querySelector('#svs-comparison-notice');
  notice.textContent = comparison.notice;
  notice.hidden = !comparison.notice;
  for (const [label, value, i20Value, mismatch] of comparison.rows) {
    const row = document.createElement('div');
    row.className = 'table-row section-sevis';
    row.setAttribute('role', 'row');
    const question = document.createElement('div');
    question.className = 'question';
    question.setAttribute('role', 'cell');
    question.textContent = label;
    const answer = document.createElement('div');
    answer.className = 'answer';
    if (mismatch) answer.classList.add('svs-mismatch');
    answer.setAttribute('role', 'cell');
    appendFormattedAnswer(answer, value || '—');
    const reference = document.createElement('div');
    reference.className = 'svs-reference';
    if (mismatch) reference.classList.add('svs-mismatch');
    reference.setAttribute('role', 'cell');
    if (loadedI20 && (i20Value || label === 'School Code')) {
      const codeParts = label === 'School Code' && String(i20Value || '').match(/^([A-Z]{3})(214F)(\d{5})(\d{3})$/i);
      if (codeParts) {
        reference.classList.add('school-code-parts');
        for (const part of codeParts.slice(1)) {
          const piece = document.createElement('span');
          piece.className = 'copy-value';
          piece.textContent = part;
          reference.append(piece);
        }
      } else {
        if (i20Value) reference.classList.add('copy-value');
        appendFormattedAnswer(reference, i20Value || '—');
      }
    }
    row.append(question, answer, reference);
    svsRows.append(row);
  }
}

function setSvsMode(active) {
  svsActive = active;
  svsPanel.hidden = !active;
  tableShell.hidden = active;
  hiddenFieldsToggle.disabled = active || selectedSectionGroup === 'comments';
  svsToggle.classList.toggle('is-active', active);
  svsToggle.setAttribute('aria-pressed', String(active));
  svsToggle.title = active ? 'Вернуться к разделам DS-160' : 'Показать поля SVS';
}

const countriesWithStates = (() => {
  const names = new Intl.DisplayNames(['en'], { type: 'region' });
  const codes = ['US', 'IN', 'AU', 'BR', 'MX', 'NG', 'MY', 'PK', 'DE', 'AT', 'AR', 'VE', 'SD', 'SS', 'IQ', 'FM', 'ET'];
  return new Set([...codes.map(code => names.of(code).toUpperCase()), 'UNITED STATES OF AMERICA', 'USA', 'U.S.A.', 'U.S.']);
})();

function svsAddressFields(source) {
  const start = source.findIndex(entry => /^Home Address(?: \(Line 1\))?$/i.test(entry.question));
  if (start < 0) return [['Street Line 1'], ['Street Line 2'], ['City'], ['Zip/Postal Code'], ['Country']];
  const address = source.slice(start + 1);
  const countryIndex = address.findIndex(entry => /^Country\/Region$/i.test(entry.question));
  const parts = countryIndex >= 0 ? address.slice(0, countryIndex + 1) : [];
  const part = pattern => parts.find(entry => pattern.test(entry.question))?.answer;
  const country = part(/^Country\/Region$/i);
  const normalizedCountry = String(country || '').trim().toUpperCase();
  return [
    ['Street Line 1', source[start].answer],
    ['Street Line 2', part(/^(?:Street Address|Home Address) \(Line 2\)$/i)],
    ['City', part(/^City$/i)],
    ...(countriesWithStates.has(normalizedCountry) ? [['State/Region', part(/^State\/Province$/i)]] : []),
    ['Zip/Postal Code', part(/^Postal Zone\/(?:ZIP|Zip) Code$/i)],
    ['Country', country],
  ];
}

svsToggle.addEventListener('click', () => setSvsMode(!svsActive));

const VALUE_TOKEN = /\b(YES|NO|DOES NOT APPLY|N\/A|DO NOT KNOW)\b/i;
const QUESTION_WORD = /\b(Do|Does|Did|Are|Is|Was|Were|Have|Has|Had|Will|Would|Can|Could|Should|May|Might|Must)\b/;
const LONG_COMMENT_QUESTION_PATTERN = /\bExplain\b|\b(?:briefly\s+)?describe\s+(?:your\s+)?duties\b|\bSpecify\s+Other\b|\bOther\s+Marital\s+Status\b|\bHow\b.*\bmarriage\s+end(?:ed)?\b|\bHowMarriageEnded\b/i;
const KNOWN_LONG_QUESTIONS = [
  'Do you have a communicable disease of public health significance',
  'Have you ever renounced United States citizenship for the purpose of avoiding taxation?',
];
const KNOWN_INLINE_QUESTIONS = [
  'The Location(s) you plan to visit in the U.S.',
  'Have you made specific travel plans?',
  'Provide a complete itinerary for your travel to the U.S.',
  'Provide a List of Countries/Regions Visited',
  'Provide a List of Languages You Speak',
  'Other Names Used',
  'Have you traveled to any countries/regions within the last five years?',
  'Location where you will be submitting your application',
];
const INLINE_INSTRUCTIONS = new Set([
  'The Location(s) you plan to visit in the U.S.',
  'Provide a complete itinerary for your travel to the U.S.',
  'Provide a List of Countries/Regions Visited',
  'Provide a List of Languages You Speak',
  'Location where you will be submitting your application',
].map(question => question.toLowerCase()));
const LOCATION_QUESTION_PATTERN = /Location\s+where\s+you\s+will\s+be\s+submitting\s+your\s+application/i;
const VALUE_LIKE = /^(YES|NO|DOES NOT APPLY|N\/A|DO NOT KNOW)$/i;
const SECURITY_QUESTION_PATTERN = /professional, social, or charitable organization|specialized skills or training|served in the military|paramilitary unit|communicable disease of public health significance|mental or physical disorder|drug abuser or addict|arrested or convicted|law relating to controlled substances|prostitution or unlawful commercialized vice|money laundering|human trafficking|terrorists or terrorist organizations|terrorist organization|terrorist activit|financial assistance or other support to terrorists|espionage|sabotage|export control violations|illegal activity while in the United States|genocide|torture|extrajudicial killings|child soldiers|violations of religious freedom|population controls|transplantation of human organs|visa, entry into the United States|removed or deported|withheld custody|voted in the United States|renounced United States citizenship for the purpose of avoiding taxation/i;
const ALL_SECTIONS = [
  'Personal Information', 'Address', 'Passport', 'Travel', 'Previous Travel', 'U.S. Contact',
  'Relatives', 'Present Occupation', 'Previous Occupation', 'Education', 'Additional', 'Security',
  'Friends', 'SEVIS', 'Location and Assistance', 'Прочее',
];
const SECTION_TAB_GROUPS = [
  { id: 'comments', sections: ALL_SECTIONS, label: 'КРАТКО' },
  { id: 'all', sections: ALL_SECTIONS, label: 'ВСЯ АНКЕТА' },
  { id: 'personal', sections: ['Personal Information'], label: 'PERSONAL' },
  { id: 'address', sections: ['Address'], label: 'ADDRESS' },
  { id: 'passport-contact', sections: ['Passport', 'U.S. Contact'], label: 'PASSPORT, US CONTACT' },
  { id: 'travel-usa', sections: ['Travel', 'Previous Travel'], label: 'TRAVEL, USA' },
  { id: 'relatives', sections: ['Relatives'], label: 'RELATIVES' },
  { id: 'present', sections: ['Present Occupation'], label: 'PRESENT OCC.' },
  { id: 'previous-education', sections: ['Previous Occupation', 'Education'], label: 'PREVIOUS WORK, EDUCATION' },
  { id: 'additional-security', sections: ['Additional', 'Security'], label: 'ADDITIONAL, SECURITY' },
  { id: 'friends-sevis-location', sections: ['Friends', 'SEVIS', 'Location and Assistance'], label: 'SEVIS, LOCATION' },
];
const SECTION_COLORS = {
  'Personal Information': '#8ec7e5', Address: '#a6d99a', Passport: '#f2c46d', Travel: '#c2a3e5',
  'Previous Travel': '#83cdd4', 'U.S. Contact': '#a5d88b', Relatives: '#f0a5b0',
  'Present Occupation': '#a7b3e8', 'Previous Occupation': '#e5be83', Education: '#82d0ad',
  Additional: '#f49b5b', Security: '#e98978', Friends: '#e6b77d', SEVIS: '#75c7d6',
  'Location and Assistance': '#c6a0e4', 'Прочее': '#b8c2c8',
};
function tabColor(id, sections) {
  return id === 'all' ? '#244b64' : id === 'comments' ? '#426478' : SECTION_COLORS[sections[0]];
}
const SHORT_TAB_LABELS = {
  'passport-contact': 'PASS., US CONTACT',
  'previous-education': 'PREVIOUS W., EDUCATION',
  'additional-security': 'ADD., SECURITY',
  'friends-sevis-location': 'SEVIS, LOCATION',
};
const tabMeasure = document.createElement('span');
tabMeasure.className = 'tab-label-measure';
tabMeasure.setAttribute('aria-hidden', 'true');
document.body.append(tabMeasure);
function layoutSectionTabs() {
  const width = sectionTabsEl.clientWidth;
  const buttons = [...sectionTabsEl.querySelectorAll('.section-tab')];
  if (!width || !buttons.length) return;
  const counts = balancedTabRows(buttons.length, width, width <= 600 ? 105 : 100);
  const oldRows = [...sectionTabsEl.querySelectorAll('.tab-row')];
  if (oldRows.length !== counts.length || oldRows.some((row, i) => row.children.length !== counts[i])) {
    let offset = 0;
    const rows = counts.map(count => {
      const row = document.createElement('div');
      row.className = 'tab-row';
      row.append(...buttons.slice(offset, offset + count));
      offset += count;
      return row;
    });
    sectionTabsEl.replaceChildren(...rows);
  }
  for (const button of buttons) {
    const group = SECTION_TAB_GROUPS.find(item => item.id === button.dataset.tabGroup);
    const style = getComputedStyle(button);
    tabMeasure.style.fontFamily = style.fontFamily;
    tabMeasure.style.fontSize = style.fontSize;
    tabMeasure.style.fontWeight = style.fontWeight;
    tabMeasure.style.fontStyle = style.fontStyle;
    tabMeasure.style.letterSpacing = style.letterSpacing;
    tabMeasure.style.lineHeight = style.lineHeight;
    tabMeasure.style.width = `${Math.max(1, button.clientWidth - parseFloat(style.paddingLeft) - parseFloat(style.paddingRight))}px`;
    tabMeasure.textContent = group.label;
    const fits = tabMeasure.scrollWidth <= tabMeasure.clientWidth
      && tabMeasure.getBoundingClientRect().height <= parseFloat(style.lineHeight) * 2 + 1;
    const label = fits ? group.label : (SHORT_TAB_LABELS[group.id] || group.label);
    if (button.textContent !== label) button.textContent = label;
  }
}
let tabLayoutFrame;
const tabResizeObserver = new ResizeObserver(() => {
  cancelAnimationFrame(tabLayoutFrame);
  tabLayoutFrame = requestAnimationFrame(layoutSectionTabs);
});
tabResizeObserver.observe(sectionTabsEl);
document.fonts?.ready.then(layoutSectionTabs);
function isAdditionalEntry(entry) {
  return /\blanguages?\b|clan or tribe|professional, social, or charitable organization|paramilitary unit|specialized skills or training|served in the military|^Military Service \(\d+\)$|^Charitable Organization \(\d+\)$|^Have you traveled to any countries\/regions within the last five years\??$/i.test(entry.question);
}
const DROP_PATTERNS = [/^Application ID/i,/^Online Nonimmigrant Visa Application/i,/^DO NOT BRING THIS TO YOUR INTERVIEW/i,/^Note:/i,/^You have completed data entry/i,/^Before submitting the application/i,/^To navigate to the next section/i,/^Photo Provided/i,/^Upload New Photo/i,/^AIS$/i,/^USV$/i,/^ALL$/i,/^Edit /i,/^Personal, Address, Phone, and Passport Information$/i,/^Travel Information$/i,/^The List of Purposes of Trip to the U\.S\.$/i,/^U\.S\. Contact Information$/i,/^Family Information$/i,/^Work \/ Education \/ Training Information$/i,/^Security and Background Information$/i,/^Student\/Exchange Visa Information$/i,/^Location Information$/i,/^Preparer of Application$/i,/^Additional Point of Contact Information$/i];

function splitMixedLine(line) {
  const prompt = KNOWN_INLINE_QUESTIONS.find(question => {
    const index = line.toLowerCase().indexOf(question.toLowerCase());
    return index >= 0 && index + question.length === line.trimEnd().length;
  });
  if (prompt) {
    const index = line.toLowerCase().indexOf(prompt.toLowerCase());
    const before = line.slice(0, index).trim();
    const answerEnd = before.match(/\b(?:YES|NO)\s*$/i);
    if (answerEnd) return [before.slice(0, answerEnd.index).trim(), answerEnd[0].trim()];
    const departureCity = before.match(/^(Departure City)\s+(.+)$/i);
    if (departureCity) return [departureCity[1], departureCity[2]];
  }
  const locationMatch = LOCATION_QUESTION_PATTERN.exec(line);
  if (locationMatch && locationMatch.index > 0) {
    const before = line.slice(0, locationMatch.index).trim();
    const after = line.slice(locationMatch.index).trim();
    const answerMatch = before.match(/\b(YES|NO)\s*$/i);
    if (answerMatch) {
      return [before.slice(0, answerMatch.index).trim(), answerMatch[0].trim(), after].filter(Boolean);
    }
  }
  const inlineQuestion = KNOWN_INLINE_QUESTIONS.find(question => {
    const index = line.toLowerCase().indexOf(question.toLowerCase());
    return index > 0 && /^\s*(?:YES|NO)\s*$/i.test(line.slice(0, index).trim());
  });
  if (inlineQuestion) {
    const index = line.toLowerCase().indexOf(inlineQuestion.toLowerCase());
    return [line.slice(0, index).trim(), line.slice(index).trim()];
  }
  const knownQuestion = KNOWN_LONG_QUESTIONS.find(question => line.toLowerCase().startsWith(question.toLowerCase()));
  if (knownQuestion && line.length > knownQuestion.length) {
    const tail = line.slice(knownQuestion.length).trim();
    if (tail) return [knownQuestion, ...splitMixedLine(tail)];
  }
  const valueMatch = VALUE_TOKEN.exec(line);
  const questionMatch = QUESTION_WORD.exec(line);
  let cut = -1;
  if (valueMatch && valueMatch.index > 0) cut = valueMatch.index;
  if (questionMatch && questionMatch.index > 0 && (cut < 0 || questionMatch.index < cut)) cut = questionMatch.index;
  if (cut < 0) return [line];
  const head = line.slice(0, cut).trim(); const tail = line.slice(cut).trim();
  return head && tail ? [head, ...splitMixedLine(tail)] : [line];
}
function looksLikeValue(str) {
  return VALUE_LIKE.test(str) || /^\d{1,2}\s+[A-Z]+ \d{4}$/i.test(str) || /^\d{4}$/.test(str)
    || /^\d+$/.test(str) || /^\+?\d[\d\s()-]{5,}$/.test(str) || /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(str)
    || /^https?:\/\//i.test(str) || /^\d+\s+[A-Z()]+$/i.test(str);
}
function looksLikeQuestion(str) {
  return QUESTION_WORD.test(str) || /\?$/.test(str)
    || /^(?:Start Date|Present Employer or School Name|Present Employer or School Address|Specify Other|Name of Institution(?: \(\d+\))?|Monthly Salary in Local Currency(?: \(if employed\))?)$/i.test(str)
    || /^(?:Country\/Authority that Issued Passport\/Travel Document|Issuance Date|Expiration Date|City where issued|Country\/Region where issued|Intended Date of Arrival|Intended Length of Stay in U\.S\.|Date of Arrival in U\.S\.|Date of Departure from U\.S\.|Arrival City|Departure City)$/i.test(str)
    || /^(?:Phone Number|Telephone Number|Email Address|Social Media Identifier) \(\d+\)$/i.test(str)
    || /^(?:(?:Additional|Other) (?:Phone Number|Email Address|Social Media Platform|Social Media Handle)(?: \(\d+\))?|Mailing Address|Have you used additional (?:phone numbers|email addresses) in the last five years\?)$/i.test(str)
    || /^(?:Street Address|Home Address|Mailing Address) \(Line [12]\)$/i.test(str)
    || /^Date of Attendance (?:From|To)$/i.test(str)
    || /^Date of Marriage(?: Ended)?$/i.test(str)
    || /^Employment Date (?:From|To)$/i.test(str)
    || /^Date of Service (?:From|To)$/i.test(str)
    || /^Date of Birth$/i.test(str)
    || /^Former Spouse's Name \(\d+\)$/i.test(str)
    || /^Passport Number(?: \(\d+\))?$/i.test(str)
    || /^Other Country\/Region of Origin \(Nationality\)(?: \(\d+\))?$/i.test(str)
    || /^(?:Other Persons Traveling with You|Persons Traveling with You|Name of Organization \(\d+\)|U\.S\. Social Security Number|U\.S\. Taxpayer ID Number|Primary Phone Number|Secondary Phone Number|Work Phone Number|Sex|Marital Status|Passport Book Number|Passport\/Travel Document Type|Passport\/Travel Document Number|Person\/Entity Paying for Your Trip|Name of Person Paying for Your Trip|Purpose of Trip to the U\.S\. \(1\)|Specify|Contact Person Name in the U\.S\.|Organization Name in the U\.S\.|Primary Occupation|Have you ever been in the U\.S\.\?|Have you attended any educational institutions at a secondary level or above\?|Name \(\d+\)|Employer Name \(\d+\)|Job Title|Supervisor|Briefly describe your duties|SEVIS ID|Name of School|Course of Study|Street Address|Employer Address|City|State\/Province|Postal Zone\/(?:ZIP|Zip) Code|Country\/Region|Current Location|Telephone Number|Phone Number|Email Address|Relationship to You|Preparer|Father|Mother|Explain|Social Media Provider\/Platform \(\d+\)|Social Media Identifier|Spouse's Full Name|Spouse's Date of Birth|Spouse's City of Birth|Spouse's Country\/Region of Birth|Supervisor's Surname|Supervisor's Given Name|Service \(\d+\)|Name of Country\/Region|Branch of Service|Rank\/Position|Military Specialty|Telecode Name Used|Other Names Used|Date of Attendance From \/ Date of Attendance To)$/i.test(str);
}
function looksUnfinished(str) { return /[,;:\-–—]$/.test(str) || /\b(and|or|of|in|on|at|to|for|with|the|a|an|your|their|his|her|its|this|that|any|other|than|as|by|from|is|are|was|were|be|been|being|have|has|had|do|does|did|will|would|can|could|should|may|might|must|not|no)$/i.test(str); }
function isQuestionKey(key) { return QUESTION_WORD.test(key) || /\?/.test(key); }

function parseKeyValue(lines) {
  let applicationId = '';
  for (const line of lines) { const match = line.match(/Application ID\s+([A-Z0-9]{10})/i); if (match) { applicationId = match[1]; break; } }
  // Remove browser print headers before splitting colons in URLs. This also
  // keeps continuation lines of long answers attached across page breaks.
  const contentLines = lines.filter((line, index) => {
    const text = line.trim();
    return !/^(?:Печать|Print)$/iu.test(text)
      && !/^\d{1,2}\.\d{1,2}\.\d{4},\s*\d{1,2}:\d{2}\s+Non[- ]?Immigrant Visa\s*[-–]/i.test(text)
      && !/^https?:\/\/(?:www\.)?ceac\.state\.gov\//i.test(text)
      && !/^\/\/(?:www\.)?ceac\.state\.gov\//i.test(text)
      && !(/^https?$/i.test(text) && /^\/\/(?:www\.)?ceac\.state\.gov\//i.test(lines[index + 1]?.trim() || ''))
      && !/^Application ID\s+[A-Z0-9]{10}/i.test(text);
  });
  const rawTokens = contentLines.flatMap(line => splitMixedLine(line.trim())).map(token => token.trim());
  let sourceSection = '';
  const sourceSections = rawTokens.map(token => {
    if (/^Edit\s*Additional\s*Information$/i.test(token)) sourceSection = 'Additional';
    else if (/^Security\s*and\s*Background\s*Information$/i.test(token)) sourceSection = 'Security';
    else if (/^Student\/Exchange\s*Visa\s*Information$/i.test(token)) sourceSection = 'Прочее';
    else if (/^(?:Edit\s*)?Additional\s*Point\s*of\s*Contact\s*Information\s*:?$/i.test(token)) sourceSection = 'Friends';
    else if (/^Edit\s*SEVIS\s*Information$/i.test(token)) sourceSection = 'SEVIS';
    else if (/^Location\s*Information$/i.test(token)) sourceSection = 'Location and Assistance';
    return sourceSection;
  });
  const hiddenEntries = [];
  const recordHidden = (entry, order = entry.order) => {
    const existing = hiddenEntries.find(item => item.question.trim().toLowerCase() === entry.question.trim().toLowerCase());
    if (existing) { if (!existing.answer && entry.answer) existing.answer = entry.answer; return; }
    hiddenEntries.push({ question: entry.question, answer: entry.answer || '', comment: '', order, sourceSection: entry.sourceSection || sourceSections[order] || '' });
  };
  const hiddenLabels = /^(?:Provide a List of Languages You Speak|Additional Point of Contact Information)\s*:?$/i;
  rawTokens.forEach((token, index) => {
    if (!hiddenLabels.test(token)) return;
    const adjacentAnswer = [rawTokens[index - 1], rawTokens[index + 1]].find(value => /^(?:YES|NO|DOES NOT APPLY|—|-|–)$/i.test(value || '')) || '';
    recordHidden({ question: token.replace(/\s*:\s*$/, ''), answer: adjacentAnswer, sourceSection: sourceSections[index] }, index);
  });
  const cleaned = rawTokens.map((text, order) => ({ text, order, sourceSection: sourceSections[order] })).filter(({ text }) => text && text !== '—' && !INLINE_INSTRUCTIONS.has(text.replace(/\s*:\s*$/, '').toLowerCase()) && !DROP_PATTERNS.some(re => re.test(text)));
  const entries = []; let last = null;
  for (const token of cleaned) {
    const raw = token.text;
    const order = token.order;
    // A colon inside a duties paragraph can follow a PDF line break.
    // Keep that text in the answer instead of treating it as a field label.
    if (last && /^(?:Briefly\s+)?Describe (?:your )?Duties$/i.test(last.question)
        && last.answer && /^[^:]*[).]\s*SPECIALTY\s*:/i.test(raw)) {
      last.answer += ' ' + raw;
      continue;
    }
    let match = raw.match(/^(.+?)\s*:\s*(.*)$/) || raw.match(/^(.+?)\s*\?\s+(.+)$/);
    if (match) { last = { question: match[1].trim(), answer: match[2].trim(), comment: '', order, sourceSection: token.sourceSection }; entries.push(last); continue; }
    if (!entries.length) continue;
    if (looksLikeValue(raw)) { if (last && !last.answer) last.answer = raw; continue; }
    if (/\?$/.test(raw) && last && !last.answer && isQuestionKey(last.question)) { last.question += ' ' + raw; continue; }
    if (looksLikeQuestion(raw)) { last = { question: raw, answer: '', comment: '', order, sourceSection: token.sourceSection }; entries.push(last); continue; }
    if (last && !last.answer) { if (isQuestionKey(last.question) || looksUnfinished(last.question) || /^[a-zа-я]/.test(raw)) last.question += ' ' + raw; else last.answer = raw; }
    else if (last && last.answer) last.answer += ' ' + raw;
  }
  const svsSource = entries.map(entry => ({ ...entry }));
  const groupedSequences = [
    {
      fields: ['Have you ever been issued a U.S. Visa?', 'Date Last Visa was Issued', 'Visa Number'],
      title: 'Have you ever been issued a U.S. Visa?',
      answerSeparator: '; ',
    },
    {
      fields: ['Passport/Travel Document Type', 'Passport/Travel Document Number'],
      title: 'Passport/Travel Document Type / Passport/Travel Document Number',
      answerSeparator: ', ',
    },
    {
      fields: ['Person/Entity Paying for Your Trip', 'Name of Person Paying for Your Trip'],
      title: 'Trip Paid By',
      answerSeparator: ', ',
    },
    {
      fields: ['Primary Phone Number', 'Secondary Phone Number', 'Work Phone Number'],
      title: 'Primary / Secondary / Work Phone Number',
      answerSeparator: ' / ',
    },
    {
      fields: ['U.S. Social Security Number', 'U.S. Taxpayer ID Number'],
      title: 'U.S. Social Security Number / U.S. Taxpayer ID Number',
      answerSeparator: ' / ',
    },
    {
      fields: ['Sex', 'Marital Status'],
      title: 'Sex / Marital Status',
      answerSeparator: ', ',
    },
    {
      fields: ['Issuance Date', 'Expiration Date'],
      title: 'Issuance Date / Expiration Date',
      answerSeparator: ' — ',
    },
    {
      fields: ['Purpose of Trip to the U.S. (1)', 'Specify'],
      title: 'Purpose of Trip to the U.S. (1) / Specify',
      answerSeparator: ' / ',
    },
    {
      fields: ['Intended Date of Arrival', 'Intended Length of Stay in U.S.'],
      title: 'Intended Date of Arrival / Intended Length of Stay in U.S.',
      answerSeparator: ', ',
    },
    {
      fields: ['Name of School', 'Course of Study'],
      title: 'School Name and Major 1',
      omitNotApplicable: true,
    },
    {
      fields: ['Telephone Number', 'Email Address'],
      title: 'Telephone Number / Email Address',
      omitNotApplicable: true,
      preserveNotApplicableFields: ['Email Address'],
    },
    {
      fields: ['Phone Number', 'Email Address'],
      title: 'Phone Number / Email Address',
      omitNotApplicable: true,
      preserveNotApplicableFields: ['Email Address'],
    },
    {
      fields: ["Preparer's Surnames", "Preparer's Given Names", 'Organization Name'],
      title: 'Preparer',
      omitNotApplicable: true,
    },
    {
      fields: ['Did anyone assist you in filling out this application?', 'Preparer', 'Street Address', 'Relationship to You'],
      title: 'Did anyone assist you in filling out this application? / Preparer / Street Address / Relationship to You',
      answerGroups: [[0], [1, 2, 3]],
      answerSeparator: '; ',
      omitNotApplicable: true,
    },
    {
      fields: ['City of Birth', 'State/Province', 'Country/Region of Birth'],
      title: 'Place of Birth',
    },
    {
      fields: ['City of Birth', 'Country/Region of Birth'],
      title: 'Place of Birth',
    },
    {
      fields: ['City where issued', 'Country/Region where issued'],
      title: 'Place of Issue',
    },
    {
      fields: ['Date of Attendance From', 'Date of Attendance To'],
      title: 'Date of Attendance From / Date of Attendance To',
      answerSeparator: ' — ',
    },
    {
      fields: ['Date of Marriage', 'Date Marriage Ended'],
      title: 'Date of Marriage / Date Marriage Ended',
      answerSeparator: ' — ',
    },
    {
      fields: ['Employment Date From', 'Employment Date To'],
      title: 'Employment Date From / Employment Date To',
      answerSeparator: ' — ',
    },
    {
      fields: ['Date of Arrival in U.S.', 'Arrival City', 'Date of Departure from U.S.', 'Departure City'],
      title: 'Date of Arrival in U.S. / Arrival City / Date of Departure from U.S. / Departure City',
      answerGroups: [[0, 1], [2, 3]],
      answerSeparator: ' — ',
    },
    {
      fields: ['Contact Person Name in the U.S.', 'Organization Name in the U.S.'],
      title: 'Contact Person Name in the U.S. / Organization Name in the U.S.',
      omitUnknown: true,
    },
    {
      fields: ['Address of Institution', 'City', 'State/Province', 'Postal Zone/ZIP Code', 'Country/Region'],
      title: 'Address of Institution',
    },
    {
      fields: ['Present Employer or School Address', 'City', 'State/Province', 'Postal Zone/Zip Code', 'Country/Region'],
      title: 'Present Employer or School Address',
    },
    {
      fields: ['Home Address (Line 1)', 'Home Address (Line 2)', 'City', 'State/Province', 'Postal Zone/ZIP Code', 'Country/Region'],
      title: 'Home Address',
    },
    {
      fields: ['Mailing Address (Line 1)', 'Mailing Address (Line 2)', 'City', 'State/Province', 'Postal Zone/ZIP Code', 'Country/Region'],
      title: 'Mailing Address',
    },
    {
      fields: ['Home Address', 'City', 'State/Province', 'Postal Zone/ZIP Code', 'Country/Region'],
      title: 'Home Address',
    },
    {
      fields: ['Mailing Address', 'City', 'State/Province', 'Postal Zone/ZIP Code', 'Country/Region'],
      title: 'Mailing Address',
    },
    {
      fields: ['Street Address', 'City', 'State/Province', 'Postal Zone/ZIP Code', 'Country/Region'],
      title: 'Street Address',
    },
    {
      fields: ['Employer Address', 'City', 'State/Province', 'Postal Zone/Zip Code', 'Country/Region'],
      title: 'Employer Address',
    },
    {
      fields: ["Mother's Surnames", "Mother's Given Names"],
      title: 'Mother',
    },
    {
      fields: ["Spouse's Surnames", "Spouse's Given Names"],
      title: 'Spouse',
    },
    {
      fields: ["Spouse's Full Name", "Spouse's Date of Birth"],
      title: 'Spouse',
      answerSeparator: ', ',
    },
    {
      fields: ["Spouse's City of Birth", "Spouse's Country/Region of Birth"],
      title: "Spouse's Place of Birth",
    },
    {
      fields: ["Supervisor's Surname", "Supervisor's Given Name"],
      title: 'Supervisor',
    },
    {
      fields: ["Father's Surnames", "Father's Given Names"],
      title: 'Father',
    },
    {
      fields: ['Father', "Father's Date of Birth"],
      title: 'Father',
      answerSeparator: '; ',
    },
    {
      fields: ['Mother', "Mother's Date of Birth"],
      title: 'Mother',
      answerSeparator: '; ',
    },
    {
      fields: ['Spouse', "Spouse's Date of Birth"],
      title: 'Spouse',
      answerSeparator: ', ',
    },
  ];
  for (const { fields, title, omitUnknown, omitNotApplicable, preserveNotApplicableFields = [], answerSeparator = ', ', answerGroups } of groupedSequences) {
    for (let i = 0; i <= entries.length - fields.length; i++) {
      const sequence = entries.slice(i, i + fields.length);
      if (!fields.every((field, offset) => sequence[offset].question.toLowerCase() === field.toLowerCase())) continue;
      const values = sequence.map(({ answer: value, question }) => {
        const keepNotApplicable = preserveNotApplicableFields.some(field => field.toLowerCase() === question.trim().toLowerCase());
        return value && !(omitUnknown && /^DO NOT KNOW$/i.test(value.trim()))
          && !(omitNotApplicable && !keepNotApplicable && /^DOES NOT APPLY$/i.test(value.trim())) ? value : '';
      });
      const answer = answerGroups
        ? answerGroups.map(group => group.map(index => values[index]).filter(Boolean).join(', ')).filter(Boolean).join(answerSeparator)
        : values.filter(Boolean).join(answerSeparator);
      entries.splice(i, fields.length, { question: title, answer, comment: '', order: sequence[0].order, sourceSection: sequence[0].sourceSection });
    }
  }
  for (let i = 0; i < entries.length - 1; i++) {
    if (/^SEVIS ID$/i.test(entries[i].question) && /^School Name and Major 1$/i.test(entries[i + 1]?.question || '')
      && /^Street Address$/i.test(entries[i + 2]?.question || '')) entries[i + 2].question = 'School Address';
  }
  const mainSocialCount = entries.filter(entry => /^Social Media Provider\/Platform(?: \(\d+\))?$/i.test(entry.question)).length;
  for (let i = 0; i < entries.length; i++) {
    const main = entries[i].question.match(/^Social Media Provider\/Platform(?: \((\d+)\))?$/i);
    const additional = entries[i].question.match(/^(?:Additional|Other) Social Media Platform(?: \((\d+)\))?$/i);
    if (!main && !additional) continue;
    const index = (main || additional)[1] || '';
    const next = entries[i + 1];
    const handle = next?.question.match(/^(?:Social Media Identifier|(?:Additional|Other) Social Media Handle)(?: \((\d+)\))?$/i);
    const paired = handle && (!index || !handle[1] || index === handle[1]);
    const identifier = paired ? next.answer : '';
    Object.assign(entries[i], socialDisplay(entries[i].answer, identifier, {
      additional: Boolean(additional), index, noMainNetworks: mainSocialCount === 1,
    }));
    entries[i].socialMedia = true;
    entries[i].socialAdditional = Boolean(additional);
    entries[i].socialIdentifier = identifier;
    if (paired) entries.splice(i + 1, 1);
  }
  if (!mainSocialCount) {
    const noSocial = entries.find(entry => /^Do you have a social media presence\??$/i.test(entry.question) && /^NO$/i.test(entry.answer.trim()));
    if (noSocial) Object.assign(noSocial, { question: 'Social Media', answer: 'NONE', socialMedia: true });
  }
  for (let i = 0; i < entries.length - 1; i++) {
    if (/^Explain$/i.test(entries[i + 1].question)) {
      entries[i].question += ' / Explain';
      entries[i].answer = [entries[i].answer, entries[i + 1].answer].filter(Boolean).join(/^YES$/i.test(entries[i].answer.trim()) ? '; ' : ', ');
      entries.splice(i + 1, 1);
    }
  }
  for (let i = 0; i < entries.length; i++) {
    const serviceMatch = entries[i].question.match(/^Service \((\d+)\)$/i);
    if (!serviceMatch) continue;
    const serviceFields = ['Name of Country/Region', 'Branch of Service', 'Rank/Position', 'Military Specialty', 'Date of Service From', 'Date of Service To'];
    const serviceRows = entries.slice(i + 1, i + 1 + serviceFields.length);
    if (!serviceFields.every((field, offset) => serviceRows[offset]?.question.toLowerCase() === field.toLowerCase())) continue;
    const values = serviceRows.map(row => row.answer.trim());
    const details = values.slice(0, 4).filter(Boolean).join('; ');
    const dates = values.slice(4).filter(Boolean).join(' — ');
    entries[i].answer = [details, dates].filter(Boolean).join('; ');
    entries[i].question = `Military Service (${serviceMatch[1]})`;
    for (let offset = 0; offset < serviceFields.length; offset++) entries.splice(i + 1, 1);
  }
  for (let i = 0; i < entries.length - 1; i++) {
    const person = entries[i];
    const birth = entries[i + 1];
    if (/^Former Spouse's Name \(\d+\)$/i.test(person.question) && /^Date of Birth$/i.test(birth.question)) {
      person.answer = [person.answer, birth.answer].filter(Boolean).join('; ');
      entries.splice(i + 1, 1);
    }
  }
  const repeatedQuestions = [
    [/^Location\s*\(\d+\)$/i, 'Location'],
    [/^Language\s+Name\s*\(\d+\)$/i, 'Language Name'],
    [/^Country\/Region\s*\(\d+\)$/i, 'Country/Region'],
  ];
  for (const [pattern, title] of repeatedQuestions) {
    for (let i = 0; i < entries.length;) {
      if (!pattern.test(entries[i].question)) { i++; continue; }
      const start = i;
      while (i < entries.length && pattern.test(entries[i].question)) i++;
      const matches = entries.slice(start, i);
      entries.splice(start, matches.length, {
        question: `${title} (${matches.length})`,
        answer: matches.map(({ answer }) => answer).filter(Boolean).join('; '),
        comment: '',
        order: matches[0].order,
        sourceSection: matches[0].sourceSection,
      });
      i = start + 1;
    }
  }
  for (let i = 0; i < entries.length; i++) {
    if (!/^Did anyone assist you in filling out this application\??$/i.test(entries[i].question)) continue;
    const windowEnd = Math.min(entries.length, i + 12);
    const indices = [i];
    const findField = pattern => {
      for (let j = i + 1; j < windowEnd; j++) {
        if (entries[j].sourceSection !== entries[i].sourceSection) break;
        if (!indices.includes(j) && pattern.test(entries[j].question)) return j;
      }
      return -1;
    };
    const preparerIndex = findField(/^Preparer$/i);
    const addressIndex = findField(/^(?:Street Address|Address)$/i);
    const relationshipIndex = findField(/^Relationship to You$/i);
    if ([preparerIndex, addressIndex, relationshipIndex].some(index => index < 0)) continue;
    indices.push(preparerIndex, addressIndex, relationshipIndex);
    const details = indices.slice(1).map(index => entries[index].answer.trim())
      .filter(value => value && !/^(?:DOES NOT APPLY|DO NOT KNOW)$/i.test(value));
    entries[i].question = 'Did anyone assist you in filling out this application? / Preparer / Street Address / Relationship to You';
    entries[i].answer = [entries[i].answer.trim(), details.join(', ')].filter(Boolean).join('; ');
    for (const index of indices.slice(1).sort((a, b) => b - a)) entries.splice(index, 1);
  }
  for (let i = 0; i < entries.length; i++) {
    if (/^Did anyone assist you in filling out this application\?/i.test(entries[i].question)) {
      entries[i].answer = entries[i].answer.replace(/^YES\s*;\s*/i, '');
    }
  }
  const otherTravelers = entries.find(entry => /^Other Persons Traveling with You$/i.test(entry.question));
  if (/^YES$/i.test(String(otherTravelers?.answer || '').trim())) {
    const personsField = entries.find(entry => /^Persons Traveling with You$/i.test(entry.question));
    if (personsField) personsField.answer ||= '—';
    for (let i = 0; i < entries.length; i++) {
      const person = entries[i];
      const match = person.question.match(/^Name\s*\((\d+)\)$/i);
      if (!match || person.sourceSection === 'Friends' || personsField && person.order < personsField.order) continue;
      person.question = `Person Traveling with You (${match[1]})`;
      person.answer = person.answer.replace(/\s*,\s*/gu, ', ').trim();
      const relationship = entries[i + 1];
      if (/^Relationship to You$/i.test(relationship?.question || '')) {
        const relation = String(relationship.answer || '').trim();
        if (relation) person.answer = [person.answer, relation].filter(Boolean).join(' / ');
        entries.splice(i + 1, 1);
      }
    }
  }
  const organizationQuestion = entries.find(entry => /^Have you belonged to, contributed to, or worked for any professional, social, or charitable organization\?$/i.test(entry.question));
  if (/^YES$/i.test(String(organizationQuestion?.answer || '').trim())) {
    for (const entry of entries) {
      const match = entry.question.match(/^Name of Organization \((\d+)\)$/i);
      if (match && entry.order > organizationQuestion.order
        && (!organizationQuestion.sourceSection || entry.sourceSection === organizationQuestion.sourceSection)) {
        entry.question = `Charitable Organization (${match[1]})`;
      }
    }
  }
  for (let i = 0; i < entries.length; i++) {
    const friend = entries[i];
    const match = friend.question.match(/^Name\s*\((\d+)\)$/i);
    if (!match || friend.sourceSection !== 'Friends') continue;
    let addressIndex = -1;
    let contactIndex = -1;
    for (let j = i + 1; j < Math.min(entries.length, i + 7); j++) {
      if (entries[j].sourceSection !== friend.sourceSection) break;
      if (/^(?:Name\s*\(\d+\)|SEVIS Information|SEVIS ID)$/i.test(entries[j].question)) break;
      if (addressIndex < 0 && /^Street Address$/i.test(entries[j].question)) addressIndex = j;
      if (contactIndex < 0 && /^(?:Telephone Number|Phone Number) \/ Email Address$/i.test(entries[j].question)) contactIndex = j;
    }
    friend.question = `Friend's Name (${match[1]})`;
    if (addressIndex >= 0) entries[addressIndex].question = `Friend's Address (${match[1]})`;
    if (contactIndex >= 0) entries[contactIndex].question = `Friend's Contacts (${match[1]})`;
  }
  for (let i = entries.length - 1; i >= 0; i--) {
    const entry = entries[i];
    const answer = entry.answer.trim();
    const shouldHide = (SECURITY_QUESTION_PATTERN.test(entry.question) && !/^YES(?:\s*;|$)/i.test(answer))
      || (/^Persons Traveling with You$/i.test(entry.question) && /^YES$/i.test(String(otherTravelers?.answer || '').trim()))
      || (/^Have you belonged to, contributed to, or worked for any professional, social, or charitable organization\?$/i.test(entry.question)
        && /^YES$/i.test(String(organizationQuestion?.answer || '').trim()))
      || (/^Do you belong to a clan or tribe\??$/i.test(entry.question) && /^NO$/i.test(answer))
      || (/^Have you traveled to any countries\/regions within the last five years\??$/i.test(entry.question) && /^YES$/i.test(answer))
      || (/^Other Names Used$/i.test(entry.question) && /^YES$/i.test(answer))
      || /^Telecode Name Used$/i.test(entry.question)
      || /^Have you made specific travel plans\??$/i.test(entry.question)
      || (/^Passport Book Number$/i.test(entry.question) && /^DOES NOT APPLY$/i.test(answer))
      || (/^Additional Point of Contact Information$/i.test(entry.question) && /^(?:—|-|–)?$/.test(answer))
      || (/^Do you have a social media presence\??$/i.test(entry.question) && /^(?:—|-|–)?$/.test(answer))
      || (/^Have you used additional social media platforms in the last five years\??$/i.test(entry.question) && /^NO$/i.test(answer))
      || (/^Have you used additional phone numbers in the last five years\??$/i.test(entry.question) && /^NO$/i.test(answer))
      || (/^Have you used additional email addresses in the last five years\??$/i.test(entry.question) && /^NO$/i.test(answer))
      || (/^Were you previously employed\?$/i.test(entry.question) && /^YES$/i.test(answer))
      || (/^Have you attended any educational institutions at a secondary level or above\?$/i.test(entry.question) && /^YES$/i.test(answer));
    if (shouldHide) {
      recordHidden(entry);
      entries.splice(i, 1);
    }
  }
  if (applicationId) entries.unshift({ question:'DS-160 ID', answer:applicationId, comment:'', order:-1 });
  entries.sort((a, b) => (a.order ?? Number.MAX_SAFE_INTEGER) - (b.order ?? Number.MAX_SAFE_INTEGER));
  entries.hiddenEntries = hiddenEntries;
  entries.addressSource = svsSource;
  const findSvs = pattern => svsSource.find(entry => pattern.test(entry.question));
  const purpose = svsSource.findIndex(entry => /^Purpose of Trip to the U\.S\. \(1\)$/i.test(entry.question));
  const specify = purpose >= 0 && /^Specify$/i.test(svsSource[purpose + 1]?.question || '') ? svsSource[purpose + 1] : null;
  const homeOrder = svsSource.find(entry => /^Home Address(?: \(Line 1\))?$/i.test(entry.question))?.order;
  const passportOrder = svsSource.find(entry => /^Passport\/Travel Document Type$/i.test(entry.question))?.order ?? Infinity;
  const email = svsSource.find(entry => /^Email Address$/i.test(entry.question) && homeOrder != null && entry.order > homeOrder && entry.order < passportOrder);
  const nameParts = String(findSvs(/^Name Provided$/i)?.answer || '').split(',').map(part => part.trim());
  const birthCountry = String(findSvs(/^Country\/Region of Birth$/i)?.answer || '').split(',').map(part => part.trim()).filter(Boolean).at(-1);
  entries.svsEntries = [
    ['SEVIS ID', findSvs(/^SEVIS ID$/i)?.answer],
    ['Specify', specify?.answer],
    ['Last Name', nameParts[0]],
    ['Given Name', nameParts.slice(1).join(', ')],
    ['Date of Birth', findSvs(/^Date of Birth$/i)?.answer],
    ['Email Address', email?.answer],
    ['Country of Citizenship', findSvs(/^Country\/Region of Origin \(Nationality\)$/i)?.answer],
    ['Country of Birth', birthCountry],
    ...svsAddressFields(svsSource),
  ];
  return entries;
}

async function extractText(file, onProgress = null) {
  const pdf = await pdfjsLib.getDocument({ data: await file.arrayBuffer() }).promise;
  const lines = [];
  for (let pageNo = 1; pageNo <= pdf.numPages; pageNo++) {
    const items = (await pdf.getPage(pageNo)).getTextContent ? (await (await pdf.getPage(pageNo)).getTextContent()).items : [];
    let line = '', lastY = null;
    for (const item of items) { const y = item.transform[5]; if (lastY !== null && Math.abs(y-lastY)>1) { if (line.trim()) lines.push(line.trim()); line=''; } line += item.str; lastY=y; }
    if (line.trim()) lines.push(line.trim());
    onProgress?.(pageNo / pdf.numPages);
  }
  return lines;
}
function assignSections(entries) {
  let section = 'Прочее';
  let educationComplete = false;
  let inPassportBlock = false;
  return entries.map(entry => {
    const question = entry.question.trim();
    let assignedSection = section;
    if (entry.sourceSection) {
      section = entry.sourceSection;
      assignedSection = section;
    }
    if (/^Passport\/Travel Document Type(?: \/ Passport\/Travel Document Number)?$/i.test(question)) {
      section = 'Passport';
      inPassportBlock = true;
      assignedSection = section;
    } else if (/^Purpose of Trip to the U\.S\. \(1\) \/ Specify$/i.test(question)) {
      section = 'Travel';
      inPassportBlock = false;
      assignedSection = section;
    } else if (inPassportBlock) {
      section = 'Passport';
      assignedSection = section;
    } else {
      if (/^(?:Name Provided|Full Name in Native Alphabet|Other Names Used|Telecode Name Used|Sex \/ Marital Status|U\.S\. Social Security Number \/ U\.S\. Taxpayer ID Number)$/i.test(question)) section = 'Personal Information';
      else if (/^Home Address$/i.test(question)) section = 'Address';
      else if (/^Have you ever been in the U\.S\.\?$/i.test(question)) section = 'Previous Travel';
      else if (/^Contact Person Name in the U\.S\. \/ Organization Name in the U\.S\.$/i.test(question)) section = 'U.S. Contact';
      else if (/^Father$/i.test(question)) section = 'Relatives';
      else if (/^Primary Occupation$/i.test(question)) section = 'Present Occupation';
      else if (/^Were you previously employed\?$/i.test(question)) section = 'Previous Occupation';
      else if (/^Have you attended any educational institutions at a secondary level or above\?$/i.test(question)) section = 'Education';
      else if (/^Have you traveled to any countries\/regions within the last five years\??$/i.test(question)) section = 'Additional';
      else if (/^(?:SEVIS ID|SEVIS Information)$/i.test(question)) section = 'SEVIS';
      else if (/^Current Location$/i.test(question) || /^Did anyone assist you in filling out this application\?/i.test(question)) section = 'Location and Assistance';
      else if (/^(?:Name \(\d+\)|Friend \d+)$/i.test(question) && educationComplete && entry.sourceSection === 'Friends') section = 'Friends';
      else if (/^Employer Name \(\d+\)$/i.test(question)) section = 'Previous Occupation';
      else if (isAdditionalEntry(entry)) assignedSection = 'Additional';
      else if (SECURITY_QUESTION_PATTERN.test(question)) section = 'Security';
      assignedSection = isAdditionalEntry(entry) ? 'Additional' : section;
    }
    if (!inPassportBlock && /^U\.S\. Social Security Number \/ U\.S\. Taxpayer ID Number$/i.test(question)) section = assignedSection = 'Personal Information';
    if (section === 'Education' && /^Date of Attendance From \/ Date of Attendance To$/i.test(question)) educationComplete = true;
    return { ...entry, section: assignedSection };
  });
}

function sectionForHiddenEntry(entry) {
  const question = entry.question.trim();
  if (/^Have you belonged to, contributed to, or worked for any professional, social, or charitable organization\?$/i.test(question)) return 'Additional';
  if (entry.sourceSection) return entry.sourceSection;
  if (isAdditionalEntry(entry)) return 'Additional';
  if (/^Additional Point of Contact Information\s*:?$/i.test(question)) return 'Прочее';
  if (/^Passport Book Number$/i.test(question)) return 'Passport';
  if (/^Have you made specific travel plans\??$/i.test(question)) return 'Travel';
  if (/^Were you previously employed\?$/i.test(question)) return 'Previous Occupation';
  if (SECURITY_QUESTION_PATTERN.test(question)) return 'Security';
  return '';
}

let renderGeneration = 0;
function render(entries, hiddenEntries = [], addressSource = []) {
  const generation = ++renderGeneration;
  rowsEl.replaceChildren();
  const sectionOrder = [
    ['Personal Information', 'PERSONAL'], ['Address', 'ADDRESS'], ['Passport', 'PASSPORT'],
    ['Travel', 'TRAVEL'], ['Previous Travel', 'USA'], ['U.S. Contact', 'CONTACT'],
    ['Relatives', 'RELATIVES'], ['Present Occupation', 'PRESENT'], ['Previous Occupation', 'PREVIOUS'],
    ['Education', 'EDUCATION'], ['Additional', 'ADDITIONAL'], ['Security', 'SECURITY'], ['Friends', 'FRIENDS'],
    ['SEVIS', 'SEVIS'], ['Location and Assistance', 'LOCATION'], ['Прочее', 'ПРОЧЕЕ'],
  ];
  const allEntries = [
    ...entries.map(entry => ({ ...entry, hiddenField: false })),
    ...hiddenEntries
      .filter(hidden => !entries.some(entry => entry.order === hidden.order
        && entry.question.trim().toLowerCase() === hidden.question.trim().toLowerCase()))
      .map(entry => ({ ...entry, hiddenField: true })),
  ].sort((a, b) => (a.order ?? Number.MAX_SAFE_INTEGER) - (b.order ?? Number.MAX_SAFE_INTEGER));
  const assignedEntries = assignSections(allEntries).map(entry => ({
    ...entry,
    section: entry.hiddenField ? (sectionForHiddenEntry(entry) || entry.section) : entry.section,
  }));
  mainI20Entries = assignedEntries;
  mainI20Source = addressSource;
  const birthPlaceEntry = addPersonalComments(assignedEntries);
  addFamilyBirthDateChecks(assignedEntries);
  addCareerFamilyChecks(assignedEntries, addressSource);
  addNameOrderComments(assignedEntries);
  addRussianLanguageCheck(assignedEntries, addressSource);
  addLanguageSpellingChecks(assignedEntries);
  addContactChecks(assignedEntries, addressSource);
  addSchoolContactCheck(assignedEntries, addressSource);
  addServiceChecks(assignedEntries, addressSource);
  addRefusalTravelCheck(assignedEntries, addressSource);
  addVisitedCountryChecks(assignedEntries);
  addPlaceholderComments(assignedEntries, addressSource);
  addSocialLengthChecks(assignedEntries);
  addFriendsChecks(assignedEntries, addressSource);
  addPositiveAnswerChecks(assignedEntries);
  const cross = crossFormComments(assignedEntries, addressSource, batchItems.map(item => item.parsed?.addressSource).filter(Boolean));
  for (const [entry, messages] of cross) {
    entry.comment = [entry.comment, ...messages].filter(Boolean).join('\n');
  }
  addAddressComments(assignedEntries, addressSource);
  addExtendedAddressChecks(assignedEntries, addressSource);
  addResidenceLocationChecks(assignedEntries, addressSource);
  const addresses = collectGeographyFields(assignedEntries, addressSource);
  addPassportComments(assignedEntries, addressSource);
  sectionTabsEl.replaceChildren();
  for (const { id, sections, label } of SECTION_TAB_GROUPS) {
    const button = document.createElement('button');
    button.className = `section-tab tab-${id}`;
    button.type = 'button';
    button.setAttribute('role', 'tab');
    button.setAttribute('aria-selected', 'false');
    button.dataset.tabGroup = id;
    button.textContent = label;
    button.title = label;
    button.setAttribute('aria-label', label);
    button.style.setProperty('--tab-color', tabColor(id, sections));
    button.addEventListener('click', () => setActiveSection(id));
    sectionTabsEl.append(button);
  }
  requestAnimationFrame(layoutSectionTabs);
  for (const [section] of sectionOrder) {
    const sectionKey = section === 'Прочее' ? 'other' : section.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
    const heading = document.createElement('div');
    heading.className = `section-heading section-${sectionKey}`;
    heading.setAttribute('role', 'row');
    heading.dataset.section = section;
    const cell = document.createElement('div');
    cell.setAttribute('role', 'cell');
    cell.textContent = sectionDisplayName(section);
    heading.append(cell);
    rowsEl.append(heading);

    for (const entry of assignedEntries.filter(item => item.section === section)) {
      const row = document.createElement('div');
      row.className = `table-row section-${sectionKey}${entry.hiddenField ? ' is-hidden-field' : ''}`;
      row.setAttribute('role', 'row');
      row.dataset.section = section;
      row.dataset.hiddenField = String(entry.hiddenField);
      row.dataset.entryOrder = String(entry.order ?? '');
      row.dataset.entryQuestion = entry.question;
      const isLongAnswer = LONG_COMMENT_QUESTION_PATTERN.test(entry.question)
        && !isShortMarriageExplanation(entry.question, entry.answer);
      row.dataset.longText = String(isLongAnswer);
      row._checkEntry = entry;
      row.hidden = entry.hiddenField;
      row.innerHTML = `<div class="question" role="cell"></div><div class="answer" role="cell"></div><div class="comment" role="cell"></div>`;
      row.children[0].textContent = entry.question;
      const answerText = entry.answer || '—';
      if (isLongAnswer && !/^(?:—|-|–)$/.test(answerText.trim())) {
        const answerBox = document.createElement('span');
        answerBox.className = 'long-comment-answer';
        appendFormattedAnswer(answerBox, answerText);
        row.children[1].append(answerBox);
      } else {
        appendFormattedAnswer(row.children[1], answerText);
      }
      renderCommentCell(row);
      rowsEl.append(row);
    }
  }
  hiddenFieldsVisible = false;
  renderCareerTimeline(careerTimelineEl, addressSource);
  hiddenFieldsToggle.classList.remove('is-active');
  setActiveSection('comments');
  tableControls.hidden = false;
  tableShell.hidden = false; emptyState.hidden = true;
  updateMainI20Comments();
  // The exchange-rate request is made only for an opened form.
  void checkCurrentSalary(assignedEntries, addressSource).then(entry => {
    if (!entry || generation !== renderGeneration) return;
    const row = [...rowsEl.querySelectorAll('.table-row[data-entry-question]')]
      .find(item => item._checkEntry === entry);
    if (row) {
      renderSalaryConversion(row, entry);
      renderCommentCell(row);
      syncCommentCheck(row);
      if (selectedSectionGroup === 'comments') setActiveSection('comments');
      updateMainI20Comments();
    }
  });
  // Only the opened form reaches this queue. Limit concurrent API requests.
  let nextAddress = 0;
  const checkNextAddresses = async () => {
    while (generation === renderGeneration && nextAddress < addresses.length) {
      const address = addresses[nextAddress++];
      const comment = await checkAddressPlace(address.city, address.country, address.region,
        () => recordCheck(address.target, 'Open-Meteo (GeoNames): город и регион'));
      if (generation !== renderGeneration) return;
      const entry = address.target;
      if (comment && !String(entry.comment || '').includes(comment)) entry.comment = [entry.comment, comment].filter(Boolean).join('\n');
      const row = [...rowsEl.querySelectorAll('.table-row[data-entry-question]')]
        .find(item => item.dataset.entryQuestion === entry.question && item.dataset.entryOrder === String(entry.order ?? ''));
      if (row) {
        if (comment) { renderCommentCell(row); updateMainI20Comments(); }
        else syncCommentCheck(row);
      }
    }
  };
  for (let worker = 0; worker < Math.min(3, addresses.length); worker++) void checkNextAddresses();
  if (birthPlaceEntry) {
    checkBirthPlace(birthPlaceEntry).then(() => {
      if (generation !== renderGeneration) return;
      const row = [...rowsEl.querySelectorAll('.table-row[data-entry-question]')]
        .find(item => item.dataset.entryQuestion === birthPlaceEntry.question
          && item.dataset.entryOrder === String(birthPlaceEntry.order ?? ''));
      if (row) {
        renderCommentCell(row);
        updateMainI20Comments();
      }
    });
  }
}

function sectionDisplayName(section) {
  return section === 'Previous Occupation' ? 'Previous Work' : section;
}

let selectedSectionGroup = 'comments';
let hiddenFieldsVisible = false;

function setActiveSection(groupId) {
  const group = SECTION_TAB_GROUPS.find(item => item.id === groupId);
  if (!group) return;
  selectedSectionGroup = groupId;
  careerTimelineEl.hidden = groupId !== 'comments' || careerTimelineEl.dataset.hasItems !== 'true';
  const visibleSections = new Set(group.sections);
  sectionTabsEl.querySelectorAll('[role="tab"]').forEach(button => {
    const active = button.dataset.tabGroup === groupId;
    button.classList.toggle('is-active', active);
    button.setAttribute('aria-selected', String(active));
  });
  const questionRows = [...rowsEl.querySelectorAll('.table-row[data-section]')];
  const sectionsWithVisibleQuestions = new Set(questionRows
    .filter(row => row.dataset.hiddenField !== 'true')
    .map(row => row.dataset.section));
  const commentRows = new Set();
  const commentSections = new Set();
  if (groupId === 'comments') {
    for (const row of questionRows) {
      const hasComment = Boolean(String(row._checkEntry?.comment || '').trim()
        || row.querySelector('.i20-check')?.textContent.trim());
      if (includeInComments(row._checkEntry, { hasComment, longText: Boolean(row.querySelector('.long-comment-answer')) })) {
        commentRows.add(row);
        commentSections.add(row.dataset.section);
      }
    }
  }
  rowsEl.querySelectorAll('[data-section]').forEach(row => {
    const isHeading = row.classList.contains('section-heading');
    if (groupId === 'comments') {
      if (isHeading) { row.hidden = !commentSections.has(row.dataset.section); return; }
      row.children[0].textContent = row.dataset.entryQuestion;
      row.hidden = !commentRows.has(row);
      return;
    }
    if (!isHeading) row.children[0].textContent = row.dataset.entryQuestion;
    const emptyAllSection = groupId === 'all' && isHeading && !hiddenFieldsVisible
      && !sectionsWithVisibleQuestions.has(row.dataset.section);
    row.hidden = !visibleSections.has(row.dataset.section)
      || emptyAllSection
      || (row.dataset.hiddenField === 'true' && !hiddenFieldsVisible);
  });
  hiddenFieldsToggle.classList.toggle('is-active', hiddenFieldsVisible);
  hiddenFieldsToggle.disabled = svsActive || groupId === 'comments';
  hiddenFieldsToggle.setAttribute('aria-pressed', String(hiddenFieldsVisible));
  const toggleLabel = hiddenFieldsVisible ? 'Скрыть скрытые поля' : 'Показать скрытые поля';
  hiddenFieldsToggle.setAttribute('aria-label', toggleLabel);
  hiddenFieldsToggle.title = toggleLabel;
}

hiddenFieldsToggle.addEventListener('click', () => {
  hiddenFieldsVisible = !hiddenFieldsVisible;
  setActiveSection(selectedSectionGroup);
});

function renderSalaryConversion(row, entry) {
  const conversion = entry.salaryConversion;
  if (!conversion) return;
  const cell = row.children[1];
  const amount = document.createElement('span');
  amount.className = 'salary-conversion';
  amount.textContent = entry.answer;
  const number = new Intl.NumberFormat('ru-RU', { maximumFractionDigits: 2 });
  const rateNumber = new Intl.NumberFormat('ru-RU', { maximumFractionDigits: 8 });
  const date = conversion.date ? conversion.date.split('-').reverse().join('.') : '';
  amount.title = `≈ ${number.format(conversion.usd)} USD\nВалюта: ${conversion.currency}\n1 USD = ${rateNumber.format(conversion.rate)} ${conversion.currency}${date ? '\nКурс на ' + date : ''}`;
  cell.replaceChildren(amount);
}

function appendFormattedAnswer(container, answer) {
  const formattingPattern = /\b(?:DOES\s+NOT\s+APPLY|DO\s+NOT\s+KNOW|YES|NO)\b|\b(?:\d{1,2}\s+)?(?:JANUARY|FEBRUARY|MARCH|APRIL|MAY|JUNE|JULY|AUGUST|SEPTEMBER|OCTOBER|NOVEMBER|DECEMBER)\s+\d{4}\b/gi;
  let cursor = 0;
  for (const match of answer.matchAll(formattingPattern)) {
    const token = match[0];
    const isStatus = /^(?:YES|NO|DOES\s+NOT\s+APPLY|DO\s+NOT\s+KNOW)$/i.test(token);
    // A status must occupy a whole answer segment, such as YES; explanation.
    if (isStatus && (!/(?:^|[,;/—–])\s*$/.test(answer.slice(0, match.index))
      || !/^\s*(?:$|[,;/—–])/.test(answer.slice(match.index + token.length)))) continue;
    if (match.index > cursor) container.append(document.createTextNode(answer.slice(cursor, match.index)));
    if (isStatus) {
      const status = token.replace(/\s+/g, ' ').toUpperCase();
      const statusSpan = document.createElement('span');
      statusSpan.className = `answer-status answer-status-${status.toLowerCase().replace(/ /g, '-')}`;
      statusSpan.textContent = token;
      container.append(statusSpan);
    } else {
      const date = document.createElement('strong');
      date.textContent = token;
      container.append(date);
    }
    cursor = match.index + match[0].length;
  }
  if (cursor < answer.length) container.append(document.createTextNode(answer.slice(cursor)));
}

let copyNoticeTimer;
const copyNotice = document.createElement('div');
copyNotice.className = 'copy-notice';
copyNotice.setAttribute('role', 'status');
copyNotice.hidden = true;
document.body.append(copyNotice);

async function copyAnswer(event) {
  const answer = event.target.closest('.copy-value, .answer');
  if (!answer || !event.currentTarget.contains(answer)) return;
  event.preventDefault();
  const value = answer.textContent.trim();
  if (!value) return;
  let copied = false;
  try {
    await navigator.clipboard.writeText(value);
    copied = true;
  } catch {
    const input = document.createElement('textarea');
    input.value = value;
    input.style.position = 'fixed';
    input.style.opacity = '0';
    document.body.append(input);
    input.select();
    try { copied = document.execCommand('copy'); } catch { copied = false; } finally { input.remove(); }
  }
  if (copied) window.getSelection()?.removeAllRanges();
  copyNotice.textContent = copied ? 'Ответ скопирован' : 'Не удалось скопировать ответ';
  copyNotice.hidden = false;
  clearTimeout(copyNoticeTimer);
  copyNoticeTimer = setTimeout(() => { copyNotice.hidden = true; }, 1400);
}

rowsEl.addEventListener('dblclick', copyAnswer);
svsRows.addEventListener('dblclick', copyAnswer);
comparisonTable.addEventListener('dblclick', copyAnswer);

async function load(file, prepared = null, request = null) {
  if (!file || file.type !== 'application/pdf' && !file.name.toLowerCase().endsWith('.pdf')) return;
  try {
    const entries = prepared || parseKeyValue(await extractText(file));
    if (request != null && request !== batchRequest) return;
    const hiddenEntries = entries.hiddenEntries || [];
    const applicationId = entries.find(({ question }) => question === 'DS-160 ID')?.answer || '';
    const visibleEntries = entries.filter(({ question }) => question !== 'DS-160 ID');
    resetI20();
    render(visibleEntries, hiddenEntries, entries.addressSource);
    renderSvs(entries.svsEntries);
    setSvsMode(svsActive);
    loadedPdfFile = file;
    chooseButton.setAttribute('aria-label', 'Файл');
    chooseButton.title = 'Файл';
    if (loadedPdfUrl) URL.revokeObjectURL(loadedPdfUrl);
    loadedPdfUrl = null;
    const name = visibleEntries.find(({ question }) => question.trim().toLowerCase() === 'name provided')?.answer || '';
    applicantName.classList.remove('is-count-summary');
    applicantName.textContent = name;
    applicationIdLabel.textContent = applicationId;
    uploadedFileName.textContent = file.name;
    for (const label of [applicantName, applicationIdLabel, uploadedFileName]) label.title = file.name;
    fileLabel.setAttribute('aria-label', [name, applicationId, file.name].filter(Boolean).join(' · '));
    fileLabel.hidden = false;
    requestAnimationFrame(() => dropzone.classList.add('is-loaded'));
  } catch (error) {
    if (request != null && request !== batchRequest) return;
    console.error(error);
    alert('Не удалось прочитать PDF. Проверьте, что в файле есть текстовый слой.');
  }
}
chooseButton.addEventListener('click', async event => {
  event.stopPropagation();
  if (!window.showOpenFilePicker) { fileInput.click(); return; }
  try {
    const handles = await window.showOpenFilePicker({ multiple: true, types: [{ description: 'PDF', accept: { 'application/pdf': ['.pdf'] } }] });
    const files = await Promise.all(handles.map(handle => handle.getFile()));
    files.forEach((file, index) => fileHandles.set(file, handles[index]));
    await loadMixedFiles(files);
  } catch (error) {
    if (error.name !== 'AbortError') { console.warn(error); fileInput.click(); }
  }
});
openPdfButton.addEventListener('click', () => {
  if (!loadedPdfFile) return;
  if (!loadedPdfUrl) loadedPdfUrl = URL.createObjectURL(loadedPdfFile);
  window.open(loadedPdfUrl, '_blank', 'noopener,noreferrer');
});
openI20Button.addEventListener('click', () => {
  if (loadedI20Url) window.open(loadedI20Url, '_blank', 'noopener,noreferrer');
});
batchToggle.addEventListener('click', () => {
  if (!historyRecords.size && batchItems.length < 2 && !batchItems.some(item => item.i20) && !unmatchedI20.length) return;
  if (compareView) { showBatchList(); return; }
  if (!batchView) showBatchList();
  else {
    const index = activeBatchIndex ?? batchItems.findIndex(item => !item.error);
    if (index >= 0) openBatchItem(index);
  }
});
compareToggle.addEventListener('click', () => {
  if (!batchView || compareToggle.disabled) return;
  if (compareSelecting && compareSelection.size >= 2) {
    openComparison([...compareSelection]);
    return;
  }
  if (compareSelecting && compareSelection.size === 1) {
    comparePrompt.textContent = 'Для сравнения выберите ещё одну анкету.';
    return;
  }
  compareSelecting = !compareSelecting;
  compareSelection.clear();
  syncComparisonSelection();
});
document.addEventListener('keydown', event => {
  if (event.altKey || event.ctrlKey || event.metaKey
      || event.target.closest?.('input, textarea, select, [contenteditable="true"]')) return;
  if (compareView) {
    if (event.key === 'Escape') { event.preventDefault(); showBatchList(); }
    else if (['ArrowLeft', 'ArrowRight'].includes(event.key)) {
      const groups = SECTION_TAB_GROUPS.filter(group => group.id !== 'comments');
      const index = groups.findIndex(group => group.id === compareSection);
      const next = nextTabIndex(index, groups.length, event.key === 'ArrowRight' ? 1 : -1);
      if (next >= 0) { event.preventDefault(); compareSection = groups[next].id; renderComparisonRows(); }
    }
    return;
  }
  if (batchView && compareSelecting && event.key === 'Escape') {
    event.preventDefault();
    compareSelecting = false;
    compareSelection.clear();
    syncComparisonSelection();
    return;
  }
  if (!loadedPdfFile || batchView) return;
  if (event.key === 'Escape' && !batchToggle.disabled) {
    event.preventDefault();
    showBatchList();
    return;
  }
  if (svsActive || !['ArrowLeft', 'ArrowRight'].includes(event.key)) return;
  const index = SECTION_TAB_GROUPS.findIndex(group => group.id === selectedSectionGroup);
  const next = nextTabIndex(index, SECTION_TAB_GROUPS.length, event.key === 'ArrowRight' ? 1 : -1);
  if (next < 0) return;
  event.preventDefault();
  setActiveSection(SECTION_TAB_GROUPS[next].id);
  if (sectionTabsEl.contains(document.activeElement))
    sectionTabsEl.querySelector(`[data-tab-group="${SECTION_TAB_GROUPS[next].id}"]`)?.focus({ preventScroll: true });
});
fileInput.addEventListener('change', () => {
  const files = [...fileInput.files];
  fileInput.value = '';
  loadMixedFiles(files);
});
const hasDraggedFiles = event => Array.from(event.dataTransfer?.types || []).includes('Files')
  || Array.from(event.dataTransfer?.items || []).some(item => item.kind === 'file');
for (const type of ['dragenter', 'dragover']) {
  window.addEventListener(type, event => {
    if (!hasDraggedFiles(event)) return;
    event.preventDefault();
    event.dataTransfer.dropEffect = 'copy';
    dropzone.classList.add('is-over');
  });
}
window.addEventListener('dragleave', event => {
  if (!event.relatedTarget) dropzone.classList.remove('is-over');
});
window.addEventListener('drop', event => {
  if (!hasDraggedFiles(event) && !event.dataTransfer?.files.length) return;
  event.preventDefault();
  dropzone.classList.remove('is-over');
  const files = [...event.dataTransfer.files];
  const handles = [...(event.dataTransfer.items || [])].filter(item => item.kind === 'file')
    .map(item => item.getAsFileSystemHandle ? item.getAsFileSystemHandle().catch(() => null) : Promise.resolve(null));
  void Promise.all(handles).then(values => {
    files.forEach((file, index) => { if (values[index]) fileHandles.set(file, values[index]); });
    return loadMixedFiles(files);
  });
});
window.addEventListener('dragend', () => dropzone.classList.remove('is-over'));
receiveFormFromTab(files => { void loadMixedFiles(files); }, message => alert(message));

historyRefresh.addEventListener('click', async () => {
  historyRefresh.disabled = true;
  try {
    for (const record of historyRecords.values()) {
      const descriptors = [record.ds, record.i20].filter(Boolean);
      let unavailable = false;
      for (const descriptor of descriptors) {
        const item = batchItems.find(entry => entry.historyId === record.id);
        const live = descriptor === record.ds ? item?.file : item?.i20?.file
          || unmatchedI20.find(entry => entry.historyId === record.id || entry.historyId === descriptor.hash)?.file;
        // Refresh never asks for permission. Opening a document can request it once.
        const access = await inspectDocumentAccess(descriptor.handle, live);
        if (access.file) descriptor.name = access.file.name;
        if (access.state === 'missing' || access.state === 'unlinked') unavailable = true;
      }
      record.unavailable = unavailable;
      await saveHistory(record);
    }
    if (batchView) showBatchList();
  } catch (error) { console.warn('Не удалось обновить историю', error); }
  finally { historyRefresh.disabled = false; }
});

historyInitialization = readHistory().then(async records => {
  for (const record of records) {
    const access = await Promise.all([record.ds, record.i20].filter(Boolean).map(file => inspectDocumentAccess(file.handle)));
    record.unavailable = access.some(result => result.state === 'missing' || result.state === 'unlinked');
    historyRecords.set(record.id, record);
  }
  historyReady = true;
  if (records.length && !dropzone.classList.contains('is-loaded') && !workspace.classList.contains('is-processing')) showBatchList();
}).catch(error => console.warn('История недоступна', error));
