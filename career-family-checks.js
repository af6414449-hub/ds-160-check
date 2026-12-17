import { timelineDate } from './career-timeline.js';
import { recordCheck } from './check-record.js';
import { addLinkedComment } from './linked-comments.js';
import { placeholderComment } from './placeholder-checks.js';

const clean = value => String(value || '').trim();
const absent = /^(?:|—|–|-|DOES NOT APPLY|DO NOT KNOW|N\/A)$/i;
const key = value => clean(value).normalize('NFKC').toUpperCase().replace(/[^\p{L}\p{N}]+/gu, ' ').trim();
const words = value => clean(value).match(/[\p{L}\p{N}]+/gu) || [];
const add = (entry, message) => addLinkedComment(entry, null, message);
const fullDate = value => {
  const match = clean(value).match(/\b\d{1,2}\s+[A-Z]+\s+\d{4}\b|\b\d{4}-\d{2}-\d{2}\b/iu);
  const parsed = match && timelineDate(match[0]);
  return parsed && !parsed.monthOnly ? parsed.date : null;
};
const overlaps = (a, b) => a.start && a.end && b.start && b.end
  && a.start.date <= b.end.date && b.start.date <= a.end.date;
const sameDate = (a, b) => a && b && +a.date === +b.date && a.monthOnly === b.monthOnly;

export function addCareerFamilyChecks(entries, source = [], today = new Date()) {
  const ordered = [...entries].sort((a,b) => a.order - b.order);
  const target = row => row && (ordered.find(e => e.order === row.order)
    || ordered.filter(e => e.order <= row.order).at(-1));
  const rows = [...source].sort((a,b) => a.order - b.order);
  const find = (list, pattern) => list.find(row => pattern.test(clean(row.question)));
  const dobRow = find(rows, /^Date of Birth$/i);
  const dob = fullDate(dobRow?.answer);
  const primaryIndex = rows.findIndex(row => /^Primary Occupation$/i.test(row.question));
  if (primaryIndex >= 0) {
    const current = rows.slice(primaryIndex + 1, primaryIndex + 17);
    const stop = current.findIndex(row => /^(?:Were you previously employed|Have you attended any educational institutions)/i.test(row.question));
    if (stop >= 0) current.splice(stop);
    const primary = rows[primaryIndex], occupation = key(primary.answer);
    const specify = find(current, /^Specify Other$/i);
    const employer = find(current, /^Present Employer or School Name$/i);
    const startRow = find(current, /^Start Date$/i), start = timelineDate(startRow?.answer);
    const duties = find(current, /^(?:Briefly Describe (?:your )?Duties|Explain)$/i);
    const isStudy = /^(?:STUDENT|STUDY|STUDYING)$/u.test(occupation);
    const paid = employer && !absent.test(clean(employer.answer)) && !isStudy
      && !/^(?:NOT EMPLOYED|RETIRED|HOMEMAKER|UNEMPLOYED)$/u.test(occupation);
    if (start && dob && paid) {
      recordCheck(target(startRow), 'Возраст начала работы');
      const sixteen = new Date(Date.UTC(dob.getUTCFullYear() + 16, dob.getUTCMonth(), dob.getUTCDate()));
      const ageCertain = !start.monthOnly || start.date.getUTCFullYear() !== sixteen.getUTCFullYear()
        || start.date.getUTCMonth() !== sixteen.getUTCMonth();
      if (ageCertain && start.date < sixteen) addLinkedComment(target(startRow), target(dobRow),
        'Начало работы до 16 лет. Проверьте даты и характер деятельности.',
        'По дате рождения работа началась до 16 лет. Сверьте дату начала работы.');
    }
    if (/^(?:OTHER|NOT EMPLOYED)$/u.test(occupation)) {
      const explanation = occupation === 'OTHER' ? specify : duties || specify;
      recordCheck(target(primary), 'Пояснение к виду деятельности');
      if (!explanation || absent.test(clean(explanation.answer)) || placeholderComment(explanation.question, explanation.answer, { textField: true }))
        add(target(explanation) || target(primary), 'Уточните фактическую деятельность и добавьте содержательное пояснение.');
    }
    const job = occupation === 'OTHER' ? specify : primary;
    if (job && employer && !absent.test(clean(employer.answer))) {
      recordCheck(target(job), 'Должность и работодатель');
      if (key(job.answer) && key(job.answer) === key(employer.answer))
        addLinkedComment(target(job), target(employer), 'Должность совпадает с названием работодателя. Уточните должность.',
          'Название работодателя совпадает с должностью. Сверьте оба поля.');
    }
    if (duties) {
      recordCheck(target(duties), 'Длина описания обязанностей');
      if (words(duties.answer).length < 4) add(target(duties), 'Уточните обязанности, указав фактические задачи.');
    }
    if (start) {
      recordCheck(target(startRow), 'Дата начала относительно текущей даты');
      const now = new Date(Date.UTC(today.getFullYear(), today.getMonth(), today.getDate()));
      if (start.date > now) add(target(startRow), 'Дата начала деятельности в будущем. Сверьте дату.');
    }
  }

  const anchors = rows.map((row, index) => {
    const q = clean(row.question);
    const kind = /^Employer Name(?: \(\d+\))?$/i.test(q) ? 'work'
      : /^Name of Institution(?: \(\d+\))?$/i.test(q) ? 'education' : '';
    return kind ? { row, index, kind } : null;
  }).filter(Boolean);
  const records = anchors.map((anchor, i) => {
    const block = rows.slice(anchor.index + 1, Math.min(anchors[i + 1]?.index ?? rows.length, anchor.index + 18));
    const startRow = find(block, anchor.kind === 'work' ? /^Employment Date From$/i : /^Date of Attendance From$/i);
    const endRow = find(block, anchor.kind === 'work' ? /^Employment Date To$/i : /^Date of Attendance To$/i);
    const address = find(block, anchor.kind === 'work' ? /^Employer Address$/i : /^Address of Institution$/i);
    const addressParts = address ? [address, ...block.slice(block.indexOf(address) + 1)
      .slice(0, 4).filter(row => /^(?:City|State\/Province|Postal Zone\/(?:ZIP|Zip) Code|Country\/Region)$/i.test(row.question))] : [];
    const phone = anchor.kind === 'work' && find(block, /^(?:Telephone|Phone) Number$/i);
    const duties = anchor.kind === 'work' && find(block, /^Briefly Describe (?:your )?Duties$/i);
    return { ...anchor, name: key(anchor.row.answer), address: key(addressParts.map(row => row.answer).join(', ')), phone,
      phoneKey: clean(phone?.answer).replace(/\D/gu, ''), duties, startRow, endRow,
      start: timelineDate(startRow?.answer), end: timelineDate(endRow?.answer) };
  });
  for (const r of records) {
    if (r.start && r.end) {
      recordCheck(target(r.startRow), 'Порядок дат периода');
      const endLatest = r.end.monthOnly
        ? new Date(Date.UTC(r.end.date.getUTCFullYear(), r.end.date.getUTCMonth() + 1, 0)) : r.end.date;
      if (endLatest < r.start.date) addLinkedComment(target(r.startRow), target(r.endRow),
        'Начало периода позже окончания. Сверьте даты.');
    }
    if (r.duties) {
      recordCheck(target(r.duties), 'Длина описания обязанностей');
      if (words(r.duties.answer).length < 4) add(target(r.duties), 'Уточните обязанности, указав фактические задачи.');
    }
  }
  for (let i = 0; i < records.length; i++) for (const b of records.slice(i + 1)) {
    const a = records[i];
    if (a.kind !== b.kind) continue;
    if (a.name && a.name === b.name && a.address && a.address === b.address
      && sameDate(a.start, b.start) && sameDate(a.end, b.end))
      addLinkedComment(target(a.row), target(b.row), 'Название, адрес и период совпадают с другой записью. Проверьте возможный повтор.');
    if (overlaps(a, b) && a.name !== b.name) {
      // Month-only periods must overlap beyond a shared boundary month.
      const left = Math.max(+a.start.date, +b.start.date), right = Math.min(+a.end.date, +b.end.date);
      if (right > left) addLinkedComment(target(a.startRow), target(b.startRow),
        'Периоды пересекаются. Сверьте даты и уточните, были ли занятия одновременными.');
    }
    if (a.kind === 'work' && a.name && b.name && a.name !== b.name && a.phoneKey.length >= 7 && a.phoneKey === b.phoneKey)
      addLinkedComment(target(a.phone), target(b.phone), 'Телефон совпадает с телефоном другого работодателя. Сверьте номера и названия.');
  }
  // A university record without any earlier secondary education merits a gentle prompt.
  const education = records.filter(r => r.kind === 'education' && r.start && r.name);
  if (dob && education.length) {
    const secondary = education.some(r => /\b(?:SCHOOL|COLLEGE|LYCEUM|GYMNASIUM|SECONDARY|HIGH SCHOOL)\b/u.test(r.name));
    const university = education.find(r => /\b(?:UNIVERSITY|INSTITUTE|ACADEMY)\b/u.test(r.name)
      && r.start.date.getUTCFullYear() - dob.getUTCFullYear() >= 17);
    if (!secondary && university) {
      recordCheck(target(university.row), 'История среднего образования');
      add(target(university.row), 'В истории не видно средней школы или колледжа. Уточните, требуется ли добавить предыдущее образование.');
    }
  }

  const father = ordered.find(e => /^Father$/i.test(e.question) && fullDate(e.answer))
    || ordered.find(e => /^Father's Date of Birth$/i.test(e.question));
  const mother = ordered.find(e => /^Mother$/i.test(e.question) && fullDate(e.answer))
    || ordered.find(e => /^Mother's Date of Birth$/i.test(e.question));
  for (const parent of [father, mother]) {
    const parentDob = fullDate(parent?.answer);
    if (!dob || !parentDob) continue;
    recordCheck(parent, 'Возраст родителя при рождении заявителя');
    let age = dob.getUTCFullYear() - parentDob.getUTCFullYear();
    if (dob.getUTCMonth() < parentDob.getUTCMonth() || dob.getUTCMonth() === parentDob.getUTCMonth() && dob.getUTCDate() < parentDob.getUTCDate()) age--;
    if (age < 15 || age > 60) addLinkedComment(parent, target(dobRow),
      'Возраст родителя на дату рождения заявителя выходит за диапазон 15–60 лет. Сверьте даты.',
      'Разница дат рождения с родителем требует проверки. Сверьте даты.');
  }
  const marriage = rows.filter(row => /^Date of Marriage$/i.test(row.question));
  for (const startRow of marriage) {
    const index = rows.indexOf(startRow);
    const endRow = rows.slice(index + 1, index + 4).find(row => /^Date Marriage Ended$/i.test(row.question));
    const start = fullDate(startRow.answer), end = fullDate(endRow?.answer);
    if (start && end) {
      recordCheck(target(startRow), 'Порядок дат брака');
      if (end < start) addLinkedComment(target(startRow), target(endRow), 'Брак закончился раньше даты его заключения. Сверьте даты.');
    }
  }
  const former = ordered.filter(e => /^Former Spouse's Name\s*\(\d+\)$/i.test(e.question));
  for (let i = 0; i < former.length; i++) for (const b of former.slice(i + 1)) {
    const a = former[i], da = fullDate(a.answer), db = fullDate(b.answer);
    if (!da || !db) continue;
    const name = value => key(clean(value).split(';')[0].replace(/\b\d{1,2}\s+[A-Z]+\s+\d{4}\b/iu, ''));
    if (name(a.answer) && name(a.answer) === name(b.answer) && +da === +db)
      addLinkedComment(a, b, 'Имя и дата рождения бывшего супруга повторяются в другой записи. Сверьте данные.');
  }
  const applicant = ordered.find(e => /^Name Provided$/i.test(e.question));
  const spouse = ordered.find(e => /^(?:Spouse|Spouse's Full Name)$/i.test(e.question));
  const surname = value => clean(value).split(',')[0].trim();
  const spouseSurname = surname(spouse?.answer), applicantSurname = surname(applicant?.answer);
  if (spouse && applicant && spouseSurname && key(spouseSurname) === key(applicantSurname) && words(spouseSurname).length === 1) {
    recordCheck(spouse, 'Фамилия супруга и заявителя');
    addLinkedComment(spouse, applicant, 'Фамилия совпадает с фамилией заявителя. Возможно, не указана девичья фамилия супруга. Проверьте по опроснику.',
      'Фамилия совпадает с фамилией супруга. Проверьте, указана ли его девичья фамилия.');
  }

  // Only actual past arrivals, never the intended trip.
  const arrivals = rows.filter(row => /^Date Arrived(?:\s*\(\d+\))?$/i.test(row.question)
    || /^Date of Arrival in U\.S\.$/i.test(row.question) && row.sourceSection === 'Previous Travel')
    .map(row => ({ row, date: fullDate(row.answer) })).filter(item => item.date);
  for (const a of arrivals) {
    if (arrivals.length > 1) recordCheck(target(a.row), 'Повтор даты въезда в США');
    const matches = arrivals.filter(b => b !== a && +b.date === +a.date);
    if (!matches.length) continue;
    for (const b of matches) addLinkedComment(target(a.row), target(b.row),
      'Дата въезда в США повторяется в другой поездке. Сверьте даты поездок.');
  }
}
