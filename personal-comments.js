const givenNames = new Set(`
adam adil aida aidar aigul aigerim aizada akmal albert aleksandr aleksandra aleksei aleksey alex alexander alexandra alexei alexey
alina aliya alisher anastasia anastasiia anastasiya andrei andrey anna anton antonina artem artiom artur ayana azamat aziz
bakhtiyor boris daniel daniil darya daria denis diana dmitri dmitrii dmitry eduard ekaterina elena elizaveta elmira
evgeni evgenia evgenii evgeniya evgeny fyodor fedor galina gennady georgi georgy grigory igor ilia ilya inna irina ivan
karina katarina kateryna kirill konstantin ksenia kseniia kseniya larisa lev lidiia liliia liudmila lubov liubov lyubov maksim
marina maria mariia mariya mark matvei matvey maxim mikhail nadezhda natalia nataliia nataliya natalya nikita nikolai nikolay
nurbol oleg olena oleksandr oleksandra oleksii olga oksana pavel petr polina pyotr raisa roman rustam sabina semen sergei sergey
sofia sofiia sofiya stanislav svetlana tamara tatiana tatyana timur valeriy valery viktor viktoriia viktoriya vladimir yelena
yulia yuliia yury yurii yuri yuriy yusuf zahra zarina zhanar zhanna zoia zoya
абдулла аида айгуль айгерим айдар акмаль александр александра алексей алина алия алишер анастасия андрей анна антон артем артур
азамат азиз бахтиер борис валерий виктор виктория владимир галина георгий григорий дарья даниил денис диана дмитрий евгений евгения
екатерина елена елизавета жанна зарина зоя игорь илья инна ирина иван карина катерина кирилл константин ксения лариса лев лидия
лилия любовь людмила максим марина мария марк матвей михаил надежда наталия наталья никита николай олег олена олександр ольга
оксана павел петр полина раиса роман рустам сабина светлана тамара татьяна тимур федор эдуард эльмира юлия юрий данило іван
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

const surnameEnding = /(?:chev|chuk|czuk|dze|enko|eva|ev|ian|ic|iuk|ovich|ovych|ov|ova|oglu|shvili|ska|skaya|ski|skiy|sky|son|yan|yuk|zade|чук|дзе|енко|ева|ев|ова|ов|оглу|ская|ский|швили|ян|юк)$/u;
const cyrillic = /\p{Script=Cyrillic}/u;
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
  const parts = String(value || '').split(',').map(part => part.trim());
  if (parts.length !== 2 || !parts.every(Boolean)) return '';
  const [first, second] = parts;
  if (looksLikeGivenName(first) && looksLikeSurname(second)) return 'Проверьте имя и фамилию.';
  return '';
}

function parseBirthPlace(value) {
  const parts = String(value || '').split(',').map(part => part.trim()).filter(Boolean);
  if (parts.length < 2) return null;
  return { city: parts[0], country: parts.slice(1).join(', ') };
}

export function addPersonalComments(entries) {
  const all = entries;
  const personal = all.filter(entry => entry.section === 'Personal Information');
  for (const entry of personal) {
    const question = entry.question.trim();
    const answer = String(entry.answer || '').trim();
    if (/^Full Name in Native Alphabet$/i.test(question)) continue;
    if (answer && cyrillic.test(answer)) {
      entry.comment = append(entry.comment, 'В ответе есть кириллица. Проверьте написание.');
    }
    if (/^Name Provided$/i.test(question)) {
      entry.comment = append(entry.comment, nameOrderComment(answer));
    }
    if (/^Date of Birth$/i.test(question) && answer && !notApplicable.test(answer)) {
      const match = answer.match(/^(\d{1,2})\s+([A-Z]+)\s+(\d{4})$/i);
      const months = ['JANUARY','FEBRUARY','MARCH','APRIL','MAY','JUNE','JULY','AUGUST','SEPTEMBER','OCTOBER','NOVEMBER','DECEMBER'];
      if (match) {
        const month = months.indexOf(match[2].toUpperCase());
        const date = new Date(Date.UTC(+match[3], month, +match[1]));
        if (month >= 0 && date.getUTCFullYear() === +match[3] && date.getUTCMonth() === month && date.getUTCDate() === +match[1]) {
          const today = new Date();
          let age = today.getUTCFullYear() - date.getUTCFullYear();
          if (today.getUTCMonth() < month || today.getUTCMonth() === month && today.getUTCDate() < +match[1]) age--;
          if (age > 80) entry.comment = append(entry.comment, 'Возраст по указанной дате рождения превышает 80 лет. Сверьте дату.');
        }
      }
    }
  }

  const nationality = personal.find(entry => /Country\/Region of Origin \(Nationality\)/i.test(entry.question))?.answer || '';
  const additionalNationality = all.find(entry => /^Country\/Region \(\d+\)$/i.test(entry.question))?.answer || '';
  const isRussianNationality = /\bRUSSIA\b/i.test([nationality, additionalNationality].join(' '));
  const nationalId = personal.find(entry => /^National Identification Number$/i.test(entry.question));
  if (nationalId) {
    const value = String(nationalId.answer || '').trim();
    if (!value || notApplicable.test(value)) nationalId.comment = append(nationalId.comment, 'National Identification Number не указан. Проверьте номер.');
    if (isRussianNationality && value && !notApplicable.test(value) && !/^\d{10}$/.test(value)) {
      nationalId.comment = append(nationalId.comment, 'Для российского гражданства ожидается 10 цифр. Сверьте номер.');
    }
    const passport = all.find(entry => /^Passport\/Travel Document Type \/ Passport\/Travel Document Number$/i.test(entry.question));
    const passportNumber = String(passport?.answer || '').split(',').slice(-1)[0].trim();
    if (value && passportNumber && !notApplicable.test(passportNumber)
      && digits(value) && digits(passportNumber) && digits(value) === digits(passportNumber)) {
      nationalId.comment = append(nationalId.comment, 'National Identification Number совпадает с номером паспорта. Это ошибка — проверьте оба номера.');
    }
  }

  return personal.find(entry => /^Place of Birth$/i.test(entry.question)) || null;
}

export async function checkBirthPlace(entry) {
  const place = parseBirthPlace(entry?.answer);
  if (!place || !/^[\p{L}\p{M} .'-]+$/u.test(place.city) || !/^[\p{L}\p{M} .'-]+$/u.test(place.country)) return;
  const historic = historicalNames.get(nameKey(place.city).toUpperCase());
  if (historic && historic.countries.includes(place.country.toUpperCase())) {
    entry.comment = append(entry.comment, `Возможно, указано историческое название города. Проверьте современное название: ${historic.current}.`);
  }
  const url = new URL('https://geocoding-api.open-meteo.com/v1/search');
  url.searchParams.set('name', `${place.city}, ${place.country}`);
  url.searchParams.set('count', '10');
  url.searchParams.set('language', 'en');
  try {
    const response = await fetch(url, { signal: AbortSignal.timeout(6000) });
    if (!response.ok) return;
    const { results = [] } = await response.json();
    const matchingCountry = results.filter(result => nameKey(result.country) === nameKey(place.country));
    if (matchingCountry.length !== 1) return;
    const result = matchingCountry[0];
    if (nameKey(result.name) !== nameKey(place.city)) {
      entry.comment = append(entry.comment, `В геобазе для этого места указано название «${result.name}». Проверьте название города.`);
    }
  } catch {
    // Network/API failures should not produce a warning on the application.
  }
}

function append(existing, comment) {
  return comment && !String(existing || '').includes(comment) ? [existing, comment].filter(Boolean).join(' ') : existing || '';
}

function digits(value) {
  return String(value || '').replace(/\D/g, '');
}
