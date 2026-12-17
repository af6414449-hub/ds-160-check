import test from 'node:test';
import assert from 'node:assert/strict';
import { socialDisplay, addSocialLengthChecks } from './social-display.js';
import { addAddressComments } from './address-comments.js';

test('uses the supplied platform as the label and NONE only for no main networks', () => {
  assert.deepEqual(socialDisplay('Instagram', 'profile', { index: '1' }), { question: 'Instagram (1)', answer: 'profile' });
  assert.deepEqual(socialDisplay('Нанно', 'Нони', { index: '2' }), { question: 'Нанно (2)', answer: 'Нони' });
  assert.deepEqual(socialDisplay('VKontakte (VK)', 'profile', { index: '2' }), { question: 'VKontakte (VK) (2)', answer: 'profile' });
  assert.deepEqual(socialDisplay('NO', '', { index: '1', noMainNetworks: true }), { question: 'Social Media', answer: 'NONE' });
  assert.deepEqual(socialDisplay('Нанно', 'Нони', { additional: true, index: '1' }), { question: 'Нанно (1)', answer: 'Нони' });
});

test('checks the CEAC identifier limits for each main and additional network', () => {
  const rows = [
    { socialMedia: true, socialIdentifier: 'x'.repeat(49) },
    { socialMedia: true, socialIdentifier: 'x'.repeat(50) },
    { socialMedia: true, socialAdditional: true, socialIdentifier: 'x'.repeat(41) },
    { socialMedia: true, socialAdditional: true, socialIdentifier: '' },
  ];
  addSocialLengthChecks(rows);
  assert.equal(rows[0].comment, undefined);
  assert.match(rows[1].comment, /50 символов/);
  assert.match(rows[2].comment, /40 символов/);
  assert.equal(rows[3].checks, undefined);
});

test('keeps separate comments on separate lines in the same field', () => {
  const identifier = 'https://facebook.com/share/'.padEnd(50, 'x');
  const entry = { question: 'Facebook (1)', answer: identifier, order: 1, section: 'Address', socialMedia: true, socialIdentifier: identifier };
  addSocialLengthChecks([entry]);
  addAddressComments([entry], [
    { question: 'Home Address', answer: '', order: 0 },
    { question: 'Social Media Provider/Platform (1)', answer: 'Facebook', order: 1 },
    { question: 'Social Media Identifier', answer: identifier, order: 2 },
  ]);
  assert.match(entry.comment, /50 символов.*\nСсылки формата \/SHARE\//);
});
