import { addLinkedComment } from './linked-comments.js';
import { normalizeRussianRegion } from './russian-regions.js';

const givenNames = new Set(`
adam adil aida aidar aigul aigerim aizada akmal albert aleksandr aleksandra aleksei aleksey alex alexander alexandra alexei alexey
alina aliya alisher anastasia anastasiia anastasiya andrei andrey anna anton antonina artem artiom artur ayana azamat aziz
bakhtiyor boris daniel daniil darya daria denis diana dmitri dmitrii dmitry eduard ekaterina elena elizaveta elmira
evgeni evgenia evgenii evgeniya evgeny fyodor fedor galina gennady georgi georgy grigory igor ilia ilya inna irina ivan
karina katarina kateryna kirill konstantin ksenia kseniia kseniya larisa lev lidiia liliia liudmila lubov liubov lyubov maksim
marina maria mariia mariya mark matvei matvey maxim mikhail nadezhda natalia nataliia nataliya natalya nikita nikolai nikolay
nurbol oleg olena oleksandr oleksandra oleksii olga oksana pavel petr polina pyotr raisa roman rustam sabina semen sergei sergey
sofia sofiia sofiya stanislav svetlana tamara tatiana tatyana timur valeriy valery viktor viktoriia viktoriya vladimir yelena
yulia yuliia yury yurii yuri yuriy yusuf zahra zarina zhanar zhanna zoia zoya leonid iana yana
абдулла аида айгуль айгерим айдар акмаль александр александра алексей алина алия алишер анастасия андрей анна антон артем артур
азамат азиз бахтиер борис валерий виктор виктория владимир галина георгий григорий дарья даниил денис диана дмитрий евгений евгения
екатерина елена елизавета жанна зарина зоя игорь илья инна ирина иван карина катерина кирилл константин ксения лариса лев лидия
лилия любовь людмила максим марина мария марк матвей михаил надежда наталия наталья никита николай олег олена олександр ольга
оксана павел петр полина раиса роман рустам сабина светлана тамара татьяна тимур федор эдуард эльмира юлия юрий данило іван леонид яна
ірина катерина лідія максим марія микола олексій петро сергій юрій
alexis alice alicia amanda amy ana anais andré andrea andrew angela anne antonio beatriz ben benjamin carlos carmen charles
charlotte christina christopher clara daniela david diego dominic edward eleanor elisa elizabeth ella emily emma eric ethan felix
fernando francesca francis francois franz gabriel george giovanni giulia guy hannah hans harry helen henry ines isabel isabella
jack jacob james jane janet jason jean jeanne jessica joan joana john jonas jonathan jose joseph juan julia julian julie
laura leon leonardo leticia lia liam lisa louis louise luca lucas lucia luis manuel margaret mario marta martin mason martha
marie mary mateo mia michael miguel monica nancy nick nicolas noah oliver olivia oscar patrick paula pedro peter philip raquel
rebecca ricardo richard robert rosa ruth sam samuel sarah sean silvia simon sophia stephen susan thomas tom valentina valeria
vanessa victor victoria vincent william wilhelm xavier yvonne zoe abdullah ahmad ahmed aisha ali amina amir aram armen arman
arjun amit ananya arnav aruzhan asad ayse davit emine emre fatima gul gulnar hanna hassan hayk hussein ibrahim jazmin jiho
jiwon karim leila leyla linh mahmoud mehmet mina mohammad mohammed mustafa narek noor nuray omar priya rahul rashid reza sabah
sanjay selim tigran timucin vikram xiaoming xiaoyu yijun yuki yuna
`.trim().split(/\s+/u).map(nameKey));

const femaleNames = new Set(`
aida aigul aigerim aizada aleksandra alexandra alina aliya anastasia anastasiia anastasiya anna antonina ayana darya daria diana
ekaterina elena elizaveta elmira evgenia evgeniya galina inna irina karina ksenia kseniia kseniya larisa lidiia liudmila lubov
liubov lyubov marina maria mariia mariya nadezhda natalia nataliia nataliya natalya olena olga oksana polina raisa sabina
sofia sofiia sofiya svetlana tamara tatiana tatyana viktoriia viktoriya yelena yulia yuliia zarina zhanar zhanna zoia zoya
александра алина анастасия анна антонина дарья диана евгения екатерина елена елизавета жанна ирина ксения лариса любовь
людмила марина мария надежда наталия наталья олена ольга оксана полина раиса сабина светлана софия тамара татьяна виктория
юлия зарина жанна зоя
`.trim().split(/\s+/u).map(nameKey));
const maleNames = new Set(`
aidar akmal albert aleksandr aleksei aleksey alex alexander alexei alexey alisher andrei andrey anton artem artiom artur azamat
aziz bakhtiyor boris daniel daniil denis dmitri dmitrii dmitry eduard evgeni evgenii evgeny fedor fyodor gennady georgi georgy
grigory igor ilia ilya ivan kirill konstantin lev maksim mark matvei matvey maxim mikhail nikita nikolai nikolay nurbol oleg
pavel petr pyotr roman rustam semen sergei sergey stanislav timur valeriy valery viktor vladimir yury yurii yuri yuriy
александр алексей андрей антон артем артур азамат азиз борис валерий виктор владимир георгий григорий даниил денис дмитрий
евгений игорь илья иван кирилл константин лев максим марк матвей михаил никита николай олег павел петр роман рустам семен
сергей станислав тимур федор эдуард юрий
`.trim().split(/\s+/u).map(nameKey));

const surnameEnding = /(?:chev|chuk|czuk|dze|enko|eva|ev|ian|ic|iuk|ovich|ovych|ov|ova|in|ina|aya|oglu|shvili|ska|skaya|ski|skiy|sky|son|yan|yuk|zade|чук|дзе|енко|ева|ев|ова|ов|ин|ина|ая|оглу|ская|ский|швили|ян|юк)$/u;
const notApplicable = /^(?:—|-|–|DOES NOT APPLY|N\/A|DO NOT KNOW)$/i;
const historicalNames = new Map([
  ['LENINGRAD', { current: 'Saint Petersburg', countries: ['RUSSIA'] }],
  ['СТАЛИНГРАД', { current: 'Volgograd', countries: ['RUSSIA'] }],
  ['STALINGRAD', { current: 'Volgograd', countries: ['RUSSIA'] }],
  ['СВЕРДЛОВСК', { current: 'Yekaterinburg', countries: ['RUSSIA'] }],
  ['SVERDLOVSK', { current: 'Yekaterinburg', countries: ['RUSSIA'] }],
  ['ГОРЬКИЙ', { current: 'Nizhny Novgorod', countries: ['RUSSIA'] }],
  ['GORKY', { current: 'Nizhny Novgorod', countries: ['RUSSIA'] }],
  ['GORKIY', { current: 'Nizhny Novgorod', countries: ['RUSSIA'] }],
  ['КУЙБЫШЕВ', { current: 'Samara', countries: ['RUSSIA'] }],
  ['KUIBYSHEV', { current: 'Samara', countries: ['RUSSIA'] }],
  ['KUYBYSHEV', { current: 'Samara', countries: ['RUSSIA'] }],
  ['КАЛИНИН', { current: 'Tver', countries: ['RUSSIA'] }],
  ['KALININ', { current: 'Tver', countries: ['RUSSIA'] }],
  ['ФРУНЗЕ', { current: 'Bishkek', countries: ['KYRGYZSTAN'] }],
  ['FRUNZE', { current: 'Bishkek', countries: ['KYRGYZSTAN'] }],
]);

function nameKey(value) {
  return String(value || '').normalize('NFD').replace(/\p{M}/gu, '').toLowerCase().replace(/ё/g, 'е');
}

function looksLikeGivenName(value) {
  return nameKey(value).split(/[-'’]/u).every(part => givenNames.has(part));
}

function looksLikeSurname(value) {
  const key = nameKey(value);
  const ending = key.match(surnameEnding)?.[0];
  return Boolean(ending && key.length >= ending.length + 2);
}

function nameOrderComment(value) {
  // A date, relationship or organization may follow the name in a combined row.
  const parts = String(value || '').split(',').map(part => part.trim());
  if (parts.length < 2) return '';
  const first = parts[0], second = parts[1].split(/[;/]/u)[0].trim();
  if (!first || !second) return '';
  const firstWords = first.split(/\s+/u);
  const secondWords = second.split(/\s+/u);
  const firstIsGiven = firstWords.every(looksLikeGivenName);
  const secondIsGiven = secondWords.every(looksLikeGivenName);
  if (firstIsGiven && !secondIsGiven && secondWords.some(looksLikeSurname)) return 'Проверьте имя и фамилию.';
  return '';
}

export function addNameOrderComments(entries) {
  const nameFields = /^(?:Name Provided|Other Name(?: \(\d+\))?|Person Traveling with You(?: \(\d+\))?|Father|Mother|Supervisor|Spouse|Former Spouse's Name(?: \(\d+\))?|Friend's Name(?: \(\d+\))?|Contact Person Name in the U\.S\.(?: \/ Organization Name in the U\.S\.)?|Name of Person Paying for Your Trip)$/i;
  for (const entry of entries) {
    if (/^Trip Paid By$/i.test(entry.question)) {
      const sponsor = String(entry.answer || '').match(/^OTHER PERSON\s*,\s*(.+)$/i)?.[1];
      if (sponsor && sponsor.includes(',')) {
        recordCheck(entry, 'Порядок имени и фамилии спонсора');
        entry.comment = append(entry.comment, nameOrderComment(sponsor));
      }
      continue;
    }
    if (!nameFields.test(entry.question)) continue;
    const parts = String(entry.answer || '').split(',');
    if (parts.length < 2 || !parts[0].trim() || !parts[1].trim()) continue;
    recordCheck(entry, 'Порядок имени и фамилии');
    entry.comment = append(entry.comment, nameOrderComment(entry.answer));
  }
}

function nameGender(value) {
  const key = nameKey(value).replace(/[^\p{L}]/gu, '');
  const female = femaleNames.has(key);
  const male = maleNames.has(key);
  return female === male ? '' : female ? 'FEMALE' : 'MALE';
}

export function romanizeRussian(value) {
  const letters = {
    а: 'a', б: 'b', в: 'v', г: 'g', д: 'd', ж: 'zh', з: 'z', и: 'i', й: 'y', к: 'k', л: 'l',
    м: 'm', н: 'n', о: 'o', п: 'p', р: 'r', с: 's', т: 't', у: 'u', ф: 'f', х: 'kh', ц: 'ts',
    ч: 'ch', ш: 'sh', щ: 'shch', ъ: '', ы: 'y', ь: '', э: 'e', ю: 'yu', я: 'ya',
  };
  return value.normalize('NFC').replace(/[а-яё]+/giu, word => {
    const upperWord = word === word.toUpperCase();
    return [...word].map((character, index) => {
      const lower = character.toLowerCase();
      const followsVowelOrSign = index === 0 || /[аеёиоуыэюяйъь]/i.test(word[index - 1]);
      const latin = lower === 'е' || lower === 'ё' ? (followsVowelOrSign ? 'ye' : 'e') : letters[lower];
      if (upperWord) return latin.toUpperCase();
      return character === lower ? latin : latin.charAt(0).toUpperCase() + latin.slice(1);
    }).join('');
  });
}

function normalizedSurname(value) {
  return String(value || '').normalize('NFD').replace(/\p{M}/gu, '').replace(/[’'"`]/gu, '')
    .replace(/[^\p{L}\p{N}]/gu, '').toUpperCase();
}

function surnameDifferenceComment(nameProvided, nativeName) {
  const providedSurname = String(nameProvided || '').split(',')[0].trim();
  const nativeSurname = String(nativeName || '').trim().split(/\s+/u)[0];
  if (!providedSurname || !nativeSurname || !/^[А-ЯЁа-яё-]+$/u.test(nativeSurname)) return '';
  const expected = normalizedSurname(romanizeRussian(nativeSurname));
  const actual = normalizedSurname(providedSurname);
  if (!expected || !actual || expected === actual) return '';
  let commonPrefix = 0;
  while (commonPrefix < expected.length && commonPrefix < actual.length && expected[commonPrefix] === actual[commonPrefix]) commonPrefix++;
  if (Math.max(expected.length, actual.length) - commonPrefix <= 2
      && Math.abs(expected.length - actual.length) <= 2
      && commonPrefix >= Math.min(expected.length, actual.length) - 2) {
    return `Проверьте написание фамилии: по Full Name in Native Alphabet получается ${expected}, в Name Provided указано ${actual}.`;
  }
  return '';
}

const settlementType = /\b(?:village|town|city|settlement|urban[- ]type settlement|poselok gorodskogo tipa|rabochiy poselok|naselennyy punkt|selo|derevnya|stanitsa|khutor|aul|kishlak|gorod)\b|\b(?:village|town|city) of\b/giu;
const isoCountryCodes = `AD AE AF AG AI AL AM AO AQ AR AS AT AU AW AX AZ BA BB BD BE BF BG BH BI BJ BL BM BN BO BQ BR BS BT BV BW BY BZ CA CC CD CF CG CH CI CK CL CM CN CO CR CU CV CW CX CY CZ DE DJ DK DM DO DZ EC EE EG EH ER ES ET FI FJ FK FM FO FR GA GB GD GE GF GG GH GI GL GM GN GP GQ GR GS GT GU GW GY HK HM HN HR HT HU ID IE IL IM IN IO IQ IR IS JE JM JO JP KE KG KH KI KM KN KP KR KW KY KZ LA LB LC LI LK LR LS LT LU LV LY MA MC MD ME MF MG MH MK ML MM MN MO MP MQ MR MS MT MU MV MW MX MY MZ NA NC NE NF NG NI NL NO NP NR NU NZ OM PA PE PF PG PH PK PL PM PN PR PS PT PW PY QA RE RO RS RU RW SA SB SC SD SE SG SH SI SJ SK SL SM SN SO SR SS ST SV SX SY SZ TC TD TF TG TH TJ TK TL TM TN TO TR TT TV TW TZ UA UG UM US UY UZ VA VC VE VG VI VN VU WF WS XK YE YT ZA ZM ZW`.split(/\s+/u);
const countryAliases = {
  US: ['UNITED STATES OF AMERICA', 'U.S.A.', 'USA'], GB: ['GREAT BRITAIN', 'UK'], RU: ['RUSSIA', 'RUSSIAN FEDERATION'],
  BA: ['BOSNIA-HERZEGOVINA'], BN: ['BRUNEI DARUSSALAM'], CD: ['CONGO, DEMOCRATIC REPUBLIC OF THE'],
  CG: ['CONGO, REPUBLIC OF THE'], CI: ["COTE D'IVOIRE"], CZ: ['CZECH REPUBLIC'], FK: ['FALKLAND ISLANDS (ISLAS MALVINAS)'],
  GM: ['GAMBIA, THE'], HK: ['HONG KONG SAR'], KP: ['KOREA, DEMOCRATIC REPUBLIC OF (NORTH)'],
  KR: ['KOREA, REPUBLIC OF (SOUTH)'], LA: ['LAO PDR'], MO: ['MACAU', 'MACAU SAR'], MM: ['BURMA'],
  MK: ['MACEDONIA, NORTH'], PS: ['PALESTINIAN AUTHORITY'], SH: ['ST. HELENA'], SZ: ['SWAZILAND'],
  TL: ['EAST TIMOR'], TR: ['TURKEY'], VA: ['HOLY SEE (VATICAN CITY)'], VG: ['VIRGIN ISLANDS, BRITISH'],
  VI: ['VIRGIN ISLANDS, U.S.'], MD: ['MOLDOVA', 'MOLDOVA, REPUBLIC OF'],
};
const englishCountryName = new Intl.DisplayNames(['en'], { type: 'region', fallback: 'none' });
const normalizeCountry = value => String(value || '').normalize('NFD').replace(/\p{M}/gu, '')
  .replace(/[^\p{L}\p{N}]+/gu, ' ').trim().toUpperCase();
const isoByCountry = new Map(isoCountryCodes.flatMap(code => [
  code, englishCountryName.of(code), ...(countryAliases[code] || []),
].filter(Boolean).map(name => [normalizeCountry(name), code])));
const passportNumberFormats = new Map([
  ['RU', [/^\d{9}$/, '9 цифр']], ['UZ', [/^F[A-Z]\d{7}$/, 'F, латинская буква и 7 цифр']], ['UA', [/^[GF][A-Z]\d{6}$/, 'G или F, латинская буква и 6 цифр']],
  ['KG', [/^PE\d{7}$/, 'PE и 7 цифр']], ['TJ', [/^\d{9}$/, '9 цифр']], ['TM', [/^A\d{7}$/, 'A и 7 цифр']],
  ['AM', [/^AL\d{7}$/, 'AL и 7 цифр']], ['AZ', [/^A[A-Z]\d{7}$/, 'A, латинская буква и 7 цифр']], ['GR', [/^AT\d{7}$/, 'AT и 7 цифр']],
  ['IL', [/^\d{8}$/, '8 цифр']], ['KZ', [/^[A-Z]\d{8}$/, 'одна латинская буква и 8 цифр']],
]);
export function countryCode(value) {
  return isoByCountry.get(normalizeCountry(value)) || '';
}
export function countryNamesForMatching() {
  return [...isoByCountry].filter(([name]) => name.length >= 4 || name === 'USA');
}
export function countryDisplayName(code) {
  return englishCountryName.of(code) || code;
}
export function hasPassportFormat(country) {
  return passportNumberFormats.has(countryCode(country));
}

export function historicCityComment(value) {
  const historic = historicalNames.get(nameKey(String(value || '').trim()).toUpperCase());
  return historic ? 'Возможно, указано историческое название города. Проверьте современное название: ' + historic.current + '.' : '';
}

export function passportFormatComment(number, country, issued, expires) {
  const iso = countryCode(country);
  const format = passportNumberFormats.get(iso);
  if (!format || !number || /^(?:DOES NOT APPLY|DO NOT KNOW|N\/A|—|-)$/i.test(number.trim())) return '';
  return format[0].test(number.replace(/\s+/gu, '').toUpperCase()) ? ''
    : 'По справочнику страны выдачи ожидается ' + format[1] + '. Сверьте номер с документом.';
}
const geocodingCache = new Map();

function parseBirthPlace(value) {
  const parts = String(value || '').split(',').map(part => part.trim()).filter(Boolean);
  if (parts.length < 2) return null;
  let countryStart = parts.length - 1;
  for (let count = Math.min(4, parts.length - 1); count > 1; count--) {
    const candidate = parts.slice(-count).join(', ');
    if (isoByCountry.has(normalizeCountry(candidate))) { countryStart = parts.length - count; break; }
  }
  const country = parts.slice(countryStart).join(', ');
  const city = stripSettlementTypes(parts[0]);
  const rawRegion = parts.slice(1, countryStart).join(', ').trim();
  const region = notApplicable.test(rawRegion) ? '' : rawRegion;
  return city && country ? { city, region, country, iso: isoByCountry.get(normalizeCountry(country)) || '' } : null;
}

function stripSettlementTypes(value) {
  return String(value || '').replace(/\b(?:city|village|town|settlement|selo|derevnya|stanitsa|khutor|aul|kishlak|gorod)\s+of\b/giu, '')
    .replace(settlementType, ' ').replace(/\s+/gu, ' ').replace(/^[\s,.-]+|[\s,.-]+$/gu, '').trim();
}

function normalizedPlaceName(value) {
  return String(value || '').normalize('NFD').replace(/\p{M}/gu, '').replace(/ё/gu, 'е')
    .replace(/^\s*ST\.?\s+(?=\p{L})/iu, 'SAINT ')
    .replace(/[^\p{L}\p{N}]+/gu, '').toUpperCase();
}

function normalizedRegion(value) {
  return String(value || '').normalize('NFD').replace(/\p{M}/gu, '').replace(/ё/gu, 'е')
    .toLowerCase().replace(/\b(?:region|oblast|oblasts|krai|kray|republic|province|district|territory|autonomous|okrug|county|state|prefecture|department|governorate|the|of)\b/gu, ' ')
    .replace(/[^\p{L}\p{N}]+/gu, ' ').trim().replace(/\s+/gu, ' ');
}

function russianRegionName(value) {
  const direct = normalizeRussianRegion(value, 'RUS');
  if (direct) return direct;
  const pieces = String(value || '').split(/[;|,\-–—]+/u).map(part => normalizeRussianRegion(part, 'RUS')).filter(Boolean);
  return pieces.length && pieces.every(part => part === pieces[0]) ? pieces[0] : '';
}

function closeRegionSpelling(a, b) {
  if (Math.abs(a.length - b.length) > 2 || Math.min(a.length, b.length) < 5) return false;
  let previous = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    const current = [i];
    for (let j = 1; j <= b.length; j++)
      current[j] = Math.min(current[j - 1] + 1, previous[j] + 1, previous[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
    previous = current;
  }
  return previous[b.length] <= 2;
}

export function regionComparisonStatus(region, geocodedRegion, iso) {
  if (!geocodedRegion || !region || notApplicable.test(String(region).trim())) return 'unknown';
  if (iso === 'RU') {
    const entered = russianRegionName(region);
    const found = russianRegionName(geocodedRegion);
    if (!entered || !found) return 'unknown';
    return entered === found ? 'match' : 'mismatch';
  }
  const normalize = value => normalizedRegion(value)
    .replace(/\b(?:merkez|merkezi|municipality|municipal|metropolitan|circular|division|oblast|oblasti)\b/gu, ' ')
    .replace(/\b(?:saint|st)\b/gu, 'st').replace(/\s+/gu, ' ').trim();
  const entered = normalize(region), found = normalize(geocodedRegion);
  if (!entered || !found) return 'unknown';
  if (entered === found) return 'match';
  const a = entered.split(' '), b = found.split(' ');
  // Administrative qualifiers and expanded names may be present on either side.
  if (a.every(word => b.includes(word)) || b.every(word => a.includes(word))) return 'match';
  // Partial overlap, different scripts and short names are insufficient evidence.
  if (closeRegionSpelling(entered, found) || a.some(word => b.includes(word)) || /\p{Script=Cyrillic}/u.test(entered) !== /\p{Script=Cyrillic}/u.test(found)
    || Math.min(entered.length, found.length) < 4) return 'unknown';
  return 'mismatch';
}

function cityQueryVariants(place) {
  const base = place.city.replace(/\s+/gu, ' ').trim();
  const variants = [base];
  if (place.iso === 'RU' && /(?<![CSZK])H/iu.test(base)) {
    const kh = base.replace(/(?<![CSZK])H/giu, 'KH').replace(/\s+/gu, '-');
    if (kh.toUpperCase() !== base.toUpperCase()) variants.push(kh);
  }
  return [...new Set(variants)];
}

function selectPlaceResult(results, city, region, iso) {
  const exact = results.filter(result => normalizedPlaceName(result.name) === normalizedPlaceName(city));
  if (exact.length === 1) return exact[0];
  if (exact.length > 1 && region) {
    const matches = exact.filter(result => regionComparisonStatus(region, result.admin1, result.country_code || iso) === 'match');
    if (matches.length === 1) return matches[0];
  }
  return !exact.length && results.length === 1 ? results[0] : null;
}

async function lookupBirthPlace(place, city) {
  const cacheKey = `${normalizeCountry(place.country)}|${place.iso}|${city.toUpperCase()}`;
  const cached = geocodingCache.get(cacheKey);
  if (cached && cached.expires > Date.now()) return cached.promise;
  if (geocodingCache.size >= 256 && !cached) geocodingCache.delete(geocodingCache.keys().next().value);
  const record = { expires: Infinity, promise: null };
  const promise = (async () => {
    const url = new URL('https://geocoding-api.open-meteo.com/v1/search');
    url.searchParams.set('name', place.iso ? city : `${city}, ${place.country}`);
    url.searchParams.set('count', '10');
    url.searchParams.set('language', 'en');
    if (place.iso) url.searchParams.set('countryCode', place.iso);
    const response = await fetch(url, { signal: AbortSignal.timeout(6000), credentials: 'omit', referrerPolicy: 'no-referrer' });
    if (!response.ok) throw new Error('Open-Meteo: ' + response.status);
    const { results = [] } = await response.json();
    return results.filter(result => (!place.iso || result.country_code === place.iso) && /^PPL/.test(result.feature_code || ''));
  })().then(results => {
    record.expires = Date.now() + 60 * 60 * 1000;
    return results;
  }).catch(() => {
    record.expires = Date.now() + 60 * 1000;
    return [];
  });
  record.promise = promise;
  geocodingCache.set(cacheKey, record);
  return promise;
}

export function addPersonalComments(entries) {
  const all = entries;
  const personal = all.filter(entry => entry.section === 'Personal Information');
  const nameProvided = personal.find(entry => /^Name Provided$/i.test(entry.question));
  const nativeName = personal.find(entry => /^Full Name in Native Alphabet$/i.test(entry.question));
  for (const entry of personal) {
    const question = entry.question.trim();
    const answer = String(entry.answer || '').trim();
    if (/^Full Name in Native Alphabet$/i.test(question)) continue;
    if (/^Name Provided$/i.test(question)) {
      if (/^[А-ЯЁа-яё-]+$/u.test(String(nativeName?.answer || '').trim().split(/\s+/u)[0] || ''))
        recordCheck(entry, 'Написание фамилии по Full Name');
      const nativeDifference = surnameDifferenceComment(answer, nativeName?.answer);
      if (nativeDifference) addLinkedComment(entry, nativeName, nativeDifference,
        'Сверьте написание фамилии с Name Provided.');
    }
    if (/^Date of Birth$/i.test(question) && answer && !notApplicable.test(answer)) {
      const match = answer.match(/^(\d{1,2})\s+([A-Z]+)\s+(\d{4})$/i);
      const months = ['JANUARY','FEBRUARY','MARCH','APRIL','MAY','JUNE','JULY','AUGUST','SEPTEMBER','OCTOBER','NOVEMBER','DECEMBER'];
      if (match) {
        const month = months.indexOf(match[2].toUpperCase());
        const date = new Date(Date.UTC(+match[3], month, +match[1]));
        if (month >= 0 && date.getUTCFullYear() === +match[3] && date.getUTCMonth() === month && date.getUTCDate() === +match[1]) {
          recordCheck(entry, 'Возраст по дате рождения');
          const today = new Date();
          let age = today.getUTCFullYear() - date.getUTCFullYear();
          if (today.getUTCMonth() < month || today.getUTCMonth() === month && today.getUTCDate() < +match[1]) age--;
          if (age > 80) entry.comment = append(entry.comment, 'Возраст по указанной дате рождения превышает 80 лет. Сверьте дату.');
        }
      }
    }
  }

  const sexAndMarital = personal.find(entry => /^Sex \/ Marital Status$/i.test(entry.question));
  if (nameProvided && sexAndMarital) {
    const givenNames = String(nameProvided.answer || '').split(',').slice(1).join(',').trim().split(/[\s-]+/u);
    const givenGender = givenNames.map(nameGender).find(Boolean);
    const sex = String(sexAndMarital.answer || '').split(/[;,/]+/u).map(value => value.trim().toUpperCase())
      .find(value => value === 'MALE' || value === 'FEMALE');
    if (givenGender && sex) recordCheck(sexAndMarital, 'Соответствие имени и пола');
    if (givenGender && sex && givenGender !== sex) {
      addLinkedComment(sexAndMarital, nameProvided, 'Проверьте соответствие имени и указанного пола.',
        'Имя может не соответствовать указанному полу. Проверьте имя и пол.');
    }
  }

  const nationality = personal.find(entry => /^Country\/Region of Origin \(Nationality\)$/i.test(entry.question))?.answer || '';
  const otherNationalityAnswer = personal.find(entry => /Do you hold or have you held any nationality other than the one indicated above on nationality\??/i.test(entry.question));
  const additionalNationalities = /^YES$/i.test(String(otherNationalityAnswer?.answer || '').trim())
    ? personal.filter(entry => /^Other Country\/Region of Origin \(Nationality\)(?: \(\d+\))?$/i.test(entry.question))
      .map(entry => entry.answer || '')
    : [];
  const permanentResidence = personal.find(entry => /Are you a permanent resident of a country\/region other than your country\/region of origin \(nationality\) (?:indicated )?above\??/i.test(entry.question));
  const hasOtherStatus = [otherNationalityAnswer, permanentResidence].some(entry => /^YES$/i.test(String(entry?.answer || '').trim()));
  const isRussianNationality = /\bRUSSIA\b/i.test([nationality, ...additionalNationalities].join(' '));
  const nationalId = personal.find(entry => /^National Identification Number$/i.test(entry.question));
  if (nationalId) {
    const value = String(nationalId.answer || '').trim();
    recordCheck(nationalId, 'Наличие идентификационного номера');
    if (isRussianNationality && !hasOtherStatus && value && !notApplicable.test(value))
      recordCheck(nationalId, 'Длина российского идентификационного номера');
    if (!value || notApplicable.test(value)) nationalId.comment = append(nationalId.comment, 'Не указан. Проверьте номер.');
    if (isRussianNationality && !hasOtherStatus && value && !notApplicable.test(value) && !/^\d{10}$/.test(value.replace(/\s+/gu, ''))) {
      nationalId.comment = append(nationalId.comment, 'Для российского гражданства ожидается 10 цифр. Сверьте номер.');
    }
    const passport = all.find(entry => /^Passport\/Travel Document Type \/ Passport\/Travel Document Number$/i.test(entry.question));
    const passportNumber = String(passport?.answer || '').split(',').slice(-1)[0].trim();
    const idKey = value.toUpperCase().replace(/[^A-Z0-9]/g, '');
    const passportKey = passportNumber.toUpperCase().replace(/[^A-Z0-9]/g, '');
    if (idKey && passportKey && !notApplicable.test(passportNumber)) recordCheck(nationalId, 'Сравнение с номером паспорта');
    if (idKey && passportKey && !notApplicable.test(passportNumber) && idKey === passportKey) {
      nationalId.comment = append(nationalId.comment, 'National Identification Number совпадает с номером паспорта. Проверьте данные.');
    }
  }

  if (/^YES$/i.test(String(otherNationalityAnswer?.answer || '').trim())) {
    const foreignPassportRows = personal.filter(entry => /^Passport Number(?: \(\d+\))?$/i.test(entry.question));
    const countryRows = personal.filter(entry => /^(?:Other Country\/Region of Origin \(Nationality\)(?: \(\d+\))?|Country\/Region(?: \(\d+\))?)$/i.test(entry.question));
    for (let index = 0; index < foreignPassportRows.length; index++) {
      const passportRow = foreignPassportRows[index];
      const answer = String(passportRow.answer || '').trim();
      if (!answer || notApplicable.test(answer)) continue;
      const previousPassportOrder = foreignPassportRows[index - 1]?.order ?? -Infinity;
      const countryRow = countryRows.filter(row => row.order < passportRow.order && row.order > previousPassportOrder).at(-1)
        || (countryRows.length === 1 ? countryRows[0] : null);
      let country = String(countryRow?.answer || '').split(';').map(value => value.trim()).filter(Boolean)[0] || '';
      if (countryRows.length === 1 && /\(\d+\)$/i.test(countryRow?.question || '')) {
        const rowIndex = Number(countryRow.question.match(/\((\d+)\)$/)?.[1] || 0);
        const passportIndex = Number(passportRow.question.match(/\((\d+)\)$/)?.[1] || index + 1);
        const countryList = String(countryRow.answer || '').split(';').map(value => value.trim()).filter(Boolean);
        if (rowIndex === countryList.length && passportIndex <= countryList.length) country = countryList[passportIndex - 1] || country;
      }
      const iso = isoByCountry.get(normalizeCountry(country));
      const format = passportNumberFormats.get(iso);
      const compactNumber = answer.replace(/\s+/gu, '').toUpperCase();
      if (format) recordCheck(passportRow, 'Формат паспорта другого гражданства');
      if (format && !format[0].test(compactNumber)) {
        passportRow.comment = append(passportRow.comment, `Для паспорта страны ${country} по справочнику ожидается ${format[1]}. Сверьте номер с документом.`);
      }
    }
  }

  return personal.find(entry => /^Place of Birth$/i.test(entry.question))
    || personal.find(entry => /^Country\/Region of Birth$/i.test(entry.question))
    || null;
}

export async function checkBirthPlace(entry) {
  const place = parseBirthPlace(entry?.answer);
  if (!place || !/^[\p{L}\p{M}\p{N} .,'()’'-]+$/u.test(place.city) || !/^[\p{L}\p{M}\p{N} .,'()’'-]+$/u.test(place.country)) return;
  const historic = historicalNames.get(nameKey(place.city).toUpperCase());
  if (historic && historic.countries.includes(place.country.toUpperCase())) {
    entry.comment = append(entry.comment, `Возможно, указано историческое название города. Проверьте современное название: ${historic.current}.`);
  }
  // Region verification needs a supplied region. Keep local historical-name checks.
  if (!place.region) return;
  for (const city of cityQueryVariants(place)) {
    const results = await lookupBirthPlace(place, city);
    const result = selectPlaceResult(results, city, place.region, place.iso);
    if (!result) continue;
    recordCheck(entry, 'Open-Meteo (GeoNames): город и страна');
    const admin1 = String(result.admin1 || '').trim();
    if (admin1) recordCheck(entry, 'Open-Meteo (GeoNames): регион рождения');
    const regionStatus = regionComparisonStatus(place.region, admin1, result.country_code || place.iso);
    if (regionStatus === 'mismatch' && normalizedPlaceName(result.name) === normalizedPlaceName(city)) {
      entry.comment = append(entry.comment, `Указанный регион «${place.region}» не совпадает с регионом геобазы «${admin1}». Проверьте регион рождения.`);
    }
    if (normalizedPlaceName(result.name) !== normalizedPlaceName(city)) {
      entry.comment = append(entry.comment, `В геобазе для этого места указано название «${result.name}». Проверьте название города.`);
    }
    return;
  }
}

export async function checkAddressPlace(city, country, region, onChecked = () => {}) {
  const place = parseBirthPlace([city, region && !notApplicable.test(region) ? region : '', country].filter(Boolean).join(','));
  if (!place?.iso || !/^[\p{L}\p{M}\p{N} .,'()’'-]+$/u.test(place.city)) return '';
  const messages = [];
  const historic = historicalNames.get(nameKey(place.city).toUpperCase());
  if (historic && historic.countries.includes(place.country.toUpperCase()))
    messages.push('Возможно, указано историческое название города. Проверьте современное название: ' + historic.current + '.');
  if (!place.region) return messages.join('\n');
  for (const variant of cityQueryVariants(place)) {
    const results = await lookupBirthPlace(place, variant);
    const result = selectPlaceResult(results, variant, place.region, place.iso);
    if (!result) continue;
    onChecked();
    if (normalizedPlaceName(result.name) === normalizedPlaceName(variant)
      && regionComparisonStatus(place.region, result.admin1, result.country_code || place.iso) === 'mismatch')
      messages.push('Указанный регион «' + place.region + '» не совпадает с регионом геобазы «' + result.admin1 + '». Проверьте адрес.');
    if (normalizedPlaceName(result.name) !== normalizedPlaceName(variant))
      messages.push('В геобазе для этого места указано название «' + result.name + '». Проверьте город.');
    break;
  }
  return messages.join('\n');
}

function append(existing, comment) {
  return comment && !String(existing || '').includes(comment) ? [existing, comment].filter(Boolean).join('\n') : existing || '';
}

function digits(value) {
  return String(value || '').replace(/\D/g, '');
}

import { recordCheck } from './check-record.js';
