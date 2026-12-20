import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, statSync } from 'node:fs';

test('цена абонемента на первом экране указана за занятие, а не за весь абонемент', () => {
  const source = readFileSync(new URL('./Hero.tsx', import.meta.url), 'utf8');
  assert.ok(source.includes('От {rub(lowestSubscription.amount)} за занятие по абонементу'));
  assert.ok(source.includes('{lowestSubscription.title}'), 'Показываем условие тарифа');
  assert.ok(source.includes('Пробное: 45 минут · {rub(trialPrice)}'), 'Цена пробного указана отдельно');
});

test('Прайми 07: отдельные прозрачные форматы и ограничение веса', () => {
  for (const [name, maxBytes] of [
    ['praimi-turn.avif', 30_000],
    ['praimi-turn.webp', 42_000],
    ['praimi-turn-sm.avif', 14_000],
    ['praimi-turn-sm.webp', 17_000],
  ] as const) {
    const file = new URL(`../../../public/media/mascot/${name}`, import.meta.url);
    assert.ok(statSync(file).size <= maxBytes, name);
  }
});
