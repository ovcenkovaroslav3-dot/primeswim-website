import { Section, SectionHeading } from '../ui';
import Link from 'next/link';
import { startingPoints, firstLesson } from '@/content/journey';

/*
  Для родителей.

  Здесь снимаются сомнения на входе, а не даются операционные ответы —
  для них есть раздел вопросов ниже. Родитель должен узнать свой случай
  среди четырёх и увидеть, что путь есть при любом уровне ребёнка.

  Ниже — что происходит на первом визите. Порядок здесь настоящий,
  поэтому шаги пронумерованы.
*/
export function Parents({ headingAs = 'h2' }: { headingAs?: 'h1' | 'h2' } = {}) {
  /*
    На своей странице headingAs — h1, и вложенные заголовки без сдвига
    пропустили бы уровень (h1 сразу в h3, минуя h2). На главной headingAs
    остаётся h2, и вложенные уровни те же, что были: h3 и h4.
  */
  const CaseHeading = headingAs === 'h1' ? 'h2' : 'h3';
  const StepHeading = headingAs === 'h1' ? 'h3' : 'h4';

  return (
    <Section id="parents" labelledBy="parents-title" className="bg-surface">
      <SectionHeading
        as={headingAs}
        id="parents-title"
        eyebrow="Родителям"
        /*
          На своей странице это H1, и он повторяет title «Родителям…».
          Запрос «обучение плаванию детей» отдан /plavanie-s-nulya/: если
          вернуть его сюда, две страницы снова будут спорить за одну выдачу.
          На главной блок остаётся коротким H2.
        */
        title={headingAs === 'h1' ? 'Родителям: с каким уровнем можно приходить на плавание' : 'С каким уровнем можно приходить'}
        lead="Практически с любым. Разница только в том, с чего начнётся работа."
      />

      {headingAs === 'h1' ? (
        <nav aria-label="Быстрые ответы родителям" className="mt-6 flex flex-wrap gap-2">
          <Link prefetch={false} href="/blog/pervoe-zanyatie-po-plavaniyu-cheklist/" className="press inline-flex min-h-11 items-center rounded-full border border-hairline px-4 text-sm font-medium text-brand-600 hover:border-brand-500 hover:bg-brand-50 dark:text-brand-200 dark:hover:bg-brand-900/40">Первое занятие</Link>
          <Link prefetch={false} href="/blog/spravka-v-bassein-dlya-rebenka/" className="press inline-flex min-h-11 items-center rounded-full border border-hairline px-4 text-sm font-medium text-brand-600 hover:border-brand-500 hover:bg-brand-50 dark:text-brand-200 dark:hover:bg-brand-900/40">Справка</Link>
          <a href="#faq-missed" className="press inline-flex min-h-11 items-center rounded-full border border-hairline px-4 text-sm font-medium text-brand-600 hover:border-brand-500 hover:bg-brand-50 dark:text-brand-200 dark:hover:bg-brand-900/40">Пропуски и отработки</a>
        </nav>
      ) : null}

      <ul className="mt-10 grid gap-3 sm:mt-14 sm:gap-4 sm:grid-cols-2">
        {startingPoints.map((p, i) => (
          <li
            key={p.id}
            className="reveal rounded-card border border-hairline bg-surface-alt p-6 sm:p-7"
            style={{ ['--reveal-delay' as string]: `${i * 70}ms` }}
          >
            <CaseHeading className="flex items-start gap-3 text-lg font-medium text-ink">
              <span
                aria-hidden="true"
                className="mt-2 size-2 shrink-0 rounded-full bg-brand-500 dark:bg-brand-300"
              />
              {p.situation}
            </CaseHeading>
            <p className="mt-3 pl-5 text-sm leading-relaxed text-ink-soft">
              {p.answer}
            </p>
          </li>
        ))}
      </ul>

      <div className="reveal mt-16 rounded-card bg-abyss-900 p-8 text-white sm:p-10">
        <CaseHeading className="text-xl font-light sm:text-2xl">
          Как проходит первое занятие
        </CaseHeading>

        <ol className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {firstLesson.map((s, i) => (
            <li key={s.id} className="border-t border-white/15 pt-5">
              <p className="text-xs font-medium tracking-[0.2em] text-lime-300/80 tabular-nums">
                {String(i + 1).padStart(2, '0')}
              </p>
              <StepHeading className="mt-3 font-medium text-white">{s.title}</StepHeading>
              <p className="mt-2 text-sm leading-relaxed text-white/65">
                {s.description}
              </p>
            </li>
          ))}
        </ol>
      </div>
    </Section>
  );
}
