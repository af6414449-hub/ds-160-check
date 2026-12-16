const identityFields = ['SEVIS ID', 'SURNAME/PRIMARY NAME', 'GIVEN NAME'];
const birthFields = ['COUNTRY OF BIRTH', 'COUNTRY OF CITIZENSHIP', 'CITY OF BIRTH', 'DATE OF BIRTH'];
const studyFields = ['MAJOR 1', 'EARLIEST ADMISSION DATE', 'START OF CLASSES', 'PROGRAM START/END DATE'];
const principalFields = [
  'SURNAME/PRIMARY NAME', 'GIVEN NAME', 'COUNTRY OF BIRTH', 'DATE OF BIRTH', 'COUNTRY OF CITIZENSHIP', 'SEVIS ID',
];
const primaryLayout = [
  ...identityFields, 'PREFERRED NAME', 'CLASS OF ADMISSION', ...birthFields, 'SCHOOL NAME', 'SCHOOL ADDRESS',
  'SCHOOL OFFICIAL TO CONTACT UPON ARRIVAL', 'SCHOOL CODE AND APPROVAL DATE', ...studyFields,
];
const dependentLayout = [
  ...identityFields, 'CLASS OF ADMISSION', ...birthFields, 'RELATIONSHIP TO STUDENT',
  ...principalFields.map(principalKey), 'SCHOOL NAME', 'SCHOOL CODE AND APPROVAL DATE', ...studyFields,
];
const sharedFields = new Set([
  'SCHOOL NAME', 'SCHOOL ADDRESS', 'SCHOOL OFFICIAL TO CONTACT UPON ARRIVAL', 'SCHOOL CODE AND APPROVAL DATE', ...studyFields,
]);
// Omitted fields still mark the end of the preceding value.
const otherLabels = [
  'PASSPORT NAME', 'ADMISSION NUMBER', 'FORM ISSUE REASON', 'FORM ISSUANCE REASON', 'EDUCATION LEVEL', 'MAJOR 2',
  'PROGRAM ENGLISH PROFICIENCY', 'ENGLISH PROFICIENCY', 'ENGLISH PROFICIENCY NOTES', 'ENGLISH PROFICIENCY NOT REQUIRED',
];
const labels = [...new Set([...primaryLayout, 'RELATIONSHIP TO STUDENT', ...otherLabels])]
  .sort((a, b) => b.length - a.length)
  .map((key) => [key, new RegExp('^' + key.replace(/ /g, '\\s+').replaceAll('/', '\\s*/\\s*')
    + '(?:\\s*:\\s*|\\s+|$)(.*)$', 'i')]);
const multilineLimits = new Map([
  ['SCHOOL NAME', 3], ['SCHOOL ADDRESS', 4], ['SCHOOL OFFICIAL TO CONTACT UPON ARRIVAL', 3],
  ['SCHOOL CODE AND APPROVAL DATE', 2], ['MAJOR 1', 2], ['PROGRAM START/END DATE', 2],
]);
const beginsWithSevis = /^\s*SEVIS\s+ID\s*:/iu;
const studentPrefix = /^(?:(?:F|M)\s*-\s*1\s+)?STUDENT(?:['’]S)?\s+/iu;
const dependentPrefix = /^DEPENDENT(?:['’]S)?\s+/iu;
const classValue = /^([FM])\s*[-–]?\s*([12])$/iu;
const principalHeading = /^(?:(?:INFORMATION ABOUT (?:THE )?)?[FM]\s*-\s*1 STUDENT(?: INFORMATION)?|(?:PRINCIPAL|PRIMARY) STUDENT(?: INFORMATION)?)$/iu;
const sectionHeading = /^(?:(?:DEPENDENT(?:['’]S)?\s+)?(?:SCHOOL INFORMATION|PROGRAM OF STUDY|FINANCIALS|REMARKS)|STUDENT INFORMATION|DEPENDENT INFORMATION|SCHOOL ATTESTATION|STUDENT ATTESTATION)$/iu;
const detailsEnd = /^(?:FINANCIALS\b|ESTIMATED AVERAGE COSTS\b|STUDENT(?:['’]S)? FUNDING\b|SCHOOL ATTESTATION\b|STUDENT ATTESTATION\b|SIGNATURE OF\b|Form I-20\b.*\bPage\s+\d+\s+of\s+\d+)/iu;
const officialHeader = /^(?:Department of Homeland Security|U\.S\. Immigration and Customs Enforcement|Certificate of Eligibility|OMB (?:No|Number))/iu;
const month = '(?:JAN(?:UARY)?|FEB(?:RUARY)?|MAR(?:CH)?|APR(?:IL)?|MAY|JUN(?:E)?|JUL(?:Y)?|AUG(?:UST)?|SEP(?:T(?:EMBER)?)?|OCT(?:OBER)?|NOV(?:EMBER)?|DEC(?:EMBER)?)';
const datePattern = '\\b(?:\\d{1,2}\\s+' + month + '\\s+\\d{4}|' + month
  + '\\s+\\d{1,2},?\\s+\\d{4}|\\d{4}[-/.]\\d{1,2}[-/.]\\d{1,2}|\\d{1,2}[-/.]\\d{1,2}[-/.]\\d{4})\\b';
const singleDates = new Set(['DATE OF BIRTH', 'EARLIEST ADMISSION DATE', 'START OF CLASSES']);

function principalKey(field) {
  return field + ' (основной студент)';
}

function dependentLayoutFor(values, index) {
  const admission = values.get('CLASS OF ADMISSION')?.match(classValue);
  if (admission) return admission[2] === '2';
  if (values.has('RELATIONSHIP TO STUDENT') || principalFields.some((field) => values.has(principalKey(field)))) return true;
  if (values.has('SCHOOL ADDRESS') || values.has('SCHOOL OFFICIAL TO CONTACT UPON ARRIVAL')) return false;
  return index > 0;
}

function rowsFor(values, index) {
  const order = dependentLayoutFor(values, index) ? dependentLayout : primaryLayout;
  return order.map((field) => ({ field, value: values.get(field) || '' }));
}

function matchLabel(line) {
  const student = studentPrefix.test(line);
  const raw = line.replace(studentPrefix, '').replace(dependentPrefix, '');
  for (const [field, pattern] of labels) {
    const match = raw.match(pattern);
    if (match) return { field, value: match[1].trim(), student };
  }
  return null;
}

function cleanValue(field, parts) {
  const joined = parts.join(' ');
  if (field === 'SEVIS ID') return joined.match(/\bN\d{10}\b/i)?.[0].toUpperCase() || '';
  if (field === 'CLASS OF ADMISSION') {
    const value = joined.match(classValue);
    return value ? value[1].toUpperCase() + '-' + value[2] : '';
  }
  if (singleDates.has(field) || field === 'PROGRAM START/END DATE') {
    const dates = joined.match(new RegExp(datePattern, 'gi')) || [];
    return singleDates.has(field) ? dates[0] || '' : dates.slice(0, 2).join(' - ');
  }
  return parts.join('\n');
}

function parsePage(text) {
  const values = new Map();
  let pending;
  let inPrincipal = false;
  let inSchool = false;
  let foundSurname = false;
  let foundRelationship = false;
  const applicantFields = new Set([...identityFields, 'PREFERRED NAME', 'CLASS OF ADMISSION', ...birthFields, 'RELATIONSHIP TO STUDENT']);

  function finishField() {
    if (!pending) return;
    const value = cleanValue(pending.field, pending.parts);
    if (value && !values.has(pending.key)) values.set(pending.key, value);
    pending = undefined;
  }

  for (const line of text.split(/\r?\n/).map((value) => value.trim()).filter(Boolean)) {
    if (inSchool && detailsEnd.test(line)) break;
    if (officialHeader.test(line)) continue;
    if (principalHeading.test(line)) {
      finishField();
      inPrincipal = true;
      continue;
    }
    if (sectionHeading.test(line)) {
      finishField();
      continue;
    }
    const classCode = line.match(classValue);
    if (classCode && !inPrincipal && !inSchool) {
      values.set('CLASS OF ADMISSION', classCode[1].toUpperCase() + '-' + classCode[2]);
      if (pending?.field === 'CLASS OF ADMISSION') pending = undefined;
      continue;
    }
    const label = matchLabel(line);
    if (label) {
      finishField();
      const { field, student, value } = label;
      if (field === 'SURNAME/PRIMARY NAME') {
        if (foundSurname && foundRelationship) inPrincipal = true;
        foundSurname = true;
      }
      if (student) inPrincipal = true;
      if (field === 'RELATIONSHIP TO STUDENT') foundRelationship = true;
      if (sharedFields.has(field)) {
        inSchool = true;
        inPrincipal = false;
      }
      const allowed = inPrincipal ? principalFields.includes(field) : applicantFields.has(field) || sharedFields.has(field);
      if (allowed) pending = { field, key: inPrincipal ? principalKey(field) : field, parts: value ? [value] : [] };
      continue;
    }
    // PDF forms sometimes put the date format hint on the label line and the
    // actual date on the next line. Keep reading until a date is found.
    if (pending && singleDates.has(pending.field)) {
      if (!new RegExp(datePattern, 'i').test(pending.parts.join(' ')) && pending.parts.length < 4) pending.parts.push(line);
    } else if (pending && pending.parts.length < (multilineLimits.get(pending.field) || 1)) pending.parts.push(line);
  }
  finishField();
  return values;
}

export function i20Tables(pages) {
  return pages.filter(({ text }) => beginsWithSevis.test(text))
    .map(({ number, text, birthDate }, index) => {
      const values = parsePage(text);
      if (!values.get('DATE OF BIRTH') && birthDate) values.set('DATE OF BIRTH', birthDate);
      return { number, rows: rowsFor(values, index) };
    });
}
