import { test } from 'node:test';
import assert from 'node:assert/strict';
import { prepareLeadAttempt, readDeliveredTicket, type LeadAttempt } from './lead-attempt.ts';
const original: LeadAttempt = { id: 'first', payload: 'synthetic A' };
const next = () => 'second';
test('неизменённый повтор после неизвестного результата сохраняет ключ', () => {
  assert.deepEqual(prepareLeadAttempt(original, original.payload, undefined, next), { kind: 'send', attempt: original });
});
test('изменённая заявка требует отдельного подтверждения точного содержимого', () => {
  assert.deepEqual(prepareLeadAttempt(original, 'synthetic B', undefined, next), { kind: 'confirm' });
  assert.deepEqual(prepareLeadAttempt(original, 'synthetic C', 'synthetic B', next), { kind: 'confirm' });
  assert.deepEqual(prepareLeadAttempt(original, 'synthetic B', 'synthetic B', next), { kind: 'send', attempt: { id: 'second', payload: 'synthetic B' } });
});
test('после конфликта ключа требуется отдельное подтверждение и новый ключ', () => {
  const conflict = { ...original, conflict: true };
  assert.deepEqual(prepareLeadAttempt(conflict, original.payload, undefined, next), { kind: 'confirm' });
  assert.deepEqual(prepareLeadAttempt(conflict, original.payload, original.payload, next), { kind: 'send', attempt: { id: 'second', payload: original.payload } });
});
test('успех только при подтверждённом HTTP и корректном номере заявки', () => {
  assert.equal(readDeliveredTicket(true, { ok: true, ticket: '2812-1234' }), '2812-1234');
  for (const data of [null, { ok: true }, { ok: true, ticket: '' }, { ok: false, ticket: '2812-1234' }])
    assert.equal(readDeliveredTicket(true, data), null);
  assert.equal(readDeliveredTicket(false, { ok: true, ticket: '2812-1234' }), null);
});
