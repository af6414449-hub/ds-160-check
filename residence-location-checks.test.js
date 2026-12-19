import test from 'node:test';
import assert from 'node:assert/strict';
import { addResidenceLocationChecks } from './residence-location-checks.js';

function fixture({ primary = 'RUSSIA', other, resident, home = 'MOSCOW, RUSSIA', post = 'WARSAW, POLAND' } = {}) {
  const rows = [
    ['Country/Region of Origin (Nationality)', primary],
    ['Do you hold or have you held any nationality other than the one indicated above on nationality?', other ? 'YES' : 'NO'],
    ...(other ? [['Other Country/Region of Origin (Nationality) (1)', other]] : []),
    ['Are you a permanent resident of a country/region other than your country/region of origin (nationality) above?', resident ? 'YES' : 'NO'],
    ...(resident ? [['Other Permanent Resident Country/Region', resident]] : []),
    ['Home Address', home], ['Current Location', post],
  ].map(([question, answer]) => ({ question, answer }));
  addResidenceLocationChecks(rows);
  return { home: rows.at(-2), post: rows.at(-1), rows };
}
test('designated posts require nationality and exact city and country', () => {
  assert.ok(!fixture().post.comment);
  assert.ok(!fixture({ post: 'ASTANA, KAZAKHSTAN' }).post.comment);
  assert.ok(fixture({ post: 'ALMATY, KAZAKHSTAN' }).post.comment);
  assert.ok(fixture({ primary: 'KAZAKHSTAN', resident: 'RUSSIA', post: 'WARSAW, POLAND' }).post.comment);
  assert.ok(!fixture({ primary: 'UKRAINE', post: 'KRAKÓW, POLAND' }).post.comment);
});
test('residence permits its country and home is checked only for home address', () => {
  const result = fixture({ resident: 'POLAND', home: 'WARSAW, POLAND' });
  assert.ok(!result.home.comment && !result.post.comment);
  assert.ok(fixture({ home: 'PARIS, FRANCE' }).home.comment);
  assert.ok(!fixture({ other: 'FRANCE', home: 'PARIS, FRANCE', post: 'PARIS, FRANCE' }).home.comment);
});

test('home address warning is independent of submission location and visa category', () => {
  const rows = [
    { question: 'Country/Region of Origin (Nationality)', answer: 'RUSSIA' },
    { question: 'Home Address', answer: 'PARIS, FRANCE' },
    { question: 'Purpose of Trip to the U.S. (1) / Specify', answer: 'A1' },
  ];
  addResidenceLocationChecks(rows);
  assert.match(rows[1].comment, /разрешение на постоянное проживание/);
  assert.match(rows[1].comment, /правильно ли указан адрес/);
});

test('removes legacy linked nationality warnings while keeping the home warning', () => {
  const rows = [
    { question: 'Country/Region of Origin (Nationality)', answer: 'RUSSIA',
      comment: 'Гражданство отличается от страны проживания. Сверьте адрес и статус проживания.' },
    { question: 'Home Address', answer: 'BISHKEK, KYRGYZSTAN',
      comment: 'Страна проживания отличается от гражданства. Сверьте адрес и статус проживания.' },
  ];
  addResidenceLocationChecks(rows);
  assert.ok(!rows[0].comment);
  assert.match(rows[1].comment, /разрешение на постоянное проживание/);
  assert.doesNotMatch(rows[1].comment, /Страна проживания отличается/);
});

test('checks submission location even with multiple residence countries or a city-only answer', () => {
  assert.ok(fixture({ resident: 'CANADA; GERMANY', post: 'MARDRID, SPAIN' }).post.comment);
  assert.ok(fixture({ resident: 'CANADA; GERMANY', post: 'MARDRID' }).post.comment);
  assert.ok(!fixture({ resident: 'CANADA; GERMANY', post: 'BERLIN, GERMANY' }).post.comment);
  assert.ok(!fixture({ resident: 'CANADA; GERMANY', post: 'WARSAW, POLAND' }).post.comment);
});

test('accepts both country-first and city-first submission locations', () => {
  for (const post of ['UNITED ARAB EMIRATES, DUBAI', 'DUBAI, UNITED ARAB EMIRATES']) {
    assert.ok(!fixture({ primary: 'UNITED ARAB EMIRATES', post }).post.comment);
    assert.match(fixture({ primary: 'RUSSIA', post }).post.comment, /Место подачи не совпадает/);
  }
  assert.ok(!fixture({ post: 'POLAND, WARSAW' }).post.comment);
  assert.ok(fixture({ post: 'KAZAKHSTAN, ALMATY' }).post.comment);
});

test('resolves London, England to the UK for submission checks', () => {
  assert.ok(!fixture({ primary: 'UNITED KINGDOM', post: 'LONDON, ENGLAND' }).post.comment);
  assert.match(fixture({ primary: 'RUSSIA', post: 'LONDON, ENGLAND' }).post.comment, /Место подачи не совпадает/);
});

test('checks location when PDF index suffixes have no preceding space', () => {
  const rows = [
    { question: 'Country/Region of Origin (Nationality)', answer: 'RUSSIA' },
    { question: 'Do you hold or have you held any nationality other than the one indicated above on nationality?', answer: 'YES' },
    { question: 'Other Country/Region of Origin (Nationality)(1)', answer: 'CANADA' },
    { question: 'Are you a permanent resident of a country/region other than your country/region of origin (nationality) above?', answer: 'YES' },
    { question: 'Other Permanent Resident Country/Region(1)', answer: 'GERMANY' },
    { question: 'Current Location', answer: 'MADRID, SPAIN' },
  ];
  addResidenceLocationChecks(rows);
  assert.match(rows.at(-1).comment, /Место подачи/);
});
test('recognizes split address and avoids guesses with incomplete data', () => {
  const rows = fixture({ home: 'PARIS, FRANCE' }).rows;
  const home = rows.find(row => row.question === 'Home Address');
  home.answer = '10 RUE DE PARIS';
  home.comment = '';
  addResidenceLocationChecks(rows, [
    { order: 1, question: 'Home Address', answer: home.answer },
    { order: 2, question: 'City', answer: 'PARIS' },
    { order: 3, question: 'Country/Region', answer: 'FRANCE' },
  ]);
  assert.ok(!home.comment); // No matching source order, no country inferred from street.
  home.order = 1;
  addResidenceLocationChecks(rows, [{ order: 1, question: 'Home Address', answer: home.answer },
    { order: 2, question: 'City', answer: 'PARIS' }, { order: 3, question: 'Country/Region', answer: 'FRANCE' }]);
  assert.ok(home.comment);
  assert.ok(!fixture({ primary: 'UNKNOWN', home: 'PARIS, FRANCE' }).home.comment);
});
