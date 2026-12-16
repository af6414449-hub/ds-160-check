import test from 'node:test';
import assert from 'node:assert/strict';
import { socialComment } from './address-comments.js';

test('recognizes a platform mismatch despite a mistyped URL scheme', () => {
  assert.match(socialComment('Facebook', 'HTTPA://X.COM/FORNURGL'), /Платформа Facebook не соответствует домену ссылки/);
  assert.equal(socialComment('Twitter', 'https://x.com/FORNURGL'), '');
  assert.equal(socialComment('Facebook', 'https://tinyurl.com/4MK4TMJK'), '');
});
