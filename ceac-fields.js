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

export function i94Fields(entries) {
  const get = pattern => String(entries.find(entry => pattern.test(entry.question))?.answer || '').trim();
  const name = get(/^Name Provided$/i) || get(/^Full Name$/i);
  const parts = name.split(',').map(part => part.trim());
  const words = name.split(/\s+/).filter(Boolean);
  const surname = parts.length > 1 ? parts[0] : words.at(-1) || '';
  const given = parts.length > 1 ? parts.slice(1).join(', ') : words.slice(0, -1).join(' ');
  const date = get(/^Date of Birth$/i);
  const match = date.match(/^(\d{1,2})\s+([A-Z]+)\s+(\d{4})$/i);
  const months = ['JAN','FEB','MAR','APR','MAY','JUN','JUL','AUG','SEP','OCT','NOV','DEC'];
  const month = match ? months.indexOf(match[2].slice(0, 3).toUpperCase()) + 1 : 0;
  const formattedDate = match && month && +match[1] >= 1 && +match[1] <= 31
    ? String(month).padStart(2, '0') + '/' + match[1].padStart(2, '0') + '/' + match[3] : '';
  const passport = get(/^Passport\/Travel Document Number$/i)
    || get(/^Passport\/Travel Document Type \/ Passport\/Travel Document Number$/i).split(',').at(-1).trim();
  return [
    ['First (Given) Name', given],
    ['Last (Family) Name/Surname', surname],
    ['Date of Birth', formattedDate],
    ['Country of Citizenship', get(/^Country\/Region of Origin \(Nationality\)$/i)],
    ['Document Number', passport],
  ];
}
