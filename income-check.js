import { countryCode } from './personal-comments.js';
import { recordCheck } from './check-record.js';

// Territory currencies from questionnaire-check/income-rates.js.
const currencies = {
  "AD": "EUR",
  "AE": "AED",
  "AL": "ALL",
  "AM": "AMD",
  "AR": "ARS",
  "AT": "EUR",
  "AU": "AUD",
  "AZ": "AZN",
  "BA": "BAM",
  "BE": "EUR",
  "BG": "EUR",
  "BO": "BOB",
  "BR": "BRL",
  "BY": "BYN",
  "BZ": "BZD",
  "CA": "CAD",
  "CD": "CDF",
  "CH": "CHF",
  "CL": "CLP",
  "CN": "CNY",
  "CO": "COP",
  "CR": "CRC",
  "CU": "CUP",
  "CV": "CVE",
  "CY": "EUR",
  "DE": "EUR",
  "DJ": "DJF",
  "DK": "DKK",
  "DO": "DOP",
  "DZ": "DZD",
  "EE": "EUR",
  "EG": "EGP",
  "ER": "ERN",
  "ES": "EUR",
  "ET": "ETB",
  "FI": "EUR",
  "FJ": "FJD",
  "FM": "USD",
  "FO": "DKK",
  "FR": "EUR",
  "GB": "GBP",
  "GE": "GEL",
  "GF": "EUR",
  "GI": "GIP",
  "GR": "EUR",
  "GY": "GYD",
  "HK": "HKD",
  "HN": "HNL",
  "HR": "EUR",
  "HT": "HTG",
  "HU": "HUF",
  "ID": "IDR",
  "IE": "EUR",
  "IL": "ILS",
  "IN": "INR",
  "IO": "USD",
  "IQ": "IQD",
  "IR": "IRR",
  "IS": "ISK",
  "IT": "EUR",
  "JM": "JMD",
  "JO": "JOD",
  "JP": "JPY",
  "KE": "KES",
  "KG": "KGS",
  "KH": "KHR",
  "KP": "KPW",
  "KR": "KRW",
  "KW": "KWD",
  "KZ": "KZT",
  "LA": "LAK",
  "LB": "LBP",
  "LK": "LKR",
  "LT": "EUR",
  "LU": "EUR",
  "LV": "EUR",
  "MA": "MAD",
  "MC": "EUR",
  "MD": "MDL",
  "ME": "EUR",
  "MF": "EUR",
  "MG": "MGA",
  "MK": "MKD",
  "MM": "MMK",
  "MN": "MNT",
  "MO": "MOP",
  "MP": "USD",
  "MT": "EUR",
  "MX": "MXN",
  "MY": "MYR",
  "MZ": "MZN",
  "NF": "AUD",
  "NG": "NGN",
  "NI": "NIO",
  "NL": "EUR",
  "NO": "NOK",
  "NP": "NPR",
  "OM": "OMR",
  "PA": "PAB",
  "PE": "PEN",
  "PG": "PGK",
  "PH": "PHP",
  "PK": "PKR",
  "PL": "PLN",
  "PS": "ILS",
  "PT": "EUR",
  "PY": "PYG",
  "QA": "QAR",
  "RO": "RON",
  "RS": "RSD",
  "RU": "RUB",
  "SA": "SAR",
  "SE": "SEK",
  "SG": "SGD",
  "SI": "EUR",
  "SJ": "NOK",
  "SK": "EUR",
  "SM": "EUR",
  "SY": "SYP",
  "TF": "EUR",
  "TH": "THB",
  "TJ": "TJS",
  "TK": "NZD",
  "TM": "TMT",
  "TN": "TND",
  "TR": "TRY",
  "TV": "AUD",
  "TW": "TWD",
  "TZ": "TZS",
  "UA": "UAH",
  "UG": "UGX",
  "US": "USD",
  "UY": "UYU",
  "UZ": "UZS",
  "VA": "EUR",
  "VE": "VES",
  "VN": "VND",
  "YE": "YER",
  "YT": "EUR",
  "ZA": "ZAR",
  "ZM": "ZMW",
  "ZW": "ZWG"
};

const endpoint = 'https://open.er-api.com/v6/latest/USD';
const cacheKey = 'ds160.usd-rates.v1';
const day = 86400000;
const cooldown = 30 * 60000;

// Storage can be unavailable in private browsing or when its quota is exhausted.
export function createRateStore({ request = (...args) => fetch(...args),
  storage = () => globalThis.localStorage, now = () => Date.now(),
  lock = task => globalThis.navigator?.locks
    ? navigator.locks.request(cacheKey, task) : task() } = {}) {
  let memory = null, pending = null;
  function read() {
    try {
      const saved = JSON.parse(storage()?.getItem(cacheKey) || 'null');
      if (saved && (!memory || saved.updatedAt >= memory.updatedAt)) memory = saved;
    } catch { /* Use the in-memory copy. */ }
    return memory;
  }
  function save(value) {
    memory = { ...value, updatedAt: now() };
    try { storage()?.setItem(cacheKey, JSON.stringify(memory)); } catch { /* Storage is optional. */ }
  }
  function snapshot(value) {
    return value?.rates && Number.isFinite(value.date) && value.date > 0
      && value.date <= now() + day && now() - value.date <= 4 * day
      ? { rates: value.rates, date: value.date } : null;
  }
  async function refresh() {
    const saved = read();
    const time = now();
    if (saved?.retryAfter > time || (snapshot(saved) && time >= saved.fetchedAt
      && time - saved.fetchedAt < day)) return snapshot(saved);
    try {
      const response = await request(endpoint, { referrerPolicy: 'no-referrer', signal: AbortSignal.timeout(8000) });
      if (response.status === 429) {
        save({ ...saved, retryAfter: now() + cooldown });
        return snapshot(saved);
      }
      if (!response.ok) return snapshot(saved);
      const data = await response.json();
      const value = { rates: data?.rates, date: data?.time_last_update_unix * 1000 };
      if (data?.result !== 'success' || data.base_code !== 'USD' || !snapshot(value)) return snapshot(saved);
      save({ ...value, fetchedAt: now(), retryAfter: 0 });
      return snapshot(value);
    } catch { return snapshot(saved); }
  }
  return function getRates() {
    if (!pending) pending = Promise.resolve().then(() => lock(refresh))
      .catch(() => snapshot(read())).finally(() => { pending = null; });
    return pending;
  };
}
const getRates = createRateStore();

export function salaryAmount(value) {
  const text = String(value || '').trim();
  if (!/^\d+(?:[ ,]\d{3})*$/u.test(text)) return null;
  const amount = Number(text.replace(/[ ,]/g, ''));
  return Number.isSafeInteger(amount) && amount >= 0 ? amount : null;
}

export async function salaryComment(salary, country, fetchRates = getRates) {
  const amount = salaryAmount(salary);
  const currency = currencies[countryCode(country)];
  if (amount == null || !currency) return { checked: false, comment: '' };
  let usd = amount, date = new Date(), rate = 1;
  if (currency !== 'USD') {
    const snapshot = await fetchRates();
    rate = snapshot?.rates?.[currency];
    if (!Number.isFinite(rate) || rate <= 0 || !Number.isFinite(snapshot?.date)
      || Date.now() - snapshot.date > 4 * 86400000) return { checked: false, comment: '' };
    usd = amount / rate;
    date = new Date(snapshot.date);
  }
  const formatted = new Intl.NumberFormat('ru-RU', { maximumFractionDigits: 2 }).format(usd);
  const rateDate = date ? ' по курсу на ' + date.toLocaleDateString('ru-RU', { timeZone: 'UTC' }) : '';
  const conversion = { currency, usd, rate, date: date?.toISOString().slice(0, 10) || null };
  return { checked: true, conversion, comment: usd < 1300
    ? 'Месячный доход ниже 1 300 USD. Примерно ' + formatted + ' USD при пересчёте из ' + currency + rateDate + '.'
    : '' };
}

export async function checkCurrentSalary(entries, source = []) {
  const salary = entries.find(entry => /^Monthly Salary in Local Currency(?: \(if employed\))?$/i.test(entry.question));
  if (!salary) return null;
  const index = source.findIndex(row => /^Present Employer or School Address$/i.test(row.question));
  const following = index < 0 ? [] : source.slice(index + 1, index + 7);
  const country = following.find(row => /^Country\/Region$/i.test(row.question))?.answer
    || String(entries.find(entry => /^Present Employer or School Address$/i.test(entry.question))?.answer || '').split(',').at(-1)?.trim();
  const result = await salaryComment(salary.answer, country);
  if (!result.checked) return null;
  salary.salaryConversion = result.conversion;
  recordCheck(salary, 'Месячный доход в USD по стране работы');
  if (result.comment && !String(salary.comment || '').includes(result.comment))
    salary.comment = [salary.comment, result.comment].filter(Boolean).join('\n');
  return salary;
}
