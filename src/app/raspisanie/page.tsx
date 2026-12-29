import { Breadcrumbs } from '@/components/Breadcrumbs';
import { ProgramLinks } from '@/components/sections/ProgramPage';
import { Faq } from '@/components/sections/Faq';
import { BlogTeaser } from '@/components/sections/BlogTeaser';
import { FinalCta } from '@/components/sections/FinalCta';
import { Schedule } from '@/components/sections/Schedule';
import { faqOnSchedule } from '@/content/faq';
import { pageMetadata, seo } from '@/content/seo';

export const metadata = pageMetadata(seo.schedule);

/*
  Расписание отдельной страницей: это первый вопрос родителя и
  самостоятельный поисковый запрос.
*/
export default function SchedulePage() {
  return (
    <>
      <div className="mx-auto w-full max-w-[75rem] px-4 pt-10 sm:px-6">
        <Breadcrumbs
          items={[
            { label: 'Главная', href: '/' },
            { label: 'Расписание' },
          ]}
        />
        <p className="mt-4 text-sm font-semibold text-ink">Занятия возобновляем 11 января. Заявки принимаем</p>
      </div>

      <Schedule headingAs="h1" />

      <Faq ids={faqOnSchedule} withSchema={false} moreHref="/roditelyam/" />

      <ProgramLinks />

      <BlogTeaser
        tone="alt"
        slugs={[
          'plavanie-po-vyhodnym-v-levoberezhnom',
          'pervoe-zanyatie-po-plavaniyu-cheklist',
          'spravka-v-bassein-dlya-rebenka',
        ]}
      />

      <FinalCta />
    </>
  );
}
