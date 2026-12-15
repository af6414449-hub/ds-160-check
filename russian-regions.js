// Russian subdivisions, administrative centres and commonly used city names.
const regions = `
Adygea Republic|адыгея|adygea|adygeya
Altai Republic|алтай|altai|altay
Bashkortostan Republic|башкортостан|башкирия|bashkortostan|bashkiria
Buryatia Republic|бурятия|buryatia|buryatiya
Dagestan Republic|дагестан|dagestan
Ingushetia Republic|ингушетия|ingushetia|ingushetiya
Kabardino-Balkarian Republic|кабардино балкария|кабардино балкарск|kabardino balkaria|kabardino balkarsk|кбр
Kalmykia Republic|калмыкия|kalmykia|kalmykiya
Karachay-Cherkess Republic|карачаево черкесия|карачаево черкесск|karachay cherkessia|karachayevo cherkessk|кчр
Karelia Republic|карелия|karelia|kareliya
Komi Republic|коми|komi
Mari El Republic|марий эл|mari el|mariy el
Mordovia Republic|мордовия|mordovia|mordoviya
Sakha Republic|саха|якутия|sakha|yakutia|yakutiya
North Ossetia-Alania Republic|северная осетия|алания|северо осетинская|north ossetia|alania|alaniya|рсо алания
Tatarstan Republic|татарстан|tatarstan
Tuva Republic|тыва|тува|tyva|tuva
Udmurt Republic|удмуртия|удмуртская|udmurtia|udmurtiya|udmurtsk
Khakassia Republic|хакасия|khakassia|khakasiya
Chechen Republic|чечня|чеченская|chechnya|chechensk|chechen
Chuvash Republic|чувашия|чувашская|chuvashia|chuvashiya|chuvashsk
Altai Krai|алтайск|altaysk|altaisk
Zabaykalsky Krai|забайкальск|zabaykalsk|zabaikalsk|transbaikal|transbaikalia
Kamchatka Krai|камчатск|камчатка|kamchatsk|kamchatka
Krasnodar Krai|краснодарск|краснодар|krasnodar|krasnodarsk
Krasnoyarsk Krai|красноярск|krasnoyarsk
Perm Krai|пермск|пермь|perm|permsk
Primorsky Krai|приморск|приморье|primorsky|primorskiy|primorsk|primorye
Stavropol Krai|ставропольск|ставрополь|stavropol|stavropolsk
Khabarovsk Krai|хабаровск|khabarovsk|habarovsk
Amur Region|амурск|амур|amur|amursk
Arkhangelsk Region|архангельск|arkhangelsk|arhangelsk
Astrakhan Region|астраханск|астрахань|astrakhan|astrakhansk
Belgorod Region|белгородск|белгород|belgorod|belgorodsk
Bryansk Region|брянск|bryansk
Vladimir Region|владимирск|владимир|vladimir|vladimirsk
Volgograd Region|волгоградск|волгоград|volgograd|volgogradsk
Vologda Region|вологодск|вологда|vologda|vologodsk
Voronezh Region|воронежск|воронеж|voronezh|voronezhsk
Ivanovo Region|ивановск|иваново|ivanovo|ivanovsk
Irkutsk Region|иркутск|irkutsk
Kaliningrad Region|калининградск|калининград|kaliningrad|kaliningradsk
Kaluga Region|калужск|калуга|kaluga|kaluzhsk
Kemerovo Region|кемеровск|кемерово|кузбасс|kemerovo|kemerovsk|kuzbass
Kirov Region|кировск|киров|kirov|kirovsk
Kostroma Region|костромск|кострома|kostroma|kostromsk
Kurgan Region|курганск|курган|kurgan|kurgansk
Kursk Region|курск|kursk
Leningrad Region|ленинградск|ленинград|ленобл|leningrad|leningradsk
Lipetsk Region|липецк|lipetsk|lipeck
Magadan Region|магаданск|магадан|magadan|magadansk
Moscow Region|московск|мос обл|московская обл|moscow|moskovsk|moskva
Murmansk Region|мурманск|murmansk
Nizhny Novgorod Region|нижегородск|нижний новгород|nizhny novgorod|nizhniy novgorod|nizhegorodsk|nizhny novgorodsk
Novgorod Region|новгородск|великий новгород|novgorod|novgorodsk|veliky novgorod
Novosibirsk Region|новосибирск|novosibirsk
Omsk Region|омск|omsk
Orenburg Region|оренбургск|оренбург|orenburg|orenburgsk
Oryol Region|орловск|орел|oryol|orel|orlovsk
Penza Region|пензенск|пенза|penza|penzensk
Pskov Region|псковск|псков|pskov|pskovsk
Rostov Region|ростовск|ростов на дону|ростов|rostov|rostovsk|rostov on don
Ryazan Region|рязанск|рязань|ryazan|ryazansk
Samara Region|самарск|самара|samara|samarsk
Saratov Region|саратовск|саратов|saratov|saratovsk
Sakhalin Region|сахалинск|сахалин|sakhalin|sakhalinsk
Sverdlovsk Region|свердловск|sverdlovsk
Smolensk Region|смоленск|smolensk
Tambov Region|тамбовск|тамбов|tambov|tambovsk
Tver Region|тверск|тверь|tver|tversk
Tomsk Region|томск|tomsk
Tula Region|тульск|тула|tula|tulsk
Tyumen Region|тюменск|тюмень|tyumen|tumen|tyumensk
Ulyanovsk Region|ульяновск|ulyanovsk|ulianovsk
Chelyabinsk Region|челябинск|челяб|chelyabinsk|cheliabinsk|celjabinsk
Yaroslavl Region|ярославск|ярославль|yaroslavl|yaroslavsk|iaroslavl
Jewish Autonomous Region|еврейск|jewish|yevrey|yevreysk|evreysk
Nenets Autonomous Okrug|ненецк|nenets|nenetsk|nenetsia|нао
Khanty-Mansi Autonomous Okrug|ханты мансийск|ханты мансийский югра|югра|khanty mansi|khanty mansiysk|yugra|хмао
Chukotka Autonomous Okrug|чукотск|чукотка|chukotka|chukotsk
Yamalo-Nenets Autonomous Okrug|ямало ненецк|ямал|yamalo nenets|yamalo nenetsk|yamal|янао
Moscow|москва|moscow city
Saint Petersburg|санкт петербург|петербург|спб|saint petersburg|st petersburg|sankt peterburg
`.trim().split('\n').map((line) => line.split('|'));

function regionKey(value) {
  return String(value ?? '').toLowerCase().replace(/ё/g, 'е')
    .replace(/[^\p{L}]+/gu, ' ').trim().split(' ')
    .filter((word) => !/^(?:г|город|обл|область|области|край|края|респ|республика|республики|регион|автономн\p{L}*|округ|ао|губерния|region|oblast|oblasts|obl|krai|kray|republic|province|autonomous|district|territory|okrug)$/u.test(word))
    .map((word) => word.replace(/ск(?:ая|ой|ую|ие|ий|ого|ому|ом|ое)$/u, 'ск')
      .replace(/sk(?:aya|aja|aia|iy|y|ij|oy)$/u, 'sk'))
    .join(' ');
}

const placeKey = (value) => String(value ?? '').toLowerCase().replace(/ё/g, 'е')
  .replace(/[’‘']/gu, '').replace(/[^\p{L}]+/gu, ' ').trim();

const regionNames = regions.map(([name, ...aliases]) => [name, [name, ...aliases].map(regionKey)]);
const formalRegionNames = new Map(regions.flatMap(([name]) => [
  [placeKey(name), name], [placeKey(name.replace(/ Region$/, ' Oblast')), name],
]));

const cityNames = [
  'Abakan|Абакан', 'Anadyr|Анадырь', 'Anapa|Анапа', 'Angarsk|Ангарск', 'Arkhangelsk|Архангельск',
  'Artem|Артём', 'Astrakhan|Астрахань', 'Barnaul|Барнаул', 'Belgorod|Белгород', 'Biysk|Бийск',
  'Birobidzhan|Биробиджан', 'Blagoveshchensk|Благовещенск', 'Bratsk|Братск', 'Bryansk|Брянск', 'Cheboksary|Чебоксары',
  'Chelyabinsk|Челябинск', 'Cherepovets|Череповец', 'Cherkessk|Черкесск', 'Chita|Чита',
  'Derbent|Дербент', 'Dzerzhinsk|Дзержинск', 'Elektrostal|Электросталь', 'Elista|Элиста',
  'Gelendzhik|Геленджик', 'Gorno-Altaysk|Горно-Алтайск', 'Grozny|Грозный', 'Irkutsk|Иркутск',
  'Ivanovo|Иваново', 'Izhevsk|Ижевск', 'Kaliningrad|Калининград', 'Kaluga|Калуга',
  'Kazan|Казань', 'Kemerovo|Кемерово', 'Khabarovsk|Хабаровск', 'Khanty-Mansiysk|Ханты-Мансийск',
  'Khimki|Химки', 'Kirov|Киров', 'Kislovodsk|Кисловодск', 'Kogalym|Когалым', 'Komsomolsk-on-Amur|Комсомольск-на-Амуре',
  'Kostroma|Кострома', 'Krasnodar|Краснодар', 'Krasnoyarsk|Красноярск', 'Kurgan|Курган',
  'Kursk|Курск', 'Kyzyl|Кызыл', 'Lipetsk|Липецк', 'Lyubertsy|Люберцы', 'Magadan|Магадан', 'Magas|Магас',
  'Magnitogorsk|Магнитогорск', 'Makhachkala|Махачкала', 'Maykop|Майкоп', 'Moscow|Москва',
  'Murmansk|Мурманск', 'Mytishchi|Мытищи', 'Naberezhnye Chelny|Набережные Челны',
  'Nakhodka|Находка', 'Nalchik|Нальчик', 'Naryan-Mar|Нарьян-Мар', 'Neftekamsk|Нефтекамск',
  'Nizhnevartovsk|Нижневартовск', 'Nizhny Novgorod|Нижний Новгород',
  'Nizhny Tagil|Нижний Тагил', 'Norilsk|Норильск', 'Novokuznetsk|Новокузнецк',
  'Novorossiysk|Новороссийск', 'Novosibirsk|Новосибирск', 'Obninsk|Обнинск', 'Omsk|Омск',
  'Orenburg|Оренбург', 'Orsk|Орск', 'Oryol|Орёл', 'Penza|Пенза', 'Perm|Пермь',
  'Petropavlovsk-Kamchatsky|Петропавловск-Камчатский', 'Petrozavodsk|Петрозаводск',
  'Podolsk|Подольск', 'Pskov|Псков', 'Pyatigorsk|Пятигорск', 'Rostov-on-Don|Ростов-на-Дону',
  'Ryazan|Рязань', 'Rybinsk|Рыбинск', 'Saint Petersburg|Санкт-Петербург',
  'Salekhard|Салехард', 'Samara|Самара', 'Saransk|Саранск', 'Saratov|Саратов',
  'Smolensk|Смоленск', 'Sochi|Сочи', 'Stavropol|Ставрополь', 'Sterlitamak|Стерлитамак',
  'Surgut|Сургут', 'Syktyvkar|Сыктывкар', 'Taganrog|Таганрог', 'Tambov|Тамбов',
  'Tolyatti|Тольятти', 'Tomsk|Томск', 'Tula|Тула', 'Tver|Тверь', 'Tyumen|Тюмень',
  'Ufa|Уфа', 'Ulan-Ude|Улан-Удэ', 'Ulyanovsk|Ульяновск', 'Ussuriysk|Уссурийск',
  'Veliky Novgorod|Великий Новгород', 'Vladikavkaz|Владикавказ', 'Vladimir|Владимир',
  'Vladivostok|Владивосток', 'Volgograd|Волгоград', 'Vologda|Вологда', 'Voronezh|Воронеж',
  'Yakutsk|Якутск', 'Yaroslavl|Ярославль', 'Yekaterinburg|Екатеринбург',
  'Yoshkar-Ola|Йошкар-Ола', 'Yuzhno-Sakhalinsk|Южно-Сахалинск',
].map((line) => {
  const [name, russian] = line.split('|');
  return [name, [placeKey(name), placeKey(russian)]];
});

// Exact cities with a unique subject. Ambiguous city names are left to address lookup.
const regionByCity = new Map([
  ['Adygea Republic', 'Maykop'],
  ['Altai Republic', 'Gorno-Altaysk'],
  ['Bashkortostan Republic', 'Neftekamsk|Sterlitamak|Ufa'],
  ['Buryatia Republic', 'Ulan-Ude'],
  ['Dagestan Republic', 'Derbent|Makhachkala'],
  ['Ingushetia Republic', 'Magas'],
  ['Kabardino-Balkarian Republic', 'Nalchik'],
  ['Kalmykia Republic', 'Elista'],
  ['Karachay-Cherkess Republic', 'Cherkessk'],
  ['Karelia Republic', 'Petrozavodsk'],
  ['Komi Republic', 'Syktyvkar'],
  ['Mari El Republic', 'Yoshkar-Ola'],
  ['Mordovia Republic', 'Saransk'],
  ['Sakha Republic', 'Yakutsk'],
  ['North Ossetia-Alania Republic', 'Vladikavkaz'],
  ['Tatarstan Republic', 'Kazan|Naberezhnye Chelny'],
  ['Tuva Republic', 'Kyzyl'],
  ['Udmurt Republic', 'Izhevsk'],
  ['Khakassia Republic', 'Abakan'],
  ['Chechen Republic', 'Grozny'],
  ['Chuvash Republic', 'Cheboksary'],
  ['Altai Krai', 'Barnaul|Biysk'],
  ['Zabaykalsky Krai', 'Chita'],
  ['Kamchatka Krai', 'Petropavlovsk-Kamchatsky'],
  ['Krasnodar Krai', 'Anapa|Gelendzhik|Krasnodar|Novorossiysk|Sochi'],
  ['Krasnoyarsk Krai', 'Krasnoyarsk|Norilsk'],
  ['Perm Krai', 'Perm'],
  ['Primorsky Krai', 'Artem|Nakhodka|Ussuriysk|Vladivostok'],
  ['Stavropol Krai', 'Kislovodsk|Pyatigorsk|Stavropol'],
  ['Khabarovsk Krai', 'Khabarovsk|Komsomolsk-on-Amur'],
  ['Arkhangelsk Region', 'Arkhangelsk'],
  ['Astrakhan Region', 'Astrakhan'],
  ['Belgorod Region', 'Belgorod'],
  ['Bryansk Region', 'Bryansk'],
  ['Vladimir Region', 'Vladimir'],
  ['Volgograd Region', 'Volgograd'],
  ['Vologda Region', 'Cherepovets|Vologda'],
  ['Voronezh Region', 'Voronezh'],
  ['Ivanovo Region', 'Ivanovo'],
  ['Irkutsk Region', 'Angarsk|Bratsk|Irkutsk'],
  ['Kaliningrad Region', 'Kaliningrad'],
  ['Kaluga Region', 'Kaluga|Obninsk'],
  ['Kemerovo Region', 'Kemerovo|Novokuznetsk'],
  ['Kostroma Region', 'Kostroma'],
  ['Kurgan Region', 'Kurgan'],
  ['Kursk Region', 'Kursk'],
  ['Lipetsk Region', 'Lipetsk'],
  ['Magadan Region', 'Magadan'],
  ['Moscow Region', 'Elektrostal|Khimki|Lyubertsy|Podolsk'],
  ['Murmansk Region', 'Murmansk'],
  ['Nizhny Novgorod Region', 'Nizhny Novgorod'],
  ['Novgorod Region', 'Veliky Novgorod'],
  ['Novosibirsk Region', 'Novosibirsk'],
  ['Omsk Region', 'Omsk'],
  ['Orenburg Region', 'Orenburg|Orsk'],
  ['Oryol Region', 'Oryol'],
  ['Penza Region', 'Penza'],
  ['Pskov Region', 'Pskov'],
  ['Rostov Region', 'Rostov-on-Don|Taganrog'],
  ['Ryazan Region', 'Ryazan'],
  ['Samara Region', 'Samara|Tolyatti'],
  ['Saratov Region', 'Saratov'],
  ['Sakhalin Region', 'Yuzhno-Sakhalinsk'],
  ['Sverdlovsk Region', 'Nizhny Tagil|Yekaterinburg'],
  ['Smolensk Region', 'Smolensk'],
  ['Tambov Region', 'Tambov'],
  ['Tver Region', 'Tver'],
  ['Tomsk Region', 'Tomsk'],
  ['Tula Region', 'Tula'],
  ['Tyumen Region', 'Tyumen'],
  ['Ulyanovsk Region', 'Ulyanovsk'],
  ['Chelyabinsk Region', 'Chelyabinsk|Magnitogorsk'],
  ['Yaroslavl Region', 'Rybinsk|Yaroslavl'],
  ['Jewish Autonomous Region', 'Birobidzhan'],
  ['Nenets Autonomous Okrug', 'Naryan-Mar'],
  ['Khanty-Mansi Autonomous Okrug', 'Khanty-Mansiysk|Kogalym|Nizhnevartovsk|Surgut'],
  ['Chukotka Autonomous Okrug', 'Anadyr'],
  ['Yamalo-Nenets Autonomous Okrug', 'Salekhard'],
  ['Moscow', 'Moscow'],
  ['Saint Petersburg', 'Saint Petersburg'],
].flatMap(([region, cities]) => cities.split('|').map((city) => [city, region])));

export function russianRegionForCity(place, addressCountry) {
  if (addressCountry && addressCountry !== 'RUS') return null;
  const city = normalizeRussianCity(place.city, addressCountry);
  if (!addressCountry && place.country !== 'RUSSIA' && !(city && /[а-яё]/iu.test(place.city))) return null;
  return regionByCity.get(city) || '';
}

function oneTypo(left, right) {
  if (Math.abs(left.length - right.length) > 1 || left === right) return false;
  const limit = Math.min(left.length, right.length);
  let first = 0;
  while (first < limit && left[first] === right[first]) first++;
  if (left.length > right.length) return left.slice(first + 1) === right.slice(first);
  if (left.length < right.length) return left.slice(first) === right.slice(first + 1);
  if (left.slice(first + 1) === right.slice(first + 1)) return true;
  return left[first] === right[first + 1] && left[first + 1] === right[first]
    && left.slice(first + 2) === right.slice(first + 2);
}

function matchPlace(places, key, minLength) {
  const exact = places.filter(([, aliases]) => aliases.includes(key));
  if (exact.length || key.length < minLength) return exact.length === 1 ? exact[0][0] : '';
  const near = places.filter(([, aliases]) => aliases.some((alias) => oneTypo(key, alias)));
  return near.length === 1 ? near[0][0] : '';
}

export function normalizeRussianCity(value, country) {
  if (country && country !== 'RUS') return '';
  const key = placeKey(value);
  const minLength = country === 'RUS' ? 4 : /[а-яё]/iu.test(value) ? 5 : Infinity;
  return matchPlace(cityNames, key, minLength);
}

export function normalizeRussianRegion(value, country) {
  if (country && country !== 'RUS') return '';
  const minLength = country || /[а-яё]/iu.test(value) ? 6 : Infinity;
  return formalRegionNames.get(placeKey(value)) || matchPlace(regionNames, regionKey(value), minLength);
}

export function isRussianRegion(value) {
  const key = regionKey(value);
  if (!key) return false;
  if (normalizeRussianRegion(value) || regionNames.some(([, aliases]) => aliases.includes(key))) return true;
  if (key.length < 6) return false;
  return regionNames.filter(([, aliases]) => aliases.some((name) =>
    name.startsWith(key) && key.length >= name.length * 0.65
    || (' ' + key + ' ').includes(' ' + name + ' ') && name.length >= 6)).length === 1;
}

export function inferredPassportCountry(place, region) {
  return !/[,;]/u.test(place || '') && isRussianRegion(region) ? 'RUS' : '';
}
