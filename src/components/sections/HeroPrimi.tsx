import imageLoader from '@/lib/image-loader';

const mascot = (name: string) => imageLoader({ src: `/media/mascot/${name}` });

export function HeroPrimi({ className }: { className: string }) {
  return (
    <div className={className} data-hero-primi="" aria-hidden="true">
      <picture className="block">
        <source type="image/avif" media="(min-width: 768px)" srcSet={mascot('praimi-turn.avif')} />
        <source type="image/avif" srcSet={mascot('praimi-turn-sm.avif')} />
        <source type="image/webp" media="(min-width: 768px)" srcSet={mascot('praimi-turn.webp')} />
        {/* Декор: смысл и запись остаются в тексте и кнопке рядом. */}
        <img
          src={mascot('praimi-turn-sm.webp')}
          alt=""
          width={960}
          height={640}
          decoding="async"
          fetchPriority="high"
          className="block h-auto w-full select-none"
        />
      </picture>
    </div>
  );
}
