'use client';

import { trackGoal } from '@/lib/analytics';
import { BOOKING_EVENT, slotFragment } from '@/lib/booking';
import { ArrowIcon } from './ui';

/*
  Время в расписании, по которому можно нажать.

  Раньше расписание было только для чтения: родитель находил удобное время
  и дальше должен был сам перенести его в комментарий формы — или не
  переносил, и администратор спрашивал заново. Теперь касание по времени
  подставляет его в заявку и уводит к форме; всё остальное родитель
  заполняет как обычно. Мест кнопка не бронирует и не обещает — это сказано
  рядом с расписанием и в самой форме.
*/
export function SlotBookButton({
  value,
  time,
  label,
  compact = false,
  dark = false,
  variant = 'pill',
  stretch = false,
}: {
  /** Значение из slotOptions (content/schedule.ts) */
  value: string;
  time: string;
  /** «Понедельник, 19:00» — для программы чтения с экрана */
  label: string;
  compact?: boolean;
  dark?: boolean;
  /**
   * board — крупная тонкая цифра «Табло недели» на тёмной вставке главной
   * (PlanPreview): без рамки и стрелки. Ссылка, цель и событие те же.
   */
  variant?: 'pill' | 'board';
  /**
   * Только для board. Зона нажатия растягивается на ближайшего предка с
   * position: relative — на всю дорожку. Поэтому у самой ссылки не должно
   * быть ни position, ни transform (отсюда и нет .press: сжатие при нажатии
   * сделало бы ссылку опорой для растянутой зоны и схлопнуло бы её).
   */
  stretch?: boolean;
}) {
  /*
    Доступное имя начинается с видимого текста (WCAG 2.5.3): тот, кто управляет
    голосом, говорит «Вт 19:45», а не пересказ. В полном варианте на кнопке
    только время, день виден из строки расписания, поэтому в имени он идёт
    после времени.
  */
  const day = label.split(',')[0]?.trim();
  const accessibleName = compact || !day
    ? `${time} — выбрать время, подставим в заявку`
    : `${time}, ${day} — выбрать время, подставим в заявку`;

  const className =
    variant === 'board'
      ? `inline-flex min-h-11 min-w-[3.1em] items-center justify-end rounded-control text-[2.125rem] leading-none font-extralight tracking-[-0.03em] tabular-nums text-white transition-colors hover:text-lime-300 md:text-[clamp(2.125rem,4vw,3.25rem)] ${stretch ? "after:absolute after:inset-0 after:rounded-inset after:content-[''] hover:after:bg-white/4 active:after:bg-white/8 focus-visible:outline-none focus-visible:after:outline-3 focus-visible:after:-outline-offset-3 focus-visible:after:outline-lime-300" : ''}`
      : `press inline-flex min-h-11 items-center rounded-full border ${compact ? 'gap-1 px-2 text-sm font-medium' : 'gap-2 px-4 text-lg font-light'} ${dark ? 'border-white/40 bg-white/10 text-white hover:bg-white/20' : 'border-brand-300 bg-surface text-ink hover:border-brand-500 hover:bg-brand-50 dark:hover:border-brand-200 dark:hover:bg-brand-900/40'}`;

  return (
    <a
      href={`#${slotFragment(value)}`}
      onClick={(event) => {
        if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
        trackGoal('pick_slot', { slot: value });
        window.dispatchEvent(new CustomEvent(BOOKING_EVENT, { detail: { slot: value } }));
      }}
      data-goal="cta_booking"
      aria-label={accessibleName}
      className={className}
    >
      {time}
      {compact || variant === 'board' ? null : <ArrowIcon size={13} className="text-brand-600 dark:text-brand-200" />}
    </a>
  );
}
