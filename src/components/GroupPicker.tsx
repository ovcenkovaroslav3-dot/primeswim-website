'use client';

import { useEffect, useRef, useState } from 'react';

import { ageOptions, programs } from '@/content/programs';
import { slotOptions } from '@/content/schedule';
import { trackGoal } from '@/lib/analytics';
import { requestBooking } from '@/lib/booking';
import {
  daysLabels,
  goalLabels,
  levelLabels,
  matchGroup,
  summarizeAnswers,
  type DaysPreference,
  type PickerAnswers,
  type SwimGoal,
  type SwimLevel,
} from '@/lib/group-match';

/*
  «Подберём группу за четыре вопроса» (до 26 ноября 2026 было «за 30
  секунд»: обещание времени заменено тем, что можно сосчитать — шагов
  четыре).

  Стоит на месте прежней фиолетовой плашки «Подберём группу по возрасту и
  уровню подготовки» после расписания и цен — и говорит то же самое, только
  делом: четыре вопроса по одному касанию, без клавиатуры. Длина страницы не
  выросла, ритм светлых и тёмных полос не тронут.

  Зачем он вообще. Родитель, который не знает, «с нуля» его ребёнку или
  «техника», и не понимает, какая группа подойдёт, раньше мог только
  написать и ждать ответа. Теперь он за полминуты получает направление и
  время, а форма записи открывается уже заполненной: возраст, направление,
  удобное время. Заявка становится короче, а школа получает её с ответами.

  Чего здесь нет. Свободных мест, «осталось 2 места» и прочего давления: этих
  данных у сайта нет. Результат так и говорит — место подтвердит
  администратор. Кнопка «Сразу к заявке» оставлена для тех, кто уже решил,
  чтобы подбор не встал лишней ступенькой перед формой.

  Подбор сам ничего не отправляет и персональных данных не собирает —
  телефон и имя родитель вводит только в форме, под согласием.
*/

type Step = 'age' | 'level' | 'goal' | 'days';
const steps: Step[] = ['age', 'level', 'goal', 'days'];

const questions: Record<Step, string> = {
  age: 'Сколько лет ребёнку?',
  level: 'Как ребёнок чувствует себя в воде?',
  goal: 'Главная цель занятий?',
  days: 'Какие дни удобнее?',
};

const choices: Record<Step, { value: string; label: string }[]> = {
  age: ageOptions,
  level: (Object.keys(levelLabels) as SwimLevel[]).map((value) => ({
    value,
    label: levelLabels[value],
  })),
  goal: (Object.keys(goalLabels) as SwimGoal[]).map((value) => ({
    value,
    label: goalLabels[value],
  })),
  days: (Object.keys(daysLabels) as DaysPreference[]).map((value) => ({
    value,
    label: daysLabels[value],
  })),
};

const chipClass =
  'press min-h-12 rounded-control border border-white/25 bg-white/5 px-3 py-3 text-left text-base text-white sm:px-4 hover:border-lime-300 hover:bg-white/10';

export function GroupPicker() {
  const [answers, setAnswers] = useState<Partial<PickerAnswers>>({});
  const [index, setIndex] = useState(0);
  const [slot, setSlot] = useState('');
  const headingRef = useRef<HTMLParagraphElement>(null);
  const moved = useRef(false);
  const started = useRef(false);

  const done = index >= steps.length;
  const askAboutAge = index > 0 && answers.age === 'under-7';
  const match = done ? matchGroup(answers as PickerAnswers, slotOptions) : null;
  const program = match ? programs.find((p) => p.id === match.program) : null;

  /*
    После каждого ответа фокус переходит на новый вопрос: иначе он остаётся
    на кнопке, которой в разметке уже нет, и клавиатура с программой чтения
    теряют место. При первой отрисовке фокус не трогаем — страница не должна
    сама прыгать к подбору.
  */
  useEffect(() => {
    if (moved.current) headingRef.current?.focus({ preventScroll: true });
  }, [index]);

  useEffect(() => {
    if (match) trackGoal('quiz_complete', { program: match.program, days: answers.days });
    // цель — один раз на показ результата, а не на каждую перерисовку
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [done]);

  const answer = (step: Step, value: string) => {
    if (!started.current) {
      started.current = true;
      trackGoal('quiz_start');
    }
    moved.current = true;
    setAnswers((a) => step === 'age' ? { age: value } : { ...a, [step]: value });
    setIndex((i) => i + 1);
  };

  const restart = () => {
    moved.current = true;
    setAnswers({});
    setSlot('');
    setIndex(0);
  };

  const book = () => {
    trackGoal('quiz_to_form', match ? { program: match.program } : undefined);
    requestBooking({
      age: answers.age,
      program: askAboutAge ? '' : match?.program,
      slot: askAboutAge ? '' : match ? slot : undefined,
      note: askAboutAge ? 'Хочу уточнить возможность занятий до 7 лет.' : match?.summary ?? summarizeAnswers(answers),
    });
  };

  return (
    <div
      id="podbor"
      className="reveal mt-4 scroll-mt-24 rounded-card bg-brand-600 p-5 text-white sm:p-9"
    >
      <div className="flex flex-col gap-2 md:flex-row md:items-baseline md:justify-between md:gap-6">
        <h3 className="text-xl leading-snug font-light sm:text-2xl">
          Подберём группу за четыре вопроса
        </h3>
        <a
          href="#booking"
          onClick={(event) => {
            if (!answers.age || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
            event.preventDefault();
            book();
          }}
          data-goal="cta_booking"
          className="inline-flex min-h-11 items-center text-sm font-medium text-white/80 link-draw underline-offset-4 hover:text-white"
        >
          Уже решили? Сразу к заявке
        </a>
      </div>

      {askAboutAge ? (
        <div className="mt-6">
          <p ref={headingRef} tabIndex={-1} className="text-base font-medium outline-none">
            Обычно набираем с 7 лет, но возможны исключения. Администратор уточнит, подойдёт ли ребёнку группа.
          </p>
          <div className="mt-4 flex flex-wrap gap-3">
            <button type="button" onClick={book} data-goal="cta_booking" className={chipClass}>Уточнить у администратора</button>
            <button type="button" onClick={restart} className="min-h-11 text-sm link-draw">Изменить возраст</button>
          </div>
        </div>
      ) : !done ? (
        <div className="mt-6">
          <div className="flex items-center justify-between gap-4">
            <p
              ref={headingRef}
              tabIndex={-1}
              id="podbor-question"
              className="text-base font-medium outline-none sm:text-lg"
            >
              {questions[steps[index]]}
            </p>
            <span className="shrink-0 text-xs tabular-nums text-white/60">
              {index + 1} из {steps.length}
            </span>
          </div>
          {/* полоса шагов: видно, что вопросов немного и сколько осталось */}
          <div aria-hidden="true" className="mt-3 grid grid-cols-4 gap-1.5">
            {steps.map((step, i) => (
              <span key={step} className="relative h-1 overflow-hidden rounded-full bg-white/20">
                <span
                  className={`quiz-fill absolute inset-0 origin-left rounded-full bg-lime-300 ${i <= index ? 'scale-x-100' : 'scale-x-0'}`}
                />
              </span>
            ))}
          </div>

          <div
            key={steps[index]}
            role="group"
            aria-labelledby="podbor-question"
            className={`quiz-options mt-5 grid gap-2.5 ${
              steps[index] === 'age' ? 'grid-cols-2 sm:grid-cols-3' : 'sm:grid-cols-3'
            }`}
          >
            {choices[steps[index]].map((choice, i) => (
              <button
                key={choice.value}
                type="button"
                style={{ ['--i' as string]: i }}
                onClick={() => answer(steps[index], choice.value)}
                className={chipClass}
              >
                {choice.label}
              </button>
            ))}
          </div>

          {index > 0 ? (
            <button
              type="button"
              onClick={() => {
                moved.current = true;
                setIndex((i) => Math.max(0, i - 1));
              }}
              className="mt-4 min-h-11 text-sm text-white/70 link-draw underline-offset-4 hover:text-white"
            >
              ← Назад
            </button>
          ) : null}
        </div>
      ) : match && program ? (
        <div className="mt-6" role="status">
          <p
            ref={headingRef}
            tabIndex={-1}
            className="text-xs font-medium tracking-[0.2em] text-white/60 uppercase outline-none"
          >
            Вам подойдёт
          </p>
          <p className="mt-2 text-2xl leading-tight font-normal text-lime-300 sm:text-3xl">
            {program.title}
          </p>
          <p className="mt-3 max-w-[60ch] leading-relaxed text-white/85">{match.reason}</p>
          {match.ageNote ? (
            <p className="mt-3 max-w-[60ch] text-sm leading-relaxed text-white/85">
              {match.ageNote}
            </p>
          ) : null}

          <fieldset className="mt-6">
            <legend className="text-sm text-white/70">
              Когда идут занятия — выберите удобное время, мы подставим его в заявку:
            </legend>
            <div className="mt-3 flex flex-wrap gap-2">
              {match.slots.map((option) => {
                const active = slot === option.value;
                return (
                  <button
                    key={option.value}
                    type="button"
                    aria-pressed={active}
                    aria-label={option.label}
                    onClick={() => setSlot(active ? '' : option.value)}
                    className={`press min-h-11 rounded-full border px-4 text-sm tabular-nums ${
                      active
                        ? 'border-lime-300 bg-lime-300 text-abyss-950'
                        : 'border-white/30 text-white hover:border-lime-300'
                    }`}
                  >
                    {option.short}
                  </button>
                );
              })}
            </div>
          </fieldset>

          <p className="mt-4 text-sm leading-relaxed text-white/70">
            Свободное место и точную группу подтвердит администратор, когда
            перезвонит.
          </p>

          <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:items-center">
            <button
              type="button"
              onClick={book}
              data-goal="cta_booking"
              className="lift inline-flex min-h-13 items-center justify-center rounded-control bg-white px-7 py-3.5 text-base font-semibold text-abyss-900 hover:bg-lime-100"
            >
              Записаться на пробное
            </button>
            <button
              type="button"
              onClick={restart}
              className="min-h-11 text-sm text-white/70 link-draw underline-offset-4 hover:text-white"
            >
              Пройти заново
            </button>
          </div>
        </div>
      ) : null}
    </div>
  );
}
