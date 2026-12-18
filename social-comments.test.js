import test from 'node:test';
import assert from 'node:assert/strict';
import { socialComment } from './address-comments.js';

test('share and in warnings suggest alternative links or TinyURL', () => {
  for (const [platform, url, path] of [
    ['Facebook', 'https://facebook.com/SHARE/abc', 'SHARE'],
    ['LinkedIn', 'https://linkedin.com/in/example', 'IN'],
  ]) {
    const message = socialComment(platform, url);
    assert.ok(message.includes('/' + path + '/'));
    assert.match(message, /TINYURL/);
  }
});

test('recognizes a platform mismatch despite a mistyped URL scheme', () => {
  assert.match(socialComment('Facebook', 'HTTPA://X.COM/FORNURGL'), /Платформа Facebook не соответствует домену ссылки/);
  assert.equal(socialComment('Twitter', 'https://x.com/FORNURGL'), '');
  assert.equal(socialComment('Facebook', 'https://tinyurl.com/4MK4TMJK'), '');
});

test('Pinterest short links warn about case sensitivity without a domain mismatch', () => {
  for (const url of ['HTTPS://PIN.IT/6KFKQ6ZJU', 'https://pin.it/AbCd123']) {
    const message = socialComment('Pinterest (2)', url);
    assert.match(message, /\/pin\.it\//);
    assert.match(message, /регистру/);
    assert.doesNotMatch(message, /не соответствует домену/);
  }
  assert.equal(socialComment('Pinterest', 'https://pinterest.com/example'), '');
  assert.match(socialComment('Facebook', 'https://pin.it/AbCd123'), /не соответствует домену/);
});

test('Facebook profile.php requires a profile ID', () => {
  assert.match(socialComment('Facebook', 'https://www.facebook.com/PROFILE.PHP'), /нет ID/);
  assert.match(socialComment('Facebook', String.raw`HTTPS://WWW\.FACEBOOK.COM/PROFILE.PHP`), /нет ID/);
  assert.match(socialComment('Facebook', 'https://facebook.com/profile.php?ref=abc'), /нет ID/);
  assert.equal(socialComment('Facebook', 'https://facebook.com/profile.php?id=123456'), '');
  assert.equal(socialComment('Facebook', 'FACEBOOK.COM/PROFILE.PHP? ID=100012260587378'), '');
  assert.equal(socialComment('Facebook', 'FACEBOOK . COM / PROFILE.PHP ? I D = 100012 260587378'), '');
  assert.equal(socialComment('Facebook', 'https://facebook.com/username'), '');
});
