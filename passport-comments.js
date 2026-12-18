import { passportStayExempt, passportValidityWarnings } from './passport-validity.js';
import { addLinkedComment } from './linked-comments.js';
import { countryCode, passportFormatComment, historicCityComment, hasPassportFormat } from './personal-comments.js';

const clean = value => String(value || '').trim();
const numberKey = value => clean(value).toUpperCase().replace(/[^A-Z0-9]/g, '');
const absent = /^(?:|—|-|–|DOES NOT APPLY|DO NOT KNOW|N\/A|NO EXPIRATION)$/i;
const add = (entry, message) => {
  if (entry && message && !String(entry.comment || '').includes(message))
    entry.comment = [entry.comment, message].filter(Boolean).join('\n');
};
const months = ['JANUARY','FEBRUARY','MARCH','APRIL','MAY','JUNE','JULY','AUGUST','SEPTEMBER','OCTOBER','NOVEMBER','DECEMBER'];
function dateValue(value) {
  const match = clean(value).match(/^(\d{1,2})\s+([A-Z]+)\s+(\d{4})$/i);
  if (!match) return null;
  const month = months.findIndex(name => name === match[2].toUpperCase() || name.slice(0, 3) === match[2].toUpperCase());
  if (month < 0) return null;
  const date = new Date(Date.UTC(+match[3], month, +match[1]));
  return date.getUTCFullYear() === +match[3] && date.getUTCMonth() === month && date.getUTCDate() === +match[1] ? date : null;
}
function addMonths(date, count) {
  const first = new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth() + count, 1));
  const last = new Date(Date.UTC(first.getUTCFullYear(), first.getUTCMonth() + 1, 0)).getUTCDate();
  return new Date(Date.UTC(first.getUTCFullYear(), first.getUTCMonth(), Math.min(date.getUTCDate(), last)));
}
function anniversaryNear(start, end) {
  return [end.getUTCFullYear() - 1, end.getUTCFullYear(), end.getUTCFullYear() + 1].some(year =>
    Math.abs(Date.UTC(year, start.getUTCMonth(), start.getUTCDate()) - end.getTime()) <= 86400000);
}
function plannedTrip(source) {
  const start = source.findIndex(row => /^Purpose of Trip to the U\.S\. \(1\)$|^Have you made specific travel plans\??$/i.test(clean(row.question)));
  const stop = source.findIndex(row => /^Have you ever been in the U\.S\.\??$/i.test(clean(row.question)));
  const planned = row => row.sourceSection === 'Travel' || (!row.sourceSection
    && (start < 0 || source.indexOf(row) > start) && (stop < 0 || source.indexOf(row) < stop));
  const find = pattern => source.find(row => pattern.test(clean(row.question)) && planned(row));
  const intended = find(/^Intended Date of Arrival$/i);
  const arrivalRow = intended || find(/^Date of Arrival in U\.S\.$/i);
  const arrival = dateValue(arrivalRow?.answer);
  if (!arrival) return {};
  if (!intended) {
    const departureRow = find(/^Date of Departure from U\.S\.$/i);
    const departure = dateValue(departureRow?.answer);
    return { arrival, arrivalRow, departure: departure >= arrival ? departure : null, departureRows: [departureRow] };
  }
  const stayRow = find(/^Intended Length of Stay in U\.S\.$/i);
  const stay = clean(stayRow?.answer).match(/^(\d+)\s+(DAY|WEEK|MONTH|YEAR)/i);
  if (!stay || +stay[1] < 1 || +stay[1] > 10000) return { arrival, arrivalRow };
  const count = +stay[1], unit = stay[2].toUpperCase();
  const departure = unit === 'MONTH' || unit === 'YEAR'
    ? addMonths(arrival, count * (unit === 'YEAR' ? 12 : 1))
    : new Date(arrival.getTime() + count * (unit === 'WEEK' ? 7 : 1) * 86400000);
  return { arrival, arrivalRow, departure, departureRows: [intended, stayRow] };
}

export function addPassportComments(entries, source) {
  const ordered = [...entries].sort((a,b) => a.order - b.order);
  const target = raw => raw && ordered.filter(entry => entry.order <= raw.order).at(-1);
  const start = source.findIndex(entry => /^Passport\/Travel Document Type$/i.test(entry.question));
  if (start < 0) return;
  const end = source.findIndex((entry, index) => index > start && /^Purpose of Trip to the U\.S\./i.test(entry.question));
  const block = source.slice(start, end < 0 ? undefined : end);
  const find = pattern => block.find(entry => pattern.test(entry.question));
  const main = find(/^Passport\/Travel Document Number$/i);
  const issuer = find(/^Country\/Authority that Issued Passport\/Travel Document$/i);
  const issuedRow = find(/^Issuance Date$/i), expiryRow = find(/^Expiration Date$/i);
  const issued = dateValue(issuedRow?.answer), expiry = dateValue(expiryRow?.answer);
  const nationalityRow = source.find(entry => /^Country\/Region of Origin \(Nationality\)$/i.test(entry.question));
  const nationality = nationalityRow?.answer;
  const mainTarget = target(main), dateTarget = target(expiryRow) || target(issuedRow);
  if (main && !absent.test(clean(main.answer)) && hasPassportFormat(issuer?.answer)) recordCheck(mainTarget, 'Формат паспорта по стране выдачи');
  if (main) add(mainTarget, passportFormatComment(clean(main.answer), issuer?.answer, issued, expiry));
  if (issuer && nationality) {
    recordCheck(target(issuer), 'Страна выдачи и гражданство');
    const a = countryCode(issuer.answer), b = countryCode(nationality);
    if ((a && b ? a !== b : clean(issuer.answer).toUpperCase() !== clean(nationality).toUpperCase()))
      addLinkedComment(target(issuer), target(nationalityRow),
        'Страна или орган выдачи отличается от гражданства. Проверьте данные паспорта.',
        'Гражданство отличается от страны выдачи паспорта. Сверьте оба поля.');
  }
  const id = ordered.find(entry => /^National Identification Number$/i.test(entry.question));
  if (main && id && !absent.test(clean(id.answer))) recordCheck(mainTarget, 'Сравнение с идентификационным номером');
  if (main && id && !absent.test(clean(id.answer)) && numberKey(id.answer) && numberKey(id.answer) === numberKey(main.answer)) {
    add(mainTarget, 'Номер паспорта совпадает с National Identification Number. Проверьте данные.');
    add(id, 'National Identification Number совпадает с номером паспорта. Проверьте данные.');
  }
  const otherNationality = source.find(entry => /^Do you hold or have you held any nationality other than the one indicated above on nationality\??/i.test(entry.question));
  if (id && !absent.test(clean(id.answer)) && numberKey(id.answer)) {
    for (const passport of source.filter(entry => /^(?:Passport Number|(?:Lost )?Passport\/Travel Document Number)(?: \(\d+\))?$/i.test(entry.question))) {
      if (passport === main || absent.test(clean(passport.answer)) || numberKey(passport.answer) !== numberKey(id.answer)) continue;
      add(id, 'National Identification Number совпадает с номером другого паспорта. Проверьте данные.');
      add(target(passport), 'Номер паспорта совпадает с National Identification Number. Проверьте данные.');
    }
  }
  for (const foreign of source.filter(entry => /^Passport Number(?: \(\d+\))?$/i.test(entry.question) && /^YES$/i.test(clean(otherNationality?.answer)))) {
    if (numberKey(foreign.answer) && numberKey(foreign.answer) === numberKey(main?.answer)) {
      add(mainTarget, 'Номер паспорта совпадает с номером паспорта другого гражданства. Проверьте данные.');
      add(target(foreign), 'Номер паспорта другого гражданства совпадает с номером основного паспорта. Проверьте данные.');
    }
  }
  const lostIndex = block.findIndex(entry => /^Have you ever lost a passport or had one stolen\??$/i.test(entry.question));
  if (lostIndex >= 0 && /^YES$/i.test(clean(block[lostIndex].answer))) {
    for (const lost of block.slice(lostIndex + 1).filter(entry => /^(?:Passport\/Travel Document Number|Lost Passport\/Travel Document Number)(?: \(\d+\))?$/i.test(entry.question))) {
      if (numberKey(lost.answer) && numberKey(lost.answer) === numberKey(main?.answer)) {
        add(target(lost), 'Номер утраченного паспорта совпадает с действующим. Проверьте номер.');
        add(mainTarget, 'Номер действующего паспорта совпадает с номером утраченного. Проверьте данные.');
      }
    }
  }
  const city = find(/^City where issued$/i);
  if (city) {
    if (!absent.test(clean(city.answer))) recordCheck(target(city), 'Историческое название города');
    add(target(city), historicCityComment(city.answer));
  }
  if (expiry) {
    recordCheck(dateTarget, 'Срок действия паспорта на сегодня');
    const today = new Date();
    const todayKey = Date.UTC(today.getFullYear(), today.getMonth(), today.getDate());
    if (expiry.getTime() < todayKey) add(dateTarget, 'По указанной дате паспорт просрочен. Сверьте документ.');
    const trip = plannedTrip(source);
    if (trip.arrival) recordCheck(dateTarget, 'Срок действия паспорта на дату въезда');
    if (trip.departure) recordCheck(dateTarget, 'Срок действия паспорта после поездки');
    const warnings = passportValidityWarnings(expiry, trip.arrival, trip.departure, nationality);
    if (warnings.includes('arrival')) {
      add(dateTarget, 'Срок действия паспорта истекает менее чем через 6 месяцев после въезда в США. Сверьте даты.');
      add(target(trip.arrivalRow), 'На дату въезда до окончания паспорта остаётся менее 6 месяцев. Сверьте даты.');
    }
    if (warnings.includes('departure')) {
      const exempt = passportStayExempt(nationality);
      add(dateTarget, exempt
        ? 'Срок действия паспорта заканчивается до планируемого завершения поездки. Сверьте даты.'
        : 'Срок действия паспорта заканчивается менее чем через 6 месяцев после планируемого завершения поездки. Сверьте даты.');
      for (const row of trip.departureRows || []) add(target(row),
        'Срок действия паспорта относительно даты завершения поездки требует проверки. Сверьте даты.');
    }
  }
  if (!issued) return;
  const dobRow = source.find(entry => /^Date of Birth$/i.test(entry.question));
  const dob = dateValue(dobRow?.answer);
  if (dob) recordCheck(target(issuedRow), 'Дата выдачи и дата рождения');
  if (dob && issued < dob) addLinkedComment(target(issuedRow), target(dobRow),
    'Дата выдачи раньше даты рождения. Проверьте даты.', 'Дата рождения позже даты выдачи паспорта. Проверьте даты.');
  if (!expiry) return;
  recordCheck(dateTarget, 'Порядок дат выдачи и окончания');
  if (countryCode(issuer?.answer) === 'RU') {
    recordCheck(dateTarget, 'День, месяц и срок российского паспорта');
  } else recordCheck(dateTarget, 'День и месяц окончания паспорта');
  if (expiry <= issued) addLinkedComment(dateTarget, target(issuedRow), 'Дата окончания должна быть позже даты выдачи.');
  else if (countryCode(issuer?.answer) === 'RU') {
    if (issued.getUTCMonth() !== expiry.getUTCMonth() || issued.getUTCDate() !== expiry.getUTCDate())
      addLinkedComment(dateTarget, target(issuedRow), 'Для российского паспорта даты выдачи и окончания должны совпадать по дню и месяцу. Проверьте даты.');
    if (![5,10].some(years => addMonths(issued, years * 12).getTime() === expiry.getTime()))
      addLinkedComment(dateTarget, target(issuedRow), 'Для российского паспорта ожидается срок 5 или 10 лет. Проверьте даты.');
  } else if (!anniversaryNear(issued, expiry)) {
    addLinkedComment(dateTarget, target(issuedRow), 'День и месяц окончания отличаются от даты выдачи более чем на один день. Проверьте даты.');
  }
}

import { recordCheck } from './check-record.js';
