import { competitionRodina2026Photos } from '@/content/competition-rodina-2026';

import { Picture } from '../Picture';
import { Section, SectionHeading } from '../ui';

export function CompetitionRodinaAlbum() {
  return (
    <Section
      id="rodina-2026"
      labelledBy="rodina-2026-title"
      className="bg-surface-alt"
    >
      <SectionHeading
        id="rodina-2026-title"
        eyebrow="12 декабря 2026 · СК «Родина»"
        title="PRIME SWIM на соревнованиях"
      />
      <ul className="mt-8 grid grid-cols-2 items-start gap-3 sm:gap-4 lg:grid-cols-3">
        {competitionRodina2026Photos.map((photo) => (
          <li key={photo.src} className="overflow-hidden rounded-[1rem]">
            <Picture
              {...photo}
              className="h-auto w-full"
            />
          </li>
        ))}
      </ul>
      <p className="mt-4 text-sm text-ink-muted">Фото: Алла Добродеева</p>
    </Section>
  );
}
