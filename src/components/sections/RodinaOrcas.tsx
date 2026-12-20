'use client';

import { useEffect, useRef } from 'react';

import imageLoader from '@/lib/image-loader';

import styles from './RodinaOrcas.module.css';

export function RodinaOrcas() {
  const mark = useRef<HTMLPictureElement>(null);

  useEffect(() => {
    const element = mark.current;
    const motion = window.matchMedia('(min-width: 48rem) and (prefers-reduced-motion: no-preference)');
    if (!element || !motion.matches || !('IntersectionObserver' in window)) return;

    const observer = new IntersectionObserver((entries) => {
      if (!entries.some((entry) => entry.isIntersecting)) return;
      observer.disconnect();
      if (motion.matches) element.classList.add(styles.swim);
    });
    observer.observe(element);
    return () => observer.disconnect();
  }, []);

  return (
    <picture
      ref={mark}
      className="pointer-events-none block size-16 shrink-0 md:size-36"
      onAnimationEnd={(event) => event.currentTarget.classList.remove(styles.swim)}
    >
      <source type="image/avif" srcSet={imageLoader({ src: '/media/mascot/rodina-orcas-09.avif' })} />
      <img
        src={imageLoader({ src: '/media/mascot/rodina-orcas-09.webp' })}
        alt=""
        width={288}
        height={288}
        loading="lazy"
        decoding="async"
      />
    </picture>
  );
}
