import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

test('цена абонемента на первом экране указана за занятие, а не за весь абонемент', () => {
  const source = readFileSync(new URL('./Hero.tsx', import.meta.url), 'utf8');
  assert.ok(source.includes('От {rub(lowestSubscription.amount)} за занятие по абонементу'));
  assert.ok(source.includes('{lowestSubscription.title}'), 'Показываем условие тарифа');
  assert.ok(source.includes('Пробное: 45 минут · {rub(trialPrice)}'), 'Цена пробного указана отдельно');
});
