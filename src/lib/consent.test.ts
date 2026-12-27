import assert from 'node:assert/strict';
import test from 'node:test';
import { readConsent, writeConsent, subscribeConsent } from './consent.ts';

test('withdrawal is effective when localStorage write is blocked and a subsequent tab change wins', () => {
  const previous = Object.getOwnPropertyDescriptor(globalThis, 'window');
  let stored = 'granted';
  let blocked = true;
  const target = Object.assign(new EventTarget(), { localStorage: {
    getItem: () => stored,
    setItem: (_key: string, value: string) => { if (blocked) throw new Error('blocked'); stored=value; },
  } });
  Object.defineProperty(globalThis, 'window', { configurable: true, value: target });
  const stop = subscribeConsent(() => {});
  try {
    assert.equal(readConsent(), 'granted');
    writeConsent('denied');
    assert.equal(readConsent(), 'denied');
    assert.equal(stored, 'granted');
    target.dispatchEvent(Object.assign(new Event('storage'), { key:'irrelevant' }));
    assert.equal(readConsent(), 'denied');
    blocked=false; stored='granted';
    target.dispatchEvent(Object.assign(new Event('storage'), { key:'primeswim:analytics-consent' }));
    assert.equal(readConsent(), 'granted');
    writeConsent('denied');
    assert.equal(stored,'denied');
  } finally {
    stop();
    if (previous) Object.defineProperty(globalThis, 'window', previous);
    else Reflect.deleteProperty(globalThis, 'window');
  }
});
