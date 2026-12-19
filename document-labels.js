const clean = value => String(value || '').replace(/\s+/gu, ' ').trim();
const usable = value => !/^(?:|—|–|-|DOES NOT APPLY|DO NOT KNOW|N\/A)$/i.test(clean(value));

function visaCategory(value) {
  const text = clean(value);
  const codes = [...text.matchAll(/(?<![\p{L}\p{N}])([A-Z])\s*[-–—]?\s*(\d{1,2})([A-Z]?)(?![\p{L}\p{N}])/giu)]
    .map(match => (match[1] + match[2] + match[3]).toUpperCase());
  if (codes.length) return [...new Set(codes)].join('/');
  if (/\bbusiness\s+or\s+tourism\b.*\btemporary visitor\b/iu.test(text)) return 'B1/B2';
  return '';
}

function tripSpecify(parsed) {
  const source = parsed?.addressSource || [];
  const purpose = source.findIndex(row => /^Purpose of Trip to the U\.S\. \(1\)$/i.test(clean(row.question)));
  return purpose >= 0 && /^Specify$/i.test(clean(source[purpose + 1]?.question)) ? clean(source[purpose + 1].answer) : '';
}

// Keep controls available when the category could not be determined.
export function usesStudentControls(parsed) {
  const category = visaCategory(tripSpecify(parsed));
  return !category || category.split('/').some(code => code === 'F1' || code === 'F2');
}

export function dsDocumentLabel(parsed) {
  const source = parsed?.addressSource || [];
  const get = pattern => source.find(row => pattern.test(clean(row.question)))?.answer || '';
  const name = clean(get(/^Name Provided$/i));
  const [surname, ...given] = name.split(',').map(clean);
  const displayName = given.length && given.join(', ') ? `${given.join(', ')} ${surname}` : name;
  const specify = tripSpecify(parsed);
  const category = visaCategory(specify) || specify;
  const location = get(/^Current Location$/i) || get(/^Location$/i)
    || get(/^Location where you will be submitting your application$/i);
  const city = clean(location).split(',')[0].trim();
  return [displayName, category, city].filter(usable).join(', ');
}

export function i20DocumentLabel(tables) {
  const fields = new Map((tables?.[0]?.rows || []).map(row => [row.field, row.value]));
  const name = [fields.get('GIVEN NAME'), fields.get('SURNAME/PRIMARY NAME')].filter(usable).map(clean).join(' ');
  const category = visaCategory(fields.get('CLASS OF ADMISSION'));
  return [name, clean(fields.get('SEVIS ID')), category].filter(usable).join(', ');
}
