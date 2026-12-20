import { Breadcrumbs } from '@/components/Breadcrumbs';
import { BlogTeaser } from '@/components/sections/BlogTeaser';
import { FinalCta } from '@/components/sections/FinalCta';
import { Pool } from '@/components/sections/Pool';
import { Training } from '@/components/sections/Training';
import { StructuredData } from '@/components/StructuredData';
import { ButtonLink } from '@/components/ui';
import { prices } from '@/content/prices';
import { pageMetadata, seo } from '@/content/seo';

export const metadata = pageMetadata(seo.pool);

/*
  Бассейн и устройство занятия. «Что происходит в эти 45 минут» стоит
  здесь же: родитель, который смотрит, куда придёт ребёнок, тем же
  заходом узнаёт, как пройдёт занятие.
*/
export default function PoolPage() {
  const trial = prices.find((price) => price.id === 'trial');
  const trialPrice = trial ? new Intl.NumberFormat('ru-RU').format(trial.amount) : null;

  return (
    <>
      {/*
        Карточка организации размечена и здесь, а не только на главной.
        Это страница места: по запросам вида «бассейн МГИК» в выдачу
        попадает именно она, и поиск должен видеть адрес и координаты
        на той самой странице, которую показывает. Идентификатор у
        разметки общий с главной, поэтому вторая организация из этого
        не появляется — это одна и та же школа, описанная дважды.
      */}
      <StructuredData />
      <div className="mx-auto w-full max-w-[75rem] px-4 pt-10 sm:px-6">
        <Breadcrumbs
          items={[
            { label: 'Главная', href: '/' },
            { label: 'Бассейн' },
          ]}
        />
      </div>

      <Pool
        headingAs="h1"
        introAction={
          <div className="mt-6">
            <p className="max-w-[62ch] text-sm leading-relaxed text-white/80">
              PRIME SWIM проводит занятия по плаванию для детей от 7 лет в бассейне МГИК
              в микрорайоне Левобережный (Химки). Тренировки проходят по будням вечером и в выходные.
              Пробное занятие длится 45 минут{trialPrice ? ` и стоит ${trialPrice} ₽` : ''}.
              {' '}Выберите удобное время: место подтвердит администратор.
            </p>
            <div className="mt-3 flex flex-wrap items-center gap-2">
              <ButtonLink href="#booking" className="max-w-full">
                Выбрать время пробного
              </ButtonLink>
              <ButtonLink href="/raspisanie/" variant="outline" className="max-w-full">
                Смотреть расписание
              </ButtonLink>
            </div>
          </div>
        }
      />
      <Training />

      <BlogTeaser
        tone="alt"
        title="Что взять и как выбрать бассейн"
        slugs={[
          'basseiny-v-himkah-dlya-detej-kak-vybrat',
          'spravka-v-bassein-dlya-rebenka',
          'pervoe-zanyatie-po-plavaniyu-cheklist',
        ]}
      />

      <FinalCta />
    </>
  );
}
