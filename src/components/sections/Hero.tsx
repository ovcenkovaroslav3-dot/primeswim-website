import { EnrollmentLinks } from '../EnrollmentLinks';
import Link from 'next/link';

import { Picture } from '../Picture';
import { MascotOrca } from '../MascotOrca';
import imageLoader from '@/lib/image-loader';
import styles from './Hero.module.css';
import { contacts } from '@/content/contacts';
import { prices } from '@/content/prices';
import { coaches } from '@/content/coaches';

// Цена здесь берётся из действующего тарифа, а не дублируется в тексте.
const perLessonPrices = prices.filter((price) => price.unit).map((price) => price.amount);
const fromPrice = perLessonPrices.length ? Math.min(...perLessonPrices) : null;
const trialPrice = prices.find((price) => price.id === 'trial')?.amount ?? null;
const coachYears = coaches[0]?.yearsExperience;
const rub = (amount: number) => `${amount.toLocaleString('ru-RU')} ₽`;

const coach = coaches[0];
const coachNameParts = coach?.name.split(/\s+/).filter(Boolean) ?? [];
const coachShortName =
  coachNameParts.length >= 3
    ? coachNameParts.slice(1, 3).join(' ')
    : (coach?.name ?? '');

export function Hero() {
  const background = imageLoader({ src: '/media/mascot/deep-ocean.webp' });
  return (
    <section aria-labelledby="hero-title" className={`on-dark text-white ${styles.ocean}`}
      style={{ backgroundImage: `url("${background}")` }}>
      <div className={styles.scene}>
        <div className={styles.art} aria-hidden="true">
          <MascotOrca />
        </div>
        <div className={styles.copy}>
          <Link href="/bassein/" className="inline-flex items-center gap-2 font-medium hover:underline">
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
            {trialPrice ? <p>45 минут · {rub(trialPrice)}</p> : null}
          </div>
          {coach && (
            <Link href="/trener/" data-goal="hero_coach" className="group mt-6 flex w-fit items-center gap-3">
              <span className="size-11 shrink-0 overflow-hidden rounded-full [&>picture]:size-full">
                <Picture src={coach.photo.src} alt="" width={coach.photo.width} height={coach.photo.height}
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
            <Link href="/raspisanie/" data-goal="cta_schedule" className="underline underline-offset-4">Расписание занятий</Link>
            {fromPrice ? <Link href="/price/" className="hover:underline">От {rub(fromPrice)} за занятие в абонементе</Link> : null}
          </div>
          <div aria-hidden="true" className={styles.lane}>
            {[0,5,10,15,20,25].map(m => <span key={m}>{m} м</span>)}
          </div>
        </div>
      </div>
    </section>
  );
}
