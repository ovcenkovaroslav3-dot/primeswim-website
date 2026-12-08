import assert from 'node:assert/strict';
import { test } from 'node:test';

import { enrollmentDayIds } from './enrollment.ts';
import { schedule, slotOptions } from './schedule.ts';
import { scheduleLanes } from './schedule-lanes.ts';
import { parseBookingFragment, slotFragment } from '../lib/booking.ts';

test('табло: одна дорожка на день расписания, номера по порядку', () => {
  const lanes = scheduleLanes();
  assert.deepEqual(lanes.map((lane) => lane.id), schedule.map((slot) => slot.id));
  assert.deepEqual(lanes.map((lane) => lane.number), schedule.map((_, i) => i + 1));
});

test('табло: каждое время — тот же вариант записи, что в форме', () => {
  const times = scheduleLanes().flatMap((lane) => lane.times);
  assert.deepEqual(
    times.map(({ value, label }) => ({ value, label })),
    slotOptions.map(({ value, label }) => ({ value, label })),
  );
  const options = { slots: slotOptions.map((option) => option.value), tariffs: [], programs: [] };
  for (const { value } of times) {
    assert.deepEqual(parseBookingFragment(slotFragment(value), options), { slot: value }, value);
  }
});

test('табло: «Новый набор» ровно на днях кампании', () => {
  const flagged = scheduleLanes().filter((lane) => lane.enrollment).map((lane) => lane.id);
  assert.deepEqual(flagged, [...enrollmentDayIds]);
});

test('табло: у дня с двумя группами две отдельные кнопки времени', () => {
  const friday = scheduleLanes().find((lane) => lane.id === 'fri');
  assert.deepEqual(friday?.times.map((t) => t.value), ['fri-19:00', 'fri-19:45']);
});

test('табло строится из переданного расписания, а не из копии', () => {
  const lanes = scheduleLanes([{ id: 'tue', day: 'Вторник', short: 'Вт', times: ['18:00'], note: 'Проба' }]);
  assert.deepEqual(lanes, [{
    id: 'tue', number: 1, day: 'Вторник', note: 'Проба', enrollment: true,
    times: [{ time: '18:00', value: 'tue-18:00', label: 'Вторник, 18:00' }],
  }]);
});
