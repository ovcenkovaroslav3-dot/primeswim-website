import { loraItalic } from '@/lib/accent-font';
import imageLoader from '@/lib/image-loader';
import { ArrowLink, ButtonLink } from '../ui';

const steps = [
  {
    title: 'Подберём группу',
    text: 'Оставьте заявку. Администратор подберёт группу по возрасту и уровню ребёнка и согласует время.',
  },
  {
    title: 'Соберите сумку',
    text: 'Плавки или купальник, шапочка, очки, шлёпанцы, полотенце, мыло и мочалка.',
  },
  {
    title: 'Приходите на пробное',
    text: '45 минут в группе с тренером.',
    note: 'Пробное оплачивается отдельно и не входит в абонемент.',
  },
];

export function FirstLesson() {
  return (
    <section id="first-lesson" aria-labelledby="first-lesson-title" className="bg-surface px-4 pt-14 sm:px-6 sm:pt-16 md:pt-24 [overflow-wrap:anywhere]">
      <div className="mx-auto w-full max-w-6xl">
        <p className={`text-sm text-brand-600 italic ${loraItalic.className}`}>Первый визит в МГИК</p>
        <h2 id="first-lesson-title" className="mt-3 text-3xl leading-[1.08] font-normal tracking-[-0.02em] text-balance sm:text-4xl">
          Первое занятие: три шага
        </h2>
        <p className="mt-3 max-w-prose leading-relaxed text-ink-soft">
          Что сделать до визита и чего ждать в бассейне МГИК.
        </p>

        <ol className="mt-6 grid gap-3 sm:gap-4 md:grid-cols-3">
          {steps.map((step, i) => (
            <li key={step.title} className="grid min-w-0 grid-cols-[auto_minmax(0,1fr)] items-start gap-x-3 rounded-card border border-hairline bg-surface-alt p-4 md:block md:p-5 lg:p-6">
              <span aria-hidden="true" className="inline-grid size-9 shrink-0 place-items-center rounded-control bg-brand-600/10 text-sm font-semibold tabular-nums text-brand-600 md:size-11">
                0{i + 1}
              </span>
              <div className="min-w-0 md:mt-4">
                <h3 className="text-lg leading-snug font-semibold text-ink">{step.title}</h3>
                <p className="mt-1.5 text-sm leading-relaxed text-ink-soft sm:text-base">{step.text}</p>
                {step.note ? <p className="mt-2 text-sm leading-relaxed text-ink-soft">{step.note}</p> : null}
              </div>
            </li>
          ))}
        </ol>

        <div className="mt-5 flex items-center gap-2.5 rounded-inset bg-brand-600/5 px-3 py-2.5 sm:gap-4 sm:px-4">
          <picture className="block w-12 shrink-0 sm:w-16">
            <source type="image/avif" srcSet={imageLoader({ src: '/media/mascot/orca-3d-sm.avif' })} />
            <img src={imageLoader({ src: '/media/mascot/orca-3d-sm.webp' })} alt="" width={760} height={760} loading="lazy" decoding="async" className="block h-auto w-full" />
          </picture>
          <div className="min-w-0">
            <p className="text-sm font-semibold text-brand-600 sm:text-base">На пробное справка не обязательна.</p>
            <p className="mt-0.5 text-sm leading-snug text-ink-soft">Для дальнейших занятий пришлите справку от педиатра администратору в чат.</p>
          </div>
        </div>

        <div className="mt-6 flex flex-col items-stretch gap-3 sm:flex-row sm:flex-wrap sm:items-center sm:gap-x-6">
          <ButtonLink href="#booking" data-goal="cta_booking">Записаться на пробное</ButtonLink>
          <ArrowLink href="/blog/pervoe-zanyatie-po-plavaniyu-cheklist/" className="min-h-11 self-center">Чек-лист первого занятия</ArrowLink>
        </div>
      </div>
    </section>
  );
}
