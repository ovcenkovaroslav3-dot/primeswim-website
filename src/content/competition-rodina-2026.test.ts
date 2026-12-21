import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { join } from 'node:path';
import test from 'node:test';
import * as album from './competition-rodina-2026.ts';

test('Rodina album has sixteen distinct complete AVIF/JPEG pairs in the approved order', () => {
  const photos = album.competitionRodina2026Photos;
  assert.equal(photos.length, 16);
  assert.deepEqual(photos.map((photo) => photo.src.split('/').at(-1)),
    Array.from({ length: 16 }, (_, i) => `${String(i + 1).padStart(2, '0')}.jpg`));
  assert.match(photos[0].alt, /медаль/);
  assert.equal(photos.filter(({ width, height }) => width < height).length, 6);
  for (const photo of photos) {
    assert.ok(photo.alt && photo.width > 0 && photo.height > 0);
    for (const src of [photo.src, photo.src.replace(/\.jpg$/, '.avif')]) {
      assert.ok(existsSync(join(process.cwd(), 'public', src)), src);
    }
  }
});

test('second session is a separate ordered gallery with both image formats', () => {
  const photos = album.competitionRodina2026Session2Photos;
  assert.equal(photos.length, 11);
  for (const [i, photo] of photos.entries()) {
    const expected = `/media/preview/competitions-rodina-2026-session-2/${String(i + 1).padStart(2, '0')}.jpg`;
    assert.equal(photo.src, expected);
    assert.ok(photo.alt && photo.width > 0 && photo.height > 0);
    assert.ok(existsSync(join(process.cwd(), 'public', photo.src)));
    assert.ok(existsSync(join(process.cwd(), 'public', photo.src.replace(/\.jpg$/, '.avif'))));
  }
});
