import { addLinkedComment } from './linked-comments.js';
import { recordCheck } from './check-record.js';
import { isAddressReference } from './address-reference.js';

const empty = /^(?:|—|-|–|DOES NOT APPLY|DO NOT KNOW|N\/A|NO)$/i;
const phoneCodes = {
  1:10, 7:10, 20:'8-10', 27:'5-9', 30:10, 31:'9,11', 32:'8-9', 33:9,
  34:9, 36:'8-9', 39:'6-12', 40:'6,9', 41:9, 43:'4-13', 44:'9-10', 45:8,
  46:'7-9', 48:'7,9', 49:'5-15', 52:10, 55:'10-11', 61:9, 62:'7-12',
  63:'6,8-10', 64:'8-10', 65:8, 66:'8-9', 81:'9-10', 82:'5-6,8-10',
  84:'9-10', 86:'7-11', 90:10, 91:10, 92:'9-10', 93:9, 94:9, 98:'6-7,10',
  212:9, 213:'8-9', 216:8, 218:9, 234:10, 254:'7-9', 255:9, 256:9,
  260:9, 263:'9-10', 297:7, 298:6, 350:8, 351:9, 352:'4-11', 353:'7-10',
  355:'8-9', 372:'7-8', 375:9, 380:9, 381:'7-12', 385:'8-9', 386:8,
  387:'8-9', 389:8, 420:9, 421:'6-7,9', 886:'8-11', 960:7, 961:'7-8',
  962:'8-9', 963:'8-9', 964:'8-10', 965:8, 966:9, 967:'7-9', 968:8,
  971:'8-9', 972:'8-9,11-12', 974:8, 976:'8-10', 977:'8,10', 992:9,
  993:8, 994:9, 995:9, 996:9, 998:9
};
const hosts = {
  instagram:'instagram.com', facebook:'facebook.com', vk:'vk.com|vk.ru|vkontakte.ru',
  vkontakte:'vk.com|vk.ru|vkontakte.ru', youtube:'youtube.com|youtu.be', twitter:'twitter.com|x.com',
  x:'twitter.com|x.com', linkedin:'linkedin.com', reddit:'reddit.com', pinterest:'pinterest.com|pin.it',
  tumblr:'tumblr.com', flickr:'flickr.com', weibo:'weibo.com', myspace:'myspace.com'
};
const clean = value => String(value || '').trim();
const add = (entry, message) => {
  if (entry && message && !String(entry.comment || '').includes(message))
    entry.comment = [entry.comment, message].filter(Boolean).join('\n');
};
export function phoneComment(value) {
  if (!/^[+\d\s().-]+$/u.test(value) || (value.includes('+') && !/^\+[^+]*$/u.test(value)))
    return 'Проверьте формат телефона.';
  const digits = value.replace(/\D/g, '');
  if (!digits) return 'Формат номера не распознан — проверьте вручную.';
  if (digits.length < 7 || digits.length > 15)
    return 'Номер вне диапазона E.164: ' + digits.length + ' цифр, нужно 7–15.';
  if (!value.startsWith('+')) return '';
  for (let length = 3; length >= 1; length--) {
    const code = digits.slice(0, length);
    if (phoneCodes[code] == null) continue;
    const allowed = String(phoneCodes[code]).split(',').some(part => {
      const [min, max = min] = part.split('-').map(Number);
      return digits.length - length >= min && digits.length - length <= max;
    });
    return allowed ? '' : 'Код +' + code + ': ожидаемая длина после кода — ' + phoneCodes[code] + ', сейчас ' + (digits.length - length) + '.';
  }
  return '';
}
export function emailComment(value) {
  return /^[^\s@]+@[^\s@.]+(?:\.[^\s@.]+)+$/u.test(value) ? '' : 'Проверьте формат email.';
}
export function socialComment(platform, value) {
  if (empty.test(value)) return '';
  // CEAC PDF text extraction can insert spaces inside URLs and profile IDs.
  value = String(value).replace(/\s+/gu, '');
  if (/^@?[a-z0-9._-]+$/i.test(value) && (value.startsWith('@') || !/\.[a-z]{2,}$/i.test(value))) return '';
  let url;
  // Recover the host for comparison even when the scheme was mistyped (HTTPA://).
  try { url = new URL('https://' + value.replace(/\\\./g, '.').replace(/^[a-z][a-z0-9+.-]*:\/\//i, '')); } catch { return ''; }
  if (/^(?:www\.)?tinyurl\.com$/i.test(url.hostname)) return '';
  const platformKey = clean(platform).toLowerCase().replace(/\s*\(.*\)$/, '');
  const expected = hosts[platformKey];
  if (expected && url.hostname.includes('.') && !expected.split('|').some(host => url.hostname.toLowerCase() === host || url.hostname.toLowerCase().endsWith('.' + host)))
    return 'Платформа ' + platform + ' не соответствует домену ссылки. Проверьте профиль.';
  if (/^(?:www\.)?pin\.it$/i.test(url.hostname))
    return 'Ссылки формата /pin.it/ чувствительны к регистру и могут не открыться из DS-160. Используйте другой формат ссылок или TINYURL.';
  if (/(^|\.)facebook\.com$/i.test(url.hostname) && /^\/profile\.php\/?$/i.test(url.pathname)
      && !/^\d+$/.test([...url.searchParams].find(([key]) => key.toLowerCase() === 'id')?.[1] || ''))
    return 'В ссылке Facebook нет ID конкретного профиля. Укажите ссылку на профиль.';
  const caseSensitivePath = url.pathname.match(/\/(share|in)\//i)?.[1];
  if (caseSensitivePath) return `Ссылки формата /${caseSensitivePath.toUpperCase()}/ чувствительны к регистру и могут не открыться из DS-160. Используйте другой формат ссылок или TINYURL.`;
  if (!url.hostname.includes('.') || !url.pathname.replace(/\//g, '')) return 'Уточните адрес страницы профиля и платформу.';
  if (/\/(?:posts?|status|stories|reels?|watch)\//i.test(url.pathname))
    return 'Ссылка ведёт на публикацию. Укажите ссылку на профиль.';
  return '';
}
// Particles are often repeated in street and place names.
const addressParticles = new Set(`
  DE DEL LA LAS LOS EL LOS AL DA DAS DO DOS DI DELLA DELLE DEI DEGLI DU DES LE LES LA AUX AU A
  OF THE AT IN ON AND FOR TO VON ZU ZUM ZUR AM AN IM IBN BIN AL EN Y E
  В ВО НА У К СО С И ДЛЯ ИЗ ПО ПРИ
`.trim().split(/\s+/u));
export function addressWords(value) {
  return (String(value || '').toUpperCase().match(/[\p{L}\p{N}]+/gu) || [])
    .filter(word => /\p{L}/u.test(word) && !addressParticles.has(word));
}
export function addAddressComments(entries, source) {
  const ordered = [...entries].sort((a,b) => a.order - b.order);
  const targetFor = order => ordered.filter(entry => entry.order <= order).at(-1);
  const phones = new Map(), emails = new Map();
  const nationalityRow = source.find(entry => /^Country\/Region of Origin \(Nationality\)$/i.test(entry.question));
  const nationality = clean(nationalityRow?.answer).toUpperCase();
  const permanent = source.find(entry => /^Are you a permanent resident of a country\/region other than your country\/region of origin \(nationality\) (?:indicated )?above\??$/i.test(entry.question));
  const start = source.findIndex(entry => /^Home Address(?: \(Line 1\))?$/i.test(entry.question));
  if (start < 0) return;
  const end = source.findIndex((entry, index) => index > start && /^Passport\/Travel Document Type$/i.test(entry.question));
  const block = source.slice(start, end < 0 ? undefined : end);
  let address = null, platform = '';
  const addresses = [];
  for (const raw of block) {
    const label = raw.question, value = clean(raw.answer);
    const target = targetFor(raw.order);
    if (!target || target.section !== 'Address') continue;
    if (/^(?:Home|Mailing) Address(?: \(Line 1\))?$/i.test(label)) {
      if (isAddressReference(value)) { address = null; continue; }
      address = { target, street:value, line2:'', city:'', region:'', postal:'', country:'' };
      addresses.push(address);
      if (!empty.test(value)) {
        recordCheck(target, 'Номер дома в адресе');
        recordCheck(target, 'Повторяющиеся слова в адресе');
      }
      // City and region can legitimately share a name (e.g. Madrid, Madrid).
      const words = addressWords(value.split(',')[0]);
      const repeats = [...new Set(words.filter((word, index) => words.indexOf(word) !== index))];
      if (repeats.length) add(target, 'В адресе повторяются слова: ' + repeats.join(', ') + '. Проверьте адрес.');
    } else if (address && /^(?:Home|Mailing|Street) Address \(Line 2\)$/i.test(label)) {
      address.line2 = value;
      if (!empty.test(value)) recordCheck(address.target, 'Повторы между строками адреса');
      const firstWords = new Set(addressWords(address.street));
      const shared = [...new Set(addressWords(value).filter(word => firstWords.has(word)))];
      if (shared.length) add(address.target, 'В Line 1 и Line 2 повторяются ' + shared.join(', ') + '. Проверьте адрес.');
    } else if (address && /^City$/i.test(label)) address.city = value;
    else if (address && /^State\/Province$/i.test(label)) address.region = value;
    else if (address && /^Postal Zone\/(?:ZIP|Zip) Code$/i.test(label)) {
      address.postal = value;
    } else if (address && /^Country\/Region$/i.test(label)) {
      address.country = value;
      if (addresses.length === 1 && nationality && value && /^NO$/i.test(clean(permanent?.answer))) recordCheck(address.target, 'Страна проживания и гражданство');
      if (addresses.length === 1 && nationality && value && nationality !== value.toUpperCase() && /^NO$/i.test(clean(permanent?.answer)))
        addLinkedComment(address.target, nationalityRow && targetFor(nationalityRow.order),
          'Страна проживания отличается от гражданства. Сверьте адрес и статус проживания.',
          'Гражданство отличается от страны проживания. Сверьте адрес и статус проживания.');
      address = null;
    } else if (/^(?:(?:Additional|Other) )?(?:(?:Primary|Secondary|Work) )?(?:Phone|Telephone) Number(?: \(\d+\))?$/i.test(label) && !empty.test(value)) {
      const tokens = value.split(/[,;|\/\n]+|(?=\+)/u).map(clean).filter(Boolean);
      for (const token of tokens) {
        recordCheck(target, 'Формат телефона');
        if (phones.size) recordCheck(target, 'Повторы телефонов');
        add(target, phoneComment(token));
        const key = token.replace(/\D/g, '');
        if (key && phones.has(key)) addLinkedComment(target, phones.get(key), 'Телефон уже указан. Сверьте повторяющиеся записи.');
        if (key && !phones.has(key)) phones.set(key, target);
      }
    } else if (/^(?:(?:Additional|Other) )?Email Address(?: \(\d+\))?$/i.test(label) && !empty.test(value)) {
      const tokens = value.split(/[,;|\/\n\s]+/u).filter(Boolean);
      for (const token of tokens) {
        recordCheck(target, 'Формат email');
        if (emails.size) recordCheck(target, 'Повторы email');
        add(target, emailComment(token));
        const key = token.toLowerCase();
        if (emails.has(key)) addLinkedComment(target, emails.get(key), 'Email уже указан. Сверьте повторяющиеся записи.');
        if (!emails.has(key)) emails.set(key, target);
      }
    } else if (/^Social Media Provider\/Platform(?: \(\d+\))?$/i.test(label)) platform = value;
    else if (/^(?:Social Media Identifier|(?:Additional|Other) Social Media Handle)(?: \(\d+\))?$/i.test(label)) {
      if (!empty.test(value)) recordCheck(target, 'Формат и платформа соцсети');
      add(target, socialComment(platform, value));
    }
    else if (/^(?:Additional|Other) Social Media Platform(?: \(\d+\))?$/i.test(label)) platform = value;
  }
  const [home, mailing] = addresses;
  for (const item of addresses) {
    if (!empty.test(item.street) && !/\d/u.test(item.street) && !/\d/u.test(item.line2))
      add(item.target, 'В адресе нет номера дома. Проверьте адрес.');
  }
  const addressKey = a => [a.street,a.city,a.region,a.postal,a.country].map(value => clean(value).toUpperCase().replace(/[^\p{L}\p{N}]/gu,'')).join('|');
  if (home && mailing && home.street && home.city && mailing.street && mailing.city) {
    recordCheck(mailing.target, 'Сравнение почтового и домашнего адресов');
    if (addressKey(home) === addressKey(mailing)) addLinkedComment(mailing.target, home.target,
      'Почтовый адрес совпадает с домашним. Сверьте адреса.', 'Домашний адрес совпадает с почтовым. Сверьте адреса.');
  }
  return addresses;
}
