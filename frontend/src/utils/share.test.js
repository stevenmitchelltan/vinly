import { test } from 'node:test';
import assert from 'node:assert/strict';
import { APP_URL, getShareData, shareContent } from './share.js';

test('app sharing always uses the public homepage', () => {
  assert.equal(getShareData().url, APP_URL);
  assert.equal(new URL(getShareData().url).search, '');
});

test('wine sharing includes only the wine ID and a useful message', () => {
  const data = getShareData({ id: 'wine & rosé', name: 'Rosé', supermarket: 'HEMA' });
  const url = new URL(data.url);
  assert.deepEqual([...url.searchParams], [['wine', 'wine & rosé']]);
  assert.equal(url.origin + url.pathname, APP_URL);
  assert.match(data.text, /Rosé bij HEMA/);
  assert.equal(data.title, 'Rosé | Vinly');
});

test('native sharing receives the complete payload', async () => {
  const data = getShareData();
  let received;
  assert.equal(await shareContent(data, { share: async value => { received = value; } }), 'shared');
  assert.deepEqual(received, data);
});

test('unsupported browsers and unavailable share targets use the fallback', async () => {
  assert.equal(await shareContent(getShareData(), {}), 'fallback');
  assert.equal(await shareContent(getShareData(), {
    canShare: () => false,
    share: () => assert.fail('unsupported data must not be shared'),
  }), 'fallback');
});

test('dismissing the native sheet is silent', async () => {
  assert.equal(await shareContent(getShareData(), {
    share: async () => { throw new DOMException('Cancelled', 'AbortError'); },
  }), 'cancelled');
});

test('permission and platform errors still let users copy the link', async () => {
  assert.equal(await shareContent(getShareData(), {
    share: async () => { throw new DOMException('Blocked', 'NotAllowedError'); },
  }), 'fallback');
  assert.equal(await shareContent(getShareData(), {
    canShare: () => { throw new Error('Unsupported environment'); },
    share: async () => {},
  }), 'fallback');
});
