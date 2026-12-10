import { Lora } from 'next/font/google';

// Только короткие акценты: не предзагружаем шрифт первого экрана.
export const loraItalic = Lora({
  subsets: ['latin', 'cyrillic'],
  style: 'italic',
  weight: '400',
  display: 'swap',
  preload: false,
});
