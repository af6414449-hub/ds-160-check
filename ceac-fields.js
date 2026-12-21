export function ceacFields(entries) {
  const get = pattern => String(entries.find(entry => pattern.test(entry.question))?.answer || '').trim();
  const name = get(/^Name Provided$/i);
  const surname = name.includes(',') ? name.split(',')[0].trim() : '';
  const passport = get(/^Passport\/Travel Document Number$/i)
    || get(/^Passport\/Travel Document Type \/ Passport\/Travel Document Number$/i).split(',').at(-1).trim();
  const id = get(/^DS-160 ID$/i).replace(/\s+/g, '').toUpperCase();
  return [
    ['Location', get(/^Current Location$/i)],
    ['DS Bar Code', id],
    ['Passport Number', passport],
    ['First 5 Letters of Surname', surname.slice(0, 5)],
  ];
}
