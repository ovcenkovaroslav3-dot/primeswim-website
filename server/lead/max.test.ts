import { test } from 'node:test';
import assert from 'node:assert/strict';
import { deliverToMax } from './max.ts';

test('MAX отказ: тело ответа не читается и не попадает в результат', async () => {
  const original = globalThis.fetch;
  let bodyReads = 0;
  globalThis.fetch = async () => ({
    ok: false, status: 400,
    body: null,
    text: async () => { bodyReads += 1; return 'SYNTHETIC_PRIVATE'; },
  }) as unknown as Response;
  try {
    const result = await deliverToMax({
      token: 'synthetic-token', chatId: 'synthetic-chat', baseUrl: 'https://example.invalid',
    }, 'synthetic lead');
    assert.deepEqual(result, { ok: false, reason: 'rejected', detail: 'HTTP 400' });
    assert.equal(bodyReads, 0);
  } finally { globalThis.fetch = original; }
});
