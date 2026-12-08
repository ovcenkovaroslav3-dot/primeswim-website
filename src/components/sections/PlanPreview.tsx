import { ArrowLink, Section, SectionHeading } from '../ui';
import { GroupPicker } from '../GroupPicker';
import { SlotBookButton } from '../SlotBookButton';
import { TariffBookButton } from '../TariffBookButton';
import { scheduleLanes } from '@/content/schedule-lanes';
import { prices, pricesNote } from '@/content/prices';

const lanes = scheduleLanes();
const formatter = new Intl.NumberFormat('ru-RU');

/*
  Расписание и стоимость рядом — самый нужный блок главной.

  Это два первых вопроса родителя, и раньше ответ на оба лежал за
  переходом: на главной их не было вовсе, только ссылка в общем списке
  разделов. Человек, пришедший с рекламы, должен был догадаться уйти на
  другую страницу — часть уходила вообще.

  Здесь ровно то, что нужно для решения: когда занятия и сколько стоит.
  Всё остальное — недели целиком, оговорки по абонементу, скидки, условия
  переноса — осталось на /raspisanie/ и /price/, куда ведут обе ссылки.
  Блок специально не превращается в третью копию этих страниц: копия
  устареет отдельно от оригинала.

  Данные берутся из тех же файлов, что и полные страницы. Поправить цену
  в одном месте и забыть про главную здесь невозможно.

  ТАБЛО НЕДЕЛИ — 8 декабря 2026, по утверждённому владельцем прототипу.
  Расписание разложено по дорожкам: один день — одна дорожка, номер — порядок
  дня в неделе (content/schedule-lanes.ts). Каждое время — та же ссылка в
  заявку, что у чипов «Новый набор» и на /raspisanie/ (SlotBookButton):
  подставляет время в форму и считает pick_slot. У дорожки с одним временем
  нажимается вся дорожка; у пятницы два времени, и каждое — своя ссылка.

  ТАБЛО ТЁМНОЕ, А СЕКЦИЯ СВЕТЛАЯ. В прототипе тёмной была вся полоса, но
  здесь она стоит между светлой Programs и тёмной CoachPreview: тёмная
  секция целиком дала бы две тёмные полосы подряд и сломала бы чередование
  (см. page.tsx). Поэтому тёмная только вставка — вода с дорожками, — а
  тарифы и подбор под ней на светлом. В табло акцент лаймовый, в тарифах —
  фиолетовый, и залитых кнопок ни там, ни там нет: заливка в секции одна —
  фиолетовая плашка подбора ниже.

  Канаты между дорожками — единственное новое движение (globals.css,
  .board-lane). Сами дорожки от JavaScript не зависят: ждёт появления
  только канат.
*/
export function PlanPreview() {
  return (
    <Section id="plan" labelledBy="plan-title" className="bg-surface [overflow-wrap:anywhere]">
      <SectionHeading
        id="plan-title"
        eyebrow="Когда и сколько"
        title="Расписание и стоимость"
        lead="Занятия проходят в бассейне МГИК. Группу подберём по возрасту и уровню подготовки ребёнка."
      />

      <div className="on-dark mt-10 rounded-card border border-white/10 bg-abyss-950 text-white sm:mt-12">
        <div className="flex flex-col gap-3 px-5 pt-6 sm:px-8 sm:pt-8 md:flex-row md:items-end md:justify-between md:gap-8">
          <div className="min-w-0">
            <h3 className="text-lg leading-snug font-medium text-white">Табло недели</h3>
            <p className="mt-1.5 max-w-[48ch] text-sm leading-relaxed text-white/75">
              Нажмите на время — подставим его в заявку. Свободное место в
              группе подтвердит администратор.
            </p>
          </div>
          <ArrowLink href="/raspisanie/" tone="white" data-goal="cta_schedule" className="shrink-0 self-start md:self-auto">
            Всё расписание
          </ArrowLink>
        </div>

        <ul className="mt-3 p-2 sm:mt-5">
          {lanes.map((lane) => (
            <li
              key={lane.id}
              className="board-lane reveal-draw relative"
              style={{ ['--lane-i' as string]: lane.number - 1 }}
            >
              <div className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-4 px-3 py-4 sm:px-6 md:grid-cols-[2.5rem_minmax(0,1fr)_auto_auto] md:gap-x-6 md:py-5">
                <span aria-hidden="true" className="hidden text-[15px] leading-none font-light tabular-nums text-white/65 md:block">
                  {lane.number}
                </span>
                <span className="col-start-1 row-start-1 min-w-0 md:col-start-2">
                  <span className="block text-lg leading-tight font-medium md:text-xl">{lane.day}</span>
                  <span className="mt-1 block text-sm text-white/70">{lane.note}</span>
                </span>
                {lane.enrollment ? (
                  <span className="col-start-1 row-start-2 mt-2.5 justify-self-start rounded-control bg-lime-400/12 px-2.5 py-2 text-[13px] leading-none font-semibold whitespace-nowrap text-lime-300 md:col-start-3 md:row-start-1 md:mt-0">
                    Новый набор
                  </span>
                ) : null}
                <span className="col-start-2 row-span-2 row-start-1 flex flex-col items-end gap-1 md:col-start-4 md:row-span-1 md:flex-row md:gap-4.5">
                  {lane.times.map((slot) => (
                    <SlotBookButton
                      key={slot.value}
                      value={slot.value}
                      time={slot.time}
                      label={slot.label}
                      variant="board"
                      stretch={lane.times.length === 1}
                    />
                  ))}
                </span>
              </div>
            </li>
          ))}
        </ul>
      </div>

      {/*
        Тарифы сразу под табло: время выбрали — тут же видно, сколько стоит.
        Кнопка та же, что на /price/ (TariffBookButton): подставляет тариф в
        заявку. Имя ссылки начинается с видимого «Записаться» и называет
        тариф — иначе три одинаковых «Записаться» подряд неразличимы на слух.
      */}
      <h3 className="sr-only">Стоимость</h3>
      <ul className="mt-4 grid grid-cols-1 gap-4 md:grid-cols-3">
        {prices.map((price) => (
          <li
            key={price.id}
            className={`flex min-w-0 flex-col rounded-card border bg-surface p-6 ${
              price.featured ? 'border-brand-300 dark:border-brand-400' : 'border-hairline'
            }`}
          >
            <p className="font-medium text-ink">{price.title}</p>
            <p className="mt-3 flex flex-wrap items-baseline gap-x-2 gap-y-1">
              <span
                className={`text-[2.5rem] leading-none font-extralight tracking-[-0.02em] tabular-nums ${
                  price.featured ? 'text-brand-600 dark:text-brand-200' : 'text-ink'
                }`}
              >
                {formatter.format(price.amount)} ₽
              </span>
              {price.unit ? <span className="text-sm text-ink-muted">{price.unit}</span> : null}
            </p>
            <p className="mt-2 text-sm leading-relaxed text-ink-muted">{price.note}</p>
            <div className="mt-auto pt-6">
              <TariffBookButton
                tariff={price.id}
                variant="ghost"
                data-goal="cta_booking"
                aria-label={`Записаться: ${price.title}`}
                className="w-full"
              >
                Записаться
              </TariffBookButton>
            </div>
          </li>
        ))}
      </ul>

      <div className="mt-6 flex flex-col items-start gap-3 md:flex-row md:items-center md:justify-between md:gap-8">
        <p className="max-w-[62ch] text-sm leading-relaxed text-ink-muted">{pricesNote}</p>
        <ArrowLink href="/price/" className="shrink-0">
          Условия оплаты и абонемента
        </ArrowLink>
      </div>

      {/*
        Подбор группы стоит ровно здесь, сразу под табло и тарифами. Время на
        табло и кнопки тарифов ведут в ту же заявку, а подбор — для тех, кто
        ещё не знает, какая группа нужна.

        Раньше между первым экраном и финальной формой не было ничего: родитель прокручивал время, цену,
        тренера, галерею и бассейн — пять экранов — и всё это время
        единственной кнопкой под рукой оставалась липкая панель на телефоне.
        На десктопе не было и её: только кнопка в шапке, которую на прокрутке
        не ищут.

        Именно после расписания и стоимости, а не после тренера или галереи:
        человек только что получил ответ на два вопроса, с которыми пришёл, и
        это первый момент, когда «записаться» — следующий по смыслу шаг, а не
        перебивка. Дальше по странице идут доводы, а не решения.

        Плашка фиолетовая внутри светлой секции, а не отдельной тёмной полосой:
        ритм чередования полос (см. page.tsx) требует, чтобы за двумя светлыми
        секциями шла тёмная — CoachPreview. Своя тёмная полоса перед ней дала
        бы две тёмные подряд и сломала бы разбивку страницы.

        8 октября 2026 плашка стала подбором группы (GroupPicker): то же
        место, тот же цвет и то же обещание, только родитель получает ответ
        сразу, а форма записи открывается уже заполненной. Прямая ссылка к
        заявке осталась в самой плашке — для тех, кто уже решил.
      */}
      <div className="mt-6 sm:mt-8">
        <GroupPicker />
      </div>
    </Section>
  );
}
