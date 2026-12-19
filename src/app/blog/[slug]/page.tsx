import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';

import { Breadcrumbs } from '@/components/Breadcrumbs';
import { JsonLd, schemaId } from '@/components/StructuredData';
import { RichText } from '@/components/RichText';
import { FinalCta } from '@/components/sections/FinalCta';
import {
  type BlogArticle,
  articles,
  blogRedirects,
  getArticle,
  getRedirectTarget,
  getRelatedArticles,
  lastModified,
} from '@/content/blog';
import { coaches } from '@/content/coaches';
import { logo } from '@/content/media';
import { ogImage } from '@/content/seo';
import { site } from '@/content/site';

/*
  Статья блога.

  Каждая страница отдаёт три разметки: BreadcrumbList (внутри компонента
  Breadcrumbs), Article и FAQPage. Последняя допустима, потому что вопросы
  и ответы видны на странице целиком — то же правило, что у /roditelyam/.

  Статейный раздел открыт 4 ноября 2026 по SEO-аудиту: у сайта были только
  коммерческие страницы, а родительские вопросы («с какого возраста»,
  «боится воды») доставались школам-конкурентам.
*/

// сборка в статику: адреса статей известны на билде, других нет
export const dynamicParams = false;

/*
  Слитые статьи (blogRedirects) тоже получают страницу: GitHub Pages не
  умеет серверных редиректов, а встроенный redirect() в статической сборке
  отдаёт переход с задержкой в секунду и без canonical. Поэтому заглушка
  пишется явно: мгновенный meta refresh, canonical на преемника, noindex,
  follow и видимая ссылка для тех, у кого refresh отключён.
*/
export function generateStaticParams() {
  return [
    ...articles.map((article) => ({ slug: article.slug })),
    ...Object.keys(blogRedirects).map((slug) => ({ slug })),
  ];
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const target = getRedirectTarget(slug);
  if (target) {
    return {
      title: target.title,
      alternates: { canonical: `${site.url}/blog/${target.slug}/` },
      robots: { index: false, follow: true },
    };
  }
  const article = getArticle(slug);
  if (!article) return {};

  const url = `${site.url}/blog/${article.slug}/`;

  return {
    title: article.title,
    description: article.description,
    alternates: { canonical: `/blog/${article.slug}` },
    openGraph: {
      type: 'article',
      locale: 'ru_RU',
      siteName: site.name,
      title: `${article.title} — ${site.name}`,
      description: article.description,
      url,
      images: [ogImage],
      publishedTime: article.datePublished,
      modifiedTime: lastModified(article),
      authors: [coaches[0].name],
    },
  };
}

const dateFormatter = new Intl.DateTimeFormat('ru-RU', {
  day: 'numeric',
  month: 'long',
  year: 'numeric',
});

function RedirectStub({ target }: { target: BlogArticle }) {
  const href = `/blog/${target.slug}/`;
  return (
    <>
      {/* React 19 сам поднимает meta в head; 0 секунд — переход без паузы */}
      <meta httpEquiv="refresh" content={`0; url=${site.url}${href}`} />
      <div className="mx-auto w-full max-w-3xl px-4 py-24 sm:px-6">
        <h1 className="text-3xl leading-[1.12] font-normal tracking-[-0.02em] text-ink sm:text-4xl">
          Статья переехала
        </h1>
        <p className="mt-6 leading-relaxed text-ink-soft">
          Этот материал объединён с другим и теперь называется{' '}
          <Link
            prefetch={false}
            href={href}
            className="font-medium text-brand-600 underline decoration-brand-300 underline-offset-4 hover:text-brand-500 dark:text-brand-200"
          >
            {target.h1}
          </Link>
          . Если переход не сработал, откройте статью по ссылке.
        </p>
      </div>
    </>
  );
}

export default async function BlogArticlePage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const target = getRedirectTarget(slug);
  if (target) return <RedirectStub target={target} />;

  const article = getArticle(slug);
  if (!article) notFound();

  const related = getRelatedArticles(article.slug);
  const coach = coaches[0];
  const url = `${site.url}/blog/${article.slug}/`;

  const articleSchema = {
    '@context': 'https://schema.org',
    '@type': 'Article',
    headline: article.h1,
    description: article.description,
    inLanguage: 'ru-RU',
    author: {
      '@type': 'Person',
      '@id': schemaId.person,
      name: coach.name,
      jobTitle: coach.role,
      url: `${site.url}/trener/`,
    },
    publisher: {
      '@type': 'Organization',
      '@id': schemaId.organization,
      name: site.name,
      url: site.url,
      logo: { '@type': 'ImageObject', url: `${site.url}${logo.src}` },
    },
    mainEntityOfPage: url,
    datePublished: article.datePublished,
    dateModified: lastModified(article),
    image: ogImage.url,
  };

  const faqSchema = {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: article.faq.map((item) => ({
      '@type': 'Question',
      name: item.question,
      acceptedAnswer: { '@type': 'Answer', text: item.answer },
    })),
  };

  return (
    <>
      <JsonLd data={articleSchema} />
      <JsonLd data={faqSchema} />

      <div className="mx-auto w-full max-w-[75rem] px-4 pt-10 sm:px-6">
        <Breadcrumbs
          items={[
            { label: 'Главная', href: '/' },
            { label: 'Статьи', href: '/blog/' },
            { label: article.title },
          ]}
        />
      </div>

      <article className="mx-auto w-full max-w-3xl px-4 pb-14 sm:px-6 sm:pb-16">
        <p className="mb-4 text-xs font-medium tracking-[0.2em] text-ink-muted uppercase">
          Статьи
        </p>
        <h1 className="text-3xl leading-[1.12] font-normal tracking-[-0.02em] text-ink sm:text-4xl">
          {article.h1}
        </h1>
        <p className="mt-4 text-sm text-ink-muted">
          {article.dateModified ? 'Обновлено ' : null}
          <time dateTime={lastModified(article)}>
            {dateFormatter.format(new Date(lastModified(article)))}
          </time>
          {' · Автор — '}
          <Link
            prefetch={false}
            href="/trener/"
            className="font-medium text-brand-600 underline decoration-brand-300 underline-offset-4 transition-colors hover:text-brand-500 dark:text-brand-200"
          >
            {coach.name}
          </Link>
        </p>

        <p className="mt-8 text-lg leading-relaxed text-ink">
          <RichText text={article.lead} />
        </p>

        <div className="mt-8 space-y-5">
          {article.blocks.map((block, index) => {
            if (block.type === 'h2') {
              return (
                <h2
                  key={index}
                  className="pt-6 text-2xl leading-snug font-normal tracking-[-0.01em] text-ink"
                >
                  {block.text}
                </h2>
              );
            }
            if (block.type === 'list') {
              const ListTag = block.ordered ? 'ol' : 'ul';
              return (
                <ListTag
                  key={index}
                  className={`space-y-2 pl-5 leading-relaxed text-ink-soft ${
                    block.ordered ? 'list-decimal' : 'list-disc marker:text-brand-500'
                  }`}
                >
                  {block.items.map((item) => (
                    <li key={item}>
                      <RichText text={item} />
                    </li>
                  ))}
                </ListTag>
              );
            }
            return (
              <p key={index} className="leading-relaxed text-ink-soft">
                <RichText text={block.text} />
              </p>
            );
          })}
        </div>

        <section aria-labelledby="blog-faq-title" className="mt-14">
          <h2
            id="blog-faq-title"
            className="text-2xl leading-snug font-normal tracking-[-0.01em] text-ink"
          >
            Частые вопросы
          </h2>
          {/* Нативные details/summary: работают без JavaScript и с клавиатуры */}
          <div className="mt-6 space-y-3">
            {article.faq.map((item) => (
              <details
                key={item.question}
                className="group rounded-card border border-hairline bg-surface-alt px-6 py-4"
              >
                <summary className="press -mx-6 -mt-4 -mb-4 cursor-pointer rounded-card px-6 py-4 font-medium text-ink hover:bg-surface [--press-scale:0.99]">
                  {item.question}
                </summary>
                <p className="mt-3 text-sm leading-relaxed text-ink-soft">
                  <RichText text={item.answer} />
                </p>
              </details>
            ))}
          </div>
        </section>

        {related.length > 0 && (
          <section aria-labelledby="blog-related-title" className="mt-14">
            <h2
              id="blog-related-title"
              className="text-2xl leading-snug font-normal tracking-[-0.01em] text-ink"
            >
              Читайте также
            </h2>
            <ul className="mt-6 space-y-3">
              {related.map((item) => (
                <li key={item.slug}>
                  <Link
                    prefetch={false}
                    href={`/blog/${item.slug}/`}
                    className="group block rounded-card border border-hairline bg-surface-alt px-6 py-4 transition-colors hover:border-brand-300"
                  >
                    <span className="font-medium text-ink group-hover:text-brand-600 dark:group-hover:text-brand-200">
                      {item.h1}
                    </span>
                    <span className="mt-1 line-clamp-2 block text-sm leading-relaxed text-ink-soft">
                      {item.description}
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
            <p className="mt-6 text-sm leading-relaxed text-ink-soft">
              Хотите попробовать сами? Выберите время в{' '}
              <Link
                prefetch={false}
                href="/raspisanie/"
                className="font-medium text-brand-600 link-draw underline-offset-4 hover:text-brand-500 dark:text-brand-200"
              >
                расписании
              </Link>{' '}
              и посмотрите{' '}
              <Link
                prefetch={false}
                href="/price/"
                className="font-medium text-brand-600 link-draw underline-offset-4 hover:text-brand-500 dark:text-brand-200"
              >
                цены на занятия
              </Link>
              .
            </p>
          </section>
        )}

        <footer className="mt-14 rounded-card bg-surface-alt p-6 sm:p-7">
          <p className="text-sm leading-relaxed text-ink-soft">
            Автор статьи —{' '}
            <Link
              prefetch={false}
              href="/trener/"
              className="font-medium text-brand-600 link-draw underline-offset-4 hover:text-brand-500 dark:text-brand-200"
            >
              {coach.name}
            </Link>
            , основатель школы плавания PRIME SWIM, {coach.role}. Стаж
            тренерской работы — {coach.yearsExperience} лет. Все группы школы
            ведёт лично.
          </p>
        </footer>
      </article>

      <FinalCta />
    </>
  );
}
