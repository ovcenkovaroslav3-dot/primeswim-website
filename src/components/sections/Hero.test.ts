import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

test('цена абонемента на первом экране указана за занятие, а не за весь абонемент', () => {
  const source = readFileSync(new URL('./Hero.tsx', import.meta.url), 'utf8');
  assert.ok(source.includes('дальше от {rub(fromPrice)} за занятие в абонементе'));
});
