'use client';

import { useState } from 'react';
import imageLoader from '@/lib/image-loader';

const mascot = (name: string) => imageLoader({ src: `/media/mascot/${name}` });
const motionAllowed = '(min-width: 768px) and (hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference)';

export function HeroPrimi({ className }: { className: string }) {
  const [turned, setTurned] = useState(false);

  return (
    <div
      className={className}
      data-hero-primi=""
      data-turned={turned || undefined}
      aria-hidden="true"
      onPointerEnter={(event) => {
        if (!turned && event.pointerType === 'mouse' && window.matchMedia(motionAllowed).matches) setTurned(true);
      }}
    >
      <picture className="block">
        <source type="image/avif" media="(min-width: 768px)" srcSet={mascot('praimi-turn.avif')} />
        <source type="image/avif" srcSet={mascot('praimi-turn-sm.avif')} />
        <source type="image/webp" media="(min-width: 768px)" srcSet={mascot('praimi-turn.webp')} />
        {/* Декор: смысл и запись остаются в тексте и кнопке рядом. */}
        <img
          src={mascot('praimi-turn-sm.webp')}
          alt=""
          width={768}
          height={512}
          decoding="async"
          fetchPriority="high"
          className="block h-auto w-full select-none"
        />
      </picture>
    </div>
  );
}
