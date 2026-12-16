import test from 'node:test';
import assert from 'node:assert/strict';
import { socialDisplay } from './social-display.js';

test('keeps recognized platforms and uses generic labels for unknown ones', () => {
  assert.deepEqual(socialDisplay('Instagram', 'profile', { index: '1' }), { question: 'Instagram (1)', answer: 'profile' });
  assert.deepEqual(socialDisplay('Нанно', 'Нони', { index: '2' }), { question: 'Social Media (2)', answer: 'Нанно; Нони' });
  assert.deepEqual(socialDisplay('Нанно', '', { additional: true, index: '1' }), { question: 'Additional Social Media (1)', answer: 'Нанно' });
});
