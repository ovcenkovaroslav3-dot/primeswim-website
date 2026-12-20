import imageLoader from '@/lib/image-loader';

export function PraimiSmall({ className }: { className: string }) {
  return (
    <picture className={className}>
      <source type="image/avif" srcSet={imageLoader({ src: '/media/mascot/praimi-09-sm.avif' })} />
      <img
        src={imageLoader({ src: '/media/mascot/praimi-09-sm.webp' })}
        alt=""
        width={480}
        height={320}
        loading="lazy"
        decoding="async"
        className="block h-auto w-full"
      />
    </picture>
  );
}
