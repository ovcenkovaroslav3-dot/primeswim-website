import { EnrollmentLinks } from '../EnrollmentLinks';
import Link from 'next/link';

import { Picture } from '../Picture';
import { MascotOrca } from '../MascotOrca';
import { WaterScene } from '../WaterScene';
import styles from './Hero.module.css';
import { contacts } from '@/content/contacts';
import { prices } from '@/content/prices';
import { coaches } from '@/content/coaches';
import type { CSSProperties } from 'react';

// Координаты в процентах, диаметр в px, период и фаза в секундах.
const bubbles = [
  [4, 7, 11, 3], [7, 15, 14, 7], [9, 5, 12, 6], [16, 9, 10, 4],
  [32, 5, 13, 9], [37, 12, 15, 3], [41, 6, 11, 2], [54, 8, 14, 6],
  [69, 6, 12, 8], [76, 13, 11, 7], [80, 5, 10, 6], [86, 19, 16, 5],
  [89, 8, 13, 4], [94, 11, 12, 9], [97, 5, 9, 3],
];

// Цена здесь берётся из действующего тарифа, а не дублируется в тексте.
const lowestSubscription = prices
  .filter((price) => price.monthLessons && price.unit)
  .sort((first, second) => first.amount - second.amount)[0];
const trialPrice = prices.find((price) => price.id === 'trial')?.amount ?? null;
const coachYears = coaches[0]?.yearsExperience;
const rub = (amount: number) => `${amount.toLocaleString('ru-RU')} ₽`;

const coach = coaches[0];
const avatar = coach?.avatar ?? coach?.photo;
const coachNameParts = coach?.name.split(/\s+/).filter(Boolean) ?? [];
const coachShortName =
  coachNameParts.length >= 3
    ? coachNameParts.slice(1, 3).join(' ')
    : (coach?.name ?? '');

export function Hero() {
  return (
    <section aria-labelledby="hero-title" className={`on-dark text-white ${styles.ocean}`}>
      <WaterScene className={styles.light} raysOnly accent="#a5ddff" />
      <div aria-hidden="true" className={styles.water}>
        {bubbles.map(([left, size, duration, phase]) => (
          <span key={left} style={{
            left: `${left}%`,
            '--size': `${size}px`,
            animationDuration: `${duration}s`,
            animationDelay: `-${phase}s`,
          } as CSSProperties} />
        ))}
      </div>
      <div className={styles.scene}>
        <div className={styles.art} aria-hidden="true">
          <MascotOrca />
        </div>
        <div className={styles.copy}>
          <Link prefetch={false} href="/bassein/" className="inline-flex items-center gap-2 font-medium hover:underline">
            <svg width="18" height="22" viewBox="0 0 18 22" aria-hidden="true" className="fill-lime-400">
              <path fillRule="evenodd" d="M9 22C7 19 0 12 0 9a9 9 0 1 1 18 0c0 4-7 10-9 13ZM9 5a4 4 0 1 0 0 8 4 4 0 1 0 0-8Z"/>
            </svg>
            {contacts.address.city} · Бассейн МГИК
          </Link>
          <h1 id="hero-title" className="font-display font-extrabold">
            Плавание<br />для детей<br /><span className="text-lime-400">от&nbsp;7&nbsp;лет</span>
            <span className="sr-only"> в бассейне МГИК</span>
          </h1>
          <div className={styles.action}>
            <Link href="#booking" data-goal="cta_booking"
              className="lift glow-accent inline-flex min-h-13 items-center justify-center gap-3 rounded-full bg-lime-400 px-6 text-center font-bold text-abyss-950 hover:bg-lime-300">
              Выбрать время пробного <span aria-hidden="true">↗</span>
            </Link>
            {trialPrice ? <p>Пробное: 45 минут · {rub(trialPrice)}</p> : null}
          </div>
          {lowestSubscription && (
            <Link prefetch={false} href="/price/" className="mt-3 inline-block text-sm text-white underline-offset-4 hover:underline">
              От {rub(lowestSubscription.amount)} за занятие по абонементу
              <span className="block text-white/80">{lowestSubscription.title}</span>
            </Link>
          )}
          {coach && avatar && (
            <Link prefetch={false} href="/trener/" data-goal="hero_coach" className="group mt-6 flex w-fit items-center gap-3">
              <span className="size-11 shrink-0 overflow-hidden rounded-full [&>picture]:size-full">
                <Picture src={avatar.src} alt="" width={avatar.width} height={avatar.height}
                  sizes="44px" className="size-full object-cover object-[50%_20%]" />
              </span>
              <span className="text-sm text-white/85">
                <strong className="block text-base text-white group-hover:underline">Тренер {coachShortName}</strong>
                Ведёт занятия лично{coachYears ? ` · ${coachYears} лет опыта` : ''}
              </span>
            </Link>
          )}
        </div>
        <div className={styles.bottom}>
          <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-sm">
            <strong>Новый набор</strong><EnrollmentLinks dark />
            <Link prefetch={false} href="/raspisanie/" data-goal="cta_schedule" className="underline underline-offset-4">Расписание занятий</Link>
          </div>
          <div aria-hidden="true" className={styles.lane}>
            {[0,5,10,15,20,25].map(m => <span key={m}>{m} м</span>)}
          </div>
        </div>
      </div>
    </section>
  );
}
