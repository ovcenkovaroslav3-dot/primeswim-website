import assert from 'node:assert/strict';
import test from 'node:test';
import { readFileSync } from 'node:fs';
const read = path => readFileSync(new URL('../' + path, import.meta.url), 'utf8');

test('both footers expose repeatable analytics settings with explicit accept and refusal', () => {
  for (const p of ['Footer','LandingFooter']) assert.match(read('src/components/' + p + '.tsx'), /<CookieSettings\b/);
  const settings = read('src/components/CookieNotice.tsx');
  assert.match(settings, /export function CookieSettings/);
  assert.match(settings, /<summary[\s\S]+Настройки cookie/);
  assert.match(settings, /writeConsent\('denied'\)/);
  assert.match(settings, /writeConsent\('granted'\)/);
});
test('public admission copy does not promise admission without a certificate, expired admission or sending certificates in chat', () => {
  for (const p of ['src/content/faq.ts','src/content/journey.ts','src/components/sections/FirstLesson.tsx','src/content/blog/pervoe-zanyatie.ts','src/content/blog/pervy-sport.ts','src/content/blog/vozrast.ts','src/content/blog/spravka.ts']) {
    const s=read(p);
    assert.doesNotMatch(s, /справка не (?:нужна|обязательна)|на него справка не нужна|ребёнок продолжает заниматься|ребёнок занимается дальше|присылают администратору в чат|пришлите справку[^.]*в чат|администратору PRIME SWIM в чат/iu,p);
    assert.match(s, /требовани[яе].*МГИК|правилам МГИК/iu,p);
  }
});
test('ordinary application comment and quiz notes explicitly prohibit medical documents', () => {
  const form=read('src/components/sections/LeadForm.tsx');
  assert.match(form,/не указывайте диагнозы[^.]*медицинские документы/iu);
  assert.match(form,/aria-describedby=\{[^}]*lead-comment-medical/);
  assert.match(form,/id="lead-note"[\s\S]{0,450}aria-describedby="lead-comment-medical"/);
});
