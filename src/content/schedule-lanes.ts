import { isEnrollmentDay } from './enrollment.ts';
import { schedule, slotValue, type ScheduleSlot } from './schedule.ts';

/*
  Дорожки «Табло недели» на главной (PlanPreview).

  Табло — это то же расписание, разложенное по дорожкам бассейна: один день —
  одна дорожка, номер дорожки — порядок дня в неделе. Собирается из
  `schedule` и `enrollment`, а не набирается рядом: поменяли время или
  кампанию набора — табло поменялось вместе с формой, подбором и /raspisanie/.

  Значение и подпись каждого времени строятся тем же правилом, что и
  `slotOptions`: кнопка на табло ведёт в ту же запись `#booking-slot-…`, что и
  чипы «Новый набор» на первом экране, и форма узнаёт выбор без перевода.
*/
export type LaneTime = {
  time: string;
  /** Значение из slotOptions: `fri-19:45` */
  value: string;
  /** «Пятница, 19:45» — для программы чтения с экрана */
  label: string;
};

export type ScheduleLane = {
  id: string;
  /** Номер дорожки, с единицы */
  number: number;
  day: string;
  note: string;
  /** День входит в кампанию «Новый набор» */
  enrollment: boolean;
  times: LaneTime[];
};

export function scheduleLanes(slots: readonly ScheduleSlot[] = schedule): ScheduleLane[] {
  return slots.map((slot, index) => ({
    id: slot.id,
    number: index + 1,
    day: slot.day,
    note: slot.note,
    enrollment: isEnrollmentDay(slot.id),
    times: slot.times.map((time) => ({
      time,
      value: slotValue(slot.id, time),
      label: `${slot.day}, ${time}`,
    })),
  }));
}
