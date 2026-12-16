const clean = value => String(value || '').replace(/\s+/gu, ' ').trim();
const usable = value => !/^(?:|—|–|-|DOES NOT APPLY|DO NOT KNOW|N\/A)$/i.test(clean(value));

export function dsDocumentLabel(parsed) {
  const source = parsed?.addressSource || [];
  const get = pattern => source.find(row => pattern.test(clean(row.question)))?.answer || '';
  const name = clean(get(/^Name Provided$/i));
  const [surname, ...given] = name.split(',').map(clean);
  const displayName = given.length && given.join(', ') ? `${given.join(', ')} ${surname}` : name;
  const purpose = source.findIndex(row => /^Purpose of Trip to the U\.S\. \(1\)$/i.test(clean(row.question)));
  const specify = purpose >= 0 && /^Specify$/i.test(clean(source[purpose + 1]?.question)) ? clean(source[purpose + 1].answer) : '';
  const visa = specify.match(/\b([FJM])\s*[-–—]?\s*([123])\b/iu);
  const category = visa ? visa[1].toUpperCase() + visa[2] : specify;
  const location = get(/^Current Location$/i) || get(/^Location$/i)
    || get(/^Location where you will be submitting your application$/i);
  const city = clean(location).split(',')[0].trim();
  return [displayName, category, city].filter(usable).join(', ');
}

export function i20DocumentLabel(tables) {
  const fields = new Map((tables?.[0]?.rows || []).map(row => [row.field, row.value]));
  const name = [fields.get('GIVEN NAME'), fields.get('SURNAME/PRIMARY NAME')].filter(usable).map(clean).join(' ');
  return [name, clean(fields.get('SEVIS ID'))].filter(usable).join(', ');
}
