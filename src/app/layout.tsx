import type { Metadata, Viewport } from 'next';
import { Unbounded, Onest } from 'next/font/google';

import './globals.css';
import styles from './ocean.module.css';
import imageLoader from '@/lib/image-loader';
import type { CSSProperties } from 'react';
import { Header } from '@/components/Header';
import { Footer } from '@/components/Footer';
import { LandingHeader } from '@/components/LandingHeader';
import { LandingFooter } from '@/components/LandingFooter';
import { ChromeSwitch } from '@/components/ChromeSwitch';
import { Analytics } from '@/components/Analytics';
import { CookieNotice } from '@/components/CookieNotice';
import { ChunkErrorRecovery } from '@/components/ChunkErrorRecovery';
import { ScrollReveal } from '@/components/ScrollReveal';
import { MobileCta } from '@/components/MobileCta';
import { site } from '@/content/site';
import { seo, ogImage } from '@/content/seo';

/*
  Заголовочный шрифт. Нужен ровно в одном весе: им набраны знак, крупная
  надпись первого экрана и монограмма тренера — больше нигде. Каждое лишнее
  начертание это ещё два файла, латиница и кириллица, и они соревнуются
  за канал с показом первого экрана.
*/
const unbounded = Unbounded({
  subsets: ['latin', 'cyrillic'],
  weight: ['800'],
  variable: '--font-unbounded',
  display: 'swap',
});

/*
  Основной шрифт — Onest, с 26 ноября 2026 вместо Inter. Выбран владельцем
  по снимкам главной в трёх вариантах (Inter, Onest, Golos Text): Onest
  теплее Inter, кириллица у него родная, и в отличие от Golos Text у него
  есть тонкое начертание, которым набраны цифры времени и фактов.
*/
const onest = Onest({
  subsets: ['latin', 'cyrillic'],
  variable: '--font-onest',
  display: 'swap',
});

const allowIndexing = process.env.NEXT_PUBLIC_ALLOW_INDEXING === 'true';

export const metadata: Metadata = {
  metadataBase: new URL(site.url),
  title: {
    default: seo.home.title,
    template: `%s — ${site.name}`,
  },
  description: seo.home.description,
  alternates: { canonical: '/' },
  openGraph: {
    type: 'website',
    locale: 'ru_RU',
    siteName: site.name,
    title: seo.home.title,
    description: seo.home.description,
    url: site.url,
    images: [ogImage],
  },
  robots: { index: allowIndexing, follow: allowIndexing },
  /*
    Подтверждение прав в Яндекс Вебмастере. Метатег, а не файл в public:
    файл легко потерять при чистке, а этот код лежит рядом с остальными
    метаданными и виден при чтении. Секрета в нём нет — он в любом случае
    попадает в исходник страницы. Убирать после подтверждения нельзя:
    Вебмастер периодически перепроверяет права.
  */
  verification: { yandex: '4a1632cf4544cf96' },
};

export const viewport: Viewport = {
  /*
    Цвет строки состояния и адресной строки мобильного браузера. Две записи с
    media: светлая тема держит фирменный фиолетовый, тёмная — толщу abyss-950,
    иначе на тёмном экране сверху оставалась бы яркая фиолетовая полоса.
    Манифест такого не умеет (там одно значение), он остаётся фиолетовым.
  */
  themeColor: [
    { media: '(prefers-color-scheme: light)', color: '#4f017b' },
    { media: '(prefers-color-scheme: dark)', color: '#0b0114' },
  ],
  width: 'device-width',
  initialScale: 1,
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="ru" className={`${unbounded.variable} ${onest.variable} h-full`}>
      <body className="flex min-h-full flex-col overflow-x-clip">
        <a
          href="#main"
          /*
            ОТСТУПЫ ЗАДАНЫ ПОД focus:, И ИНАЧЕ ОНИ НЕ РАБОТАЮТ. Утилита
            not-sr-only помимо позиционирования сбрасывает padding в ноль и
            перебивает обычные px-4 py-3 — ссылка в фокусе выходила плашкой
            186×24, где текст лежит вплотную к краям цветного прямоугольника.
            Высота набирается min-h-11: её not-sr-only не трогает (сбрасывает
            height, а не min-height), поэтому 44 px держатся независимо от
            того, в каком порядке Tailwind разложит утилиты.
          */
          className="sr-only rounded-control bg-brand-600 text-white focus:not-sr-only focus:fixed focus:top-4 focus:left-4 focus:z-100 focus:inline-flex focus:min-h-11 focus:items-center focus:px-4"
        >
          Перейти к содержанию
        </a>
        {/* посадочная для рекламы живёт без меню: см. ChromeSwitch */}
        <ChromeSwitch full={<Header />} landing={<LandingHeader />} />
        <main
          id="main"
          className={`flex-1 ${styles.ocean}`}
          style={{ '--ocean-photo': `url("${imageLoader({ src: '/media/mascot/deep-ocean.webp' })}")` } as CSSProperties}
        >
          {children}
        </main>
        <ChromeSwitch full={<Footer />} landing={<LandingFooter />} />
        <Analytics />
        <ScrollReveal />
        <MobileCta />
        <CookieNotice />
        <ChunkErrorRecovery />
      </body>
    </html>
  );
}
