import assert from 'node:assert/strict';
import { mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { chromium, devices } from 'playwright';

const base = process.env.BASE_URL || 'http://localhost:3000';
const browser = await chromium.launch(
  process.env.SHOT_EXECUTABLE ? { executablePath: process.env.SHOT_EXECUTABLE } : { channel: 'chrome' },
);

async function checkChoice(path, slow) {
  const context = await browser.newContext({
    ...devices['iPhone 13'],
    viewport: { width: 390, height: 844 },
    reducedMotion: 'reduce',
  });
  let release;
  if (slow) {
    // Первый клик делаем, когда HTML уже есть, а JS ещё не получен.
    const scripts = new Promise((resolve) => { release = resolve; });
    await context.route(/\/_next\/static\/chunks\/.*\.js(?:\?|$)/, async (route) => {
      await scripts;
      await route.continue();
    });
  }

  try {
    const page = await context.newPage();
    await page.goto(base + path, { waitUntil: slow ? 'commit' : 'load' });
    const phone = page.getByRole('textbox', { name: /Телефон/ });
    if (slow) {
      await phone.waitFor({ state: 'attached' });
      assert.ok(await phone.isDisabled(), 'Первый выбор должен произойти до загрузки JavaScript');
    } else {
      await page.waitForFunction(() => !document.querySelector('form fieldset')?.disabled);
    }

    const isSchedule = path === '/raspisanie/';
    let expected;
    if (isSchedule) {
      const link = page.locator('#schedule').getByRole('link', { name: /выбрать время/i }).first();
      const box = await link.boundingBox();
      assert.ok(box && box.y + box.height <= 844, 'Первое время нового набора доступно на первом экране');
      // Имя кнопки начинается с видимого текста (WCAG 2.5.3).
      const label = await link.getAttribute('aria-label');
      const visible = (await link.innerText()).replace('→', '').trim();
      assert.ok(label.startsWith(visible), `Имя «${label}» начинается с видимого текста «${visible}»`);
      const [, day, hours, minutes] = /booking-slot-([a-z]+)-(\d\d)-(\d\d)$/.exec(await link.getAttribute('href')) ?? [];
      expected = await page.locator('select[name=slot] option').evaluateAll(
        (options, value) => options.find((o) => o.value === value)?.textContent.trim(),
        `${day}-${hours}:${minutes}`,
      );
      await link.click();
    } else {
      const tariff = page.locator('#prices li').nth(1);
      expected = (await tariff.getByRole('heading').innerText()).trim();
      await tariff.getByRole('link', { name: /Записаться/ }).click();
    }
    release?.();
    await page.waitForFunction(() => !document.querySelector('form fieldset')?.disabled);
    const form = page.locator('#booking form');
    if (isSchedule) {
      const slot = form.getByLabel('Удобное время', { exact: true });
      await page.waitForFunction(() => document.querySelector('#lead-slot')?.value);
      assert.ok(await slot.isVisible(), 'Выбранное время видно без дополнительного клика');
      assert.equal(await slot.locator('option:checked').innerText(), expected);
      assert.equal(await form.locator('details').evaluate((el) => el.open), false);
      await checkContactOrder(page);
      return;
    }
    const changeName = 'Изменить тариф';
    assert.ok(expected, 'У выбранного варианта есть подпись');
    await form.getByRole('button', { name: changeName, exact: true }).waitFor();
    assert.ok((await form.innerText()).includes(expected), 'Видимая сводка сохраняет первый выбор');
    assert.equal(await form.locator('details').evaluate((el) => el.open), false);
    await form.getByRole('button', { name: changeName, exact: true }).click();
    const field = form.getByLabel('Тариф', { exact: true });
    assert.equal((await field.locator('option:checked').innerText()).trim(), expected);
    assert.ok(await field.evaluate((el) => el === document.activeElement), 'Клавиатура попадает в редактор выбора');
  } finally {
    release?.();
    await context.close();
  }
}

async function checkContactOrder(page) {
  await page.waitForFunction(() => document.activeElement?.id === 'lead-slot', null, { timeout: 4000 });
  for (const id of ['lead-name', 'lead-phone', 'lead-age']) {
    await page.keyboard.press('Tab');
    assert.equal(await page.evaluate(() => document.activeElement.id), id, 'После времени не пропускаем контакты');
  }
}

async function checkWeekendBooking(width) {
  const page = await browser.newPage({
    ...(width === 390 ? devices['iPhone 13'] : {}),
    viewport: { width, height: 844 }, reducedMotion: 'reduce',
  });
  try {
    const path = '/blog/plavanie-po-vyhodnym-v-levoberezhnom/';
    for (const [value, label] of [['sat-11:00', 'Суббота, 11:00'], ['sun-11:45', 'Воскресенье, 11:45']]) {
      await page.goto(base + path);
      const href = '/raspisanie/#booking-slot-' + value.replace(':', '-');
      const link = page.locator(`article a[href="${href}"]`);
      assert.equal(await link.count(), 1, 'Прямая ссылка из статьи: ' + label);
      assert.equal(await link.innerText(), label);
      await link.click();
      await page.waitForURL(base + href);
      const slot = page.locator('#lead-slot');
      for (const reload of [false, true]) {
        if (reload) await page.reload();
        await page.waitForFunction((v) => document.querySelector('#lead-slot')?.value === v, value);
        assert.ok(await slot.isVisible());
        assert.equal(await slot.locator('option:checked').innerText(), label);
        assert.match(await page.locator('#lead-slot-hint').innerText(), /45 минут · 1\s+100 ₽[\s\S]*подтвердит администратор/);
        await checkContactOrder(page);
      }
      await slot.selectOption('');
      assert.equal(new URL(page.url()).hash, '#booking');
      assert.equal(await slot.inputValue(), '');
    }
    console.log(`Статья о выходных ${width}px: оба времени, обновление, Tab и сброс OK`);
  } finally {
    await page.close();
  }
}


async function checkHeroPrimi({ width, mobile, reducedMotion }) {
  const page = await browser.newPage({
    ...(mobile ? devices['iPhone 13'] : {}),
    viewport: { width, height: 844 }, reducedMotion,
  });
  try {
    await page.addInitScript(() => {
      window.primiTurns = 0;
      document.addEventListener('animationstart', (event) => {
        if (event.target.matches?.('[data-hero-primi] img')) window.primiTurns++;
      });
    });
    await page.goto(base);
    const art = page.locator('[data-hero-primi]');
    const image = art.locator('img');
    const cta = page.getByRole('region', { name: 'Плавание для детей от 7 лет в бассейне МГИК' })
      .getByRole('link', { name: 'Выбрать время пробного', exact: true });
    const box = await cta.boundingBox();
    assert.ok(box && box.y >= 0 && box.y + box.height <= 844, 'CTA не ушла с первого экрана');
    await image.evaluate((img) => img.decode());
    const src = await image.evaluate((img) => img.currentSrc);
    assert.ok(src.endsWith(mobile ? '/praimi-09-sm.avif' : '/praimi-09.avif'), src);
    assert.equal(await image.getAttribute('alt'), '');
    const shouldAnimate = !mobile && reducedMotion === 'no-preference';
    const css = await image.evaluate((img) => {
      const style = getComputedStyle(img);
      return [style.animationName, style.animationDuration, style.animationIterationCount];
    });
    if (shouldAnimate) {
      assert.match(css[0], /primiHeroTurn/);
      assert.deepEqual(css.slice(1), ['1.5s', '1']);
      await page.waitForFunction(() => window.primiTurns === 1);
      await page.waitForFunction(() => document.querySelector('[data-hero-primi] img')?.getAnimations().length === 0);
    } else {
      assert.equal(css[0], 'none', 'На телефоне и при ограничении движения сразу статичный кадр');
    }
    const imageBox = await image.boundingBox();
    assert.ok(imageBox);
    const x = imageBox.x + imageBox.width / 2;
    const y = imageBox.y + imageBox.height / 2;
    if (mobile) await page.touchscreen.tap(x, y);
    else await page.mouse.move(x, y);
    await page.evaluate(() => new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve))));
    assert.equal(await page.evaluate(() => window.primiTurns), shouldAnimate ? 1 : 0);
    assert.equal(await image.evaluate((img) => getComputedStyle(img).transform), 'none');

    if (process.env.PRIMI_PREVIEW_DIR && reducedMotion === 'no-preference') {
      mkdirSync(process.env.PRIMI_PREVIEW_DIR, { recursive: true });
      await page.evaluate(() => window.scrollTo(0, 0));
      await page.screenshot({
        path: join(process.env.PRIMI_PREVIEW_DIR, mobile ? 'PRIME-SWIM-Primi09-mobile.png' : 'PRIME-SWIM-Primi09-desktop.png'),
        animations: 'disabled',
      });
    }

    await cta.click();
    await page.waitForURL('**/#booking');
    assert.ok(await page.locator('#booking select[name="slot"]').isVisible());
  } finally {
    await page.close();
  }
}

async function checkHomeCoachMedia() {
  const page = await browser.newPage({
    ...devices['iPhone 13'],
    viewport: { width: 390, height: 844 },
    reducedMotion: 'reduce',
  });
  try {
    await page.goto(base);
    const avatar = page.locator('[data-goal="hero_coach"] img');
    const preview = page.locator('section[aria-labelledby="coach-preview-title"]');
    const video = preview.locator('video');
    const poster = preview.locator('img');
    const teaser = page.locator('#programs img');
    await avatar.scrollIntoViewIfNeeded();
    const avatarBox = await avatar.boundingBox();
    assert.equal(avatarBox?.width, 44);
    assert.equal(avatarBox?.height, 44);
    await avatar.evaluate((img) => img.decode());
    assert.match(await avatar.evaluate((img) => img.currentSrc), /ovchenkov-yaroslav-avatar\.avif$/);
    assert.equal(await avatar.evaluate((img) => img.naturalWidth), 132);

    for (const image of [teaser, poster]) {
      await image.scrollIntoViewIfNeeded();
      await image.evaluate((img) => img.decode());
      assert.match(await image.evaluate((img) => img.currentSrc), /coach-intro-home-poster\.avif$/);
      assert.equal(await image.evaluate((img) => img.naturalWidth), 540);
    }
    const posterBox = await poster.boundingBox();
    assert.ok(posterBox && Math.abs(posterBox.height / posterBox.width - 16 / 9) < 0.01);
    assert.equal(await video.getAttribute('preload'), 'none');
    assert.equal(await video.getAttribute('src'), '/media/video/coach-intro.mp4');

    await page.goto(base + '/trener/');
    await page.locator('video[src="/media/video/coach-intro.mp4"]').waitFor({ state: 'attached' });
    assert.equal(await page.locator('img[src="/media/video/coach-intro-poster.jpg"]').count(), 1);
  } finally {
    await page.close();
  }
}

async function checkHomeBooking() {
  const page = await browser.newPage({
    ...devices['iPhone 13'],
    viewport: { width: 390, height: 844 },
    reducedMotion: 'reduce',
  });
  try {
    await page.goto(base);
    const hero = page.getByRole('region', { name: 'Плавание для детей от 7 лет в бассейне МГИК' });
    assert.match(await hero.innerText(), /Химки/);
    assert.equal(await page.getByText('Новый набор', { exact: true }).count(), 0,
      'На главной нет объявления и меток о новом наборе');
    assert.equal(await hero.getByRole('link', { name: 'Расписание занятий', exact: true }).getAttribute('href'), '/raspisanie/');
    assert.equal(await page.locator('#plan a[href="#booking-slot-tue-19-45"]').count(), 1,
      'Время во вторник осталось доступно для записи на табло');
    const link = hero.getByRole('link', { name: 'Выбрать время пробного', exact: true });
    const fee = hero.getByText(/Пробное: 45 минут · 1\s+100 ₽/u);
    const subscription = hero.getByRole('link', { name: /От 850 ₽ за занятие по абонементу.*2 и более раз в неделю/ });
    assert.equal(await subscription.getAttribute('href'), '/price/');
    const subscriptionBox = await subscription.boundingBox();
    assert.ok(subscriptionBox && subscriptionBox.y >= 0 && subscriptionBox.y + subscriptionBox.height <= 844,
      'Условие для цены абонемента видно на первом экране iPhone 13');
    assert.equal(await link.getAttribute('href'), '#booking');
    assert.equal(await link.getAttribute('data-goal'), 'cta_booking');
    const buttonBox = await link.boundingBox();
    const feeBox = await fee.boundingBox();
    assert.ok(buttonBox && feeBox && feeBox.y >= buttonBox.y + buttonBox.height, 'Цена видна под кнопкой');
    assert.ok(feeBox.y + feeBox.height <= 844, 'Цена остаётся на первом экране iPhone 13');
    await link.click();
    await page.getByRole('dialog', { name: 'Использование cookie' }).waitFor();
    const slot = page.locator('#booking select[name="slot"]');
    assert.ok(await slot.isVisible(), 'Кнопка выбора времени не должна вести к свёрнутому полю');
    assert.equal(await slot.inputValue(), '');
    assert.equal(await slot.locator('option:checked').innerText(), 'Пусть подберёт администратор');
    assert.equal(await slot.evaluate((el) => el.required), false);
    await page.waitForFunction(() => ['slot', 'name', 'phone'].every((name) => {
      const input = document.querySelector(`form [name="${name}"]`);
      if (!input || input.matches(':disabled')) return false;
      const rect = input.getBoundingClientRect();
      const x = rect.left + rect.width / 2;
      return rect.top >= 0 && rect.bottom <= innerHeight
        && document.elementFromPoint(x, rect.top + 2) === input
        && document.elementFromPoint(x, rect.bottom - 2) === input;
    }));
  } finally {
    await page.close();
  }
}

async function checkFirstLesson(width) {
  const page = await browser.newPage({ viewport: { width, height: 844 }, reducedMotion: 'reduce' });
  try {
    await page.goto(base);
    const section = page.getByRole('region', { name: 'Первое занятие: три шага' });
    const heading = section.getByRole('heading', { level: 2 });
    await heading.waitFor();
    assert.equal(await section.getByRole('listitem').count(), 3);
    assert.match(await section.innerText(), /Пробное оплачивается отдельно и не входит в абонемент/);
    assert.match(await section.innerText(), /По опубликованным правилам МГИК нужна действующая справка/);
    assert.ok(await section.evaluate((el) => {
      const box = el.getBoundingClientRect();
      return [...el.querySelectorAll('h2, h3, p, a')].every((item) => {
        const range = document.createRange();
        range.selectNodeContents(item);
        return [...range.getClientRects()].every((line) => line.left >= box.left - 1 && line.right <= box.right + 1);
      });
    }), `Текст блока помещается по ширине ${width}px`);

    const booking = section.getByRole('link', { name: 'Записаться на пробное', exact: true });
    assert.equal(await booking.getAttribute('href'), '#booking');
    assert.equal(await booking.getAttribute('data-goal'), 'cta_booking');
    await booking.click();
    await page.waitForURL('**/#booking');
    await page.locator('#booking form').waitFor({ state: 'visible' });

    const checklist = section.getByRole('link', { name: /Чек-лист первого занятия/ });
    assert.equal(await checklist.getAttribute('href'), '/blog/pervoe-zanyatie-po-plavaniyu-cheklist/');
    await checklist.click();
    await page.waitForURL('**/blog/pervoe-zanyatie-po-plavaniyu-cheklist/');
    await page.getByRole('heading', { level: 1 }).waitFor();
    console.log(`Первое занятие ${width}px: три шага, условия и обе ссылки OK`);
  } finally {
    await page.close();
  }
}

async function checkItalicAccents() {
  const page = await browser.newPage({
    ...devices['iPhone 13'], viewport: { width: 320, height: 844 }, reducedMotion: 'reduce',
  });
  const fontOf = (l) => l.evaluate((el) => ({
    style: getComputedStyle(el).fontStyle,
    family: getComputedStyle(el).fontFamily,
  }));
  const checkItalic = async (locator) => {
    const actual = await fontOf(locator);
    assert.equal(actual.style, 'italic');
    assert.match(actual.family, /Lora/i);
  };
  try {
    await page.goto(base);
    await checkItalic(page.getByText('Первый визит в МГИК', { exact: true }));
    assert.equal((await fontOf(page.locator('#first-lesson-title'))).style, 'normal');
    assert.equal((await fontOf(page.locator('#first-lesson a[data-goal="cta_booking"]'))).style, 'normal');
    const reviews = page.locator('#reviews');
    await reviews.locator('summary').click();
    await checkItalic(reviews.locator('details blockquote').filter({ hasText: 'Сын научился нырять, плавать за несколько занятий!' }));
    assert.equal((await fontOf(reviews.locator('blockquote').first())).style, 'normal');
    await page.goto(base + '/trener/');
    await checkItalic(page.locator('#trainers').getByText('Сначала уверенность в воде. Потом скорость.', { exact: true }));
    assert.equal((await fontOf(page.locator('#trainers h1'))).style, 'normal');
  } finally {
    await page.close();
  }
}

async function checkPoolBooking(javaScriptEnabled) {
  const page = await browser.newPage({
    ...devices['iPhone 13'],
    viewport: { width: 390, height: 844 },
    reducedMotion: 'reduce',
    javaScriptEnabled,
  });
  try {
    await page.goto(base + '/bassein/');
    assert.match(await page.title(), /^Бассейн МГИК: детское плавание в Левобережном/);
    assert.match(await page.locator('meta[name="description"]').getAttribute('content'), /от 7 лет.*Расписание.*пробное/);
    const canonical = page.locator('link[rel="canonical"]');
    assert.equal(await canonical.count(), 1);
    assert.equal(new URL(await canonical.getAttribute('href')).pathname, '/bassein/');
    const pool = page.locator('#pool');
    const schedule = pool.getByRole('link', { name: 'Смотреть расписание', exact: true });
    assert.equal(await schedule.getAttribute('href'), '/raspisanie/');
    assert.match(await pool.innerText(), /от 7 лет.*по будням вечером и в выходные/);
    const link = pool.getByRole('link', {
      name: 'Выбрать время пробного', exact: true,
    });
    const box = await link.boundingBox();
    assert.ok(box && box.y >= 0 && box.y + box.height <= 844, 'Кнопка бассейна видна на первом экране');
    assert.equal(await link.getAttribute('href'), '#booking');
    await link.click();
    await page.waitForURL('**/bassein/#booking');
    await page.locator('#booking form').waitFor({ state: 'visible' });
    if (javaScriptEnabled) {
      await page.waitForFunction(() => !document.querySelector('#booking form fieldset')?.disabled);
    }
  } finally {
    await page.close();
  }
}

async function checkWednesdayAvailable() {
  const page = await browser.newPage(devices['iPhone 13']);
  try {
    for (const path of ['/', '/price/', '/raspisanie/', '/probnoe-zanyatie/']) {
      await page.goto(base + path + '#booking-slot-wed-19-45');
      await page.waitForFunction(() => !document.querySelector('form fieldset')?.disabled);
      const time = page.locator('#booking select[name=slot]');
      assert.equal(await time.locator('option[value="wed-19:45"]').count(), 1, path);
      assert.equal(await time.locator('option[value="fri-19:45"]').count(), 1, path);
      assert.equal(await time.inputValue(), 'wed-19:45', 'Ссылка выбирает среду');
      const intro = page.locator('#booking').getByText(
        'Пробное плавание для детей от 7 лет в бассейне МГИК, Химки, Левобережный. Подберём группу по возрасту и уровню ребёнка.',
        { exact: true },
      );
      assert.equal(await intro.count(), path === '/' ? 1 : 0, path);
    }
  } finally {
    await page.close();
  }
}

async function checkPickerHandoff(width) {
  const page = await browser.newPage({
    ...(width === 390 ? devices['iPhone 13'] : {}),
    viewport: { width, height: 844 }, reducedMotion: 'reduce',
  });
  const picker = page.locator('#podbor');
  const answers = ['7–8 лет', 'Пока не держится на воде', 'Научиться плавать', 'Будни, вечер'];
  try {
    for (const [count, shortcut] of [[0, true], [1, true], [2, true], [3, true], [4, true], [4, false]]) {
      await page.goto(base);
      await page.waitForFunction(() => !document.querySelector('form fieldset')?.disabled);
      for (const name of answers.slice(0, count)) {
        await picker.getByRole('button', { name, exact: true }).click();
      }
      if (count === 4) await picker.getByRole('button', { name: 'Вторник, 19:45' }).click();
      await (shortcut ? picker.getByRole('link') : picker.getByRole('button', { name: 'Записаться на пробное' })).click();
      await page.waitForURL('**/#booking');
      const form = page.locator('#booking form');
      assert.equal(await form.locator('[name=age]').inputValue(), count ? '7-8' : '');
      assert.equal(await form.locator('[name=program]').inputValue(), count === 4 ? 'beginners' : '');
      assert.equal(await form.locator('[name=slot]').inputValue(), count === 4 ? 'tue-19:45' : '');
      const note = form.locator('#lead-note');
      const expected = ['пока не держится на воде', 'цель — научиться плавать', 'дни — будни, вечер'].slice(0, Math.max(0, count - 1));
      if (expected.length) assert.equal(await note.inputValue(), `Подбор на сайте: ${expected.join('; ')}.`);
      else assert.equal(await note.count(), 0);
    }
    await page.goto(base);
    await page.waitForFunction(() => !document.querySelector('form fieldset')?.disabled);
    await picker.getByRole('button', { name: 'Младше 7 лет' }).click();
    assert.match(await picker.innerText(), /возможны исключения/);
    assert.equal(await picker.getByText('Какие дни удобнее?').count(), 0);
    await picker.getByRole('button', { name: 'Уточнить у администратора' }).click();
    const form = page.locator('#booking form');
    assert.equal(await form.locator('[name=age]').inputValue(), 'under-7');
    assert.equal(await form.locator('[name=slot]').inputValue(), '');
    assert.equal(await form.locator('[name=program]').inputValue(), '');
    await picker.getByRole('button', { name: 'Изменить возраст' }).click();
    await picker.getByRole('button', { name: '7–8 лет' }).click();
    await picker.getByText('Как ребёнок чувствует себя в воде?').waitFor();
    console.log(`Подбор ${width}px: полный, частичный, уточнение до 7 лет и смена возраста OK`);
  } finally {
    await page.close();
  }
}

async function checkTariffAmounts(width) {
  const page = await browser.newPage({ viewport: { width, height: 844 }, reducedMotion: 'reduce' });
  try {
    await page.goto(base + '/price/');
    const cards = page.locator('#prices li');
    const amounts = (await cards.allInnerTexts()).map((text) => text.match(/\d[\d\s]*₽/u)[0]);
    const summary = page.getByRole('group', { name: 'Ваш выбор' });
    const normalize = (s) => s.replace(/\s+/gu, ' ');
    for (const [i, amount] of amounts.entries()) {
      const card = cards.nth(i);
      await card.getByRole('link', { name: /Записаться/ }).click();
      await summary.waitFor();
      const text = normalize(await summary.innerText());
      assert.ok(text.includes(`Пробное занятие — ${normalize(amounts[0])}.`));
      if (i === 0) assert.doesNotMatch(text, /После пробного/);
      else {
        const title = await card.getByRole('heading').innerText();
        assert.ok(text.includes(`После пробного: ${title} — ${normalize(amount)} за занятие в абонементе.`));
      }
    }
    await summary.getByRole('button', { name: 'Изменить тариф' }).click();
    await page.locator('#lead-tariff').selectOption('');
    assert.equal(await summary.count(), 0);
    console.log(`/price/ ${width}px: цены пробного и абонемента совпадают с карточками, сброс работает`);
  } finally {
    await page.close();
  }
}

async function checkCompetitionsNavigation(width) {
  const page = await browser.newPage({
    ...(width === 390 ? devices['iPhone 13'] : {}),
    viewport: { width, height: 844 }, reducedMotion: 'reduce',
  });
  const missingSegments = new Set();
  page.on('response', (response) => {
    if (response.status() !== 404) return;
    const { origin, pathname } = new URL(response.url());
    if (origin === new URL(base).origin && pathname.endsWith('.txt')) {
      missingSegments.add(pathname);
    }
  });
  try {
    await page.goto(base + '/');
    const trigger = page.getByRole('button', { name: 'Открыть меню' });
    const dialog = page.getByRole('dialog', { name: 'Меню сайта' });
    const header = page.locator('header').first();
    const desktop = width >= 1280;
    if (!desktop) {
      await trigger.click();
      await dialog.waitFor();
      assert.ok(await dialog.getByRole('link', { name: 'Записаться на пробное занятие' }).isVisible());
    } else {
      assert.equal(await trigger.isVisible(), false);
      const logo = header.locator('a[href="/"]').first();
      const booking = header.getByRole('link', { name: 'Записаться', exact: true });
      const [logoBox, bookingBox] = await Promise.all([logo.boundingBox(), booking.boundingBox()]);
      assert.ok(logoBox && bookingBox && bookingBox.y < logoBox.y + logoBox.height,
        'Логотип, меню и кнопка записи должны помещаться в одну строку');
    }
    const menu = desktop
      ? header.getByRole('navigation', { name: 'Основная навигация' })
      : dialog.getByRole('navigation', { name: 'Меню в мобильной версии' });
    const competitions = menu.getByRole('link', { name: 'Соревнования', exact: true });
    assert.equal(await competitions.getAttribute('href'), '/sorevnovaniya/');
    await competitions.click();
    await page.waitForURL('**/sorevnovaniya/');
    await page.getByRole('heading', { level: 1, name: /Соревнования/i }).waitFor();
    if (width === 390) {
      const album = page.locator('#rodina-2026');
      const photos = album.locator('ul > li picture');
      assert.equal(await photos.count(), 16, 'Все 16 согласованных кадров в фотоальбоме');
      for (let i = 10; i < 16; i++) {
        const path = await photos.nth(i).locator('source[type="image/avif"]').getAttribute('srcset');
        assert.equal(path, '/media/preview/competitions-rodina-2026/' + (i + 1) + '.avif');
        assert.ok((await page.request.get(new URL(path, page.url()).href)).ok(), 'Файл альбома загружается: ' + path);
      }
    }
    if (width === 390 || desktop) {
      const second = page.getByRole('region', { name: 'Вторая сессия', exact: true });
      await second.getByRole('heading', { name: 'Вторая сессия', exact: true }).waitFor();
      assert.equal(await second.getAttribute('id'), 'rodina-2026-session-2');
      const photos = second.locator('ul > li picture');
      assert.equal(await photos.count(), 11, 'Вторая сессия PRIME SWIM: ровно 11 кадров');
      assert.ok(await second.getByText('Фото: Алла Добродеева').isVisible());
      if (width === 390) {
        for (let i = 0; i < 11; i++) {
          const p = '/media/preview/competitions-rodina-2026-session-2/' + String(i + 1).padStart(2, '0');
          const picture = photos.nth(i);
          assert.equal(await picture.locator('source[type="image/avif"]').getAttribute('srcset'), p + '.avif');
          assert.equal(await picture.locator('img').getAttribute('src'), p + '.jpg');
          assert.equal(await picture.locator('img').getAttribute('loading'), 'lazy');
          assert.ok((await page.request.get(new URL(p + '.avif', page.url()).href)).ok(), 'Файл загружается: ' + p);
        }
      }
    }
    await dialog.waitFor({ state: 'hidden' });
    await page.waitForFunction(() => document.body.style.overflow !== 'hidden');
    if (width === 1024) {
      await trigger.click();
      await dialog.waitFor();
      await page.setViewportSize({ width: 1280, height: 844 });
      await dialog.waitFor({ state: 'hidden' });
      await page.waitForFunction(() => document.body.style.overflow !== 'hidden');
      await page.setViewportSize({ width: 1024, height: 844 });
      assert.equal(await trigger.getAttribute('aria-expanded'), 'false');
    }
    assert.deepEqual([...missingSegments], [], 'При открытии меню и переходе не должно быть 404 для данных страниц');
    console.log('Соревнования: переход из главного меню', width, 'OK');
  } finally {
    await page.close();
  }
}

async function checkCompetitionVideo(width) {
  const page = await browser.newPage({
    ...(width === 390 ? devices['iPhone 13'] : {}),
    viewport: { width, height: 844 }, reducedMotion: 'reduce',
  });
  try {
    await page.goto(base + '/sorevnovaniya/');
    const card = page.locator('#competitions figure');
    assert.match(await card.locator('figcaption').innerText(), /СК «Родина».*Второй заплыв/);
    const video = card.locator('video');
    assert.equal(await video.getAttribute('src'), '/media/video/rodina-competition-2026-12-12.mp4');
    assert.equal(await video.getAttribute('preload'), 'none');
    assert.equal(await video.getAttribute('controls'), null);
    const play = card.getByRole('button', { name: /Смотреть: Второй заплыв/ });
    await play.scrollIntoViewIfNeeded();
    await page.waitForFunction(() => document.querySelector('#competitions figure img')?.naturalWidth > 0);
    await play.click();
    await page.waitForFunction(() => {
      const video = document.querySelector('#competitions figure video');
      return video?.controls && video?.currentTime > 0;
    });
    assert.equal(await video.evaluate((el) => el.duration), 8);
    console.log('Соревнования: постер и воспроизведение', width, 'OK');
  } finally {
    await page.close();
  }
}

try {
  for (const width of [390, 1024, 1280]) await checkCompetitionsNavigation(width);
  for (const width of [390, 1280]) await checkCompetitionVideo(width);
  for (const width of [390, 1440]) {
    await checkWeekendBooking(width);
    await checkPickerHandoff(width);
    await checkTariffAmounts(width);
  }
  await checkItalicAccents();
  await checkWednesdayAvailable();
  await checkHomeBooking();
  await checkHomeCoachMedia();
  await checkHeroPrimi({ width: 1280, mobile: false, reducedMotion: 'no-preference' });
  await checkHeroPrimi({ width: 1280, mobile: false, reducedMotion: 'reduce' });
  await checkHeroPrimi({ width: 390, mobile: true, reducedMotion: 'no-preference' });
  for (const width of [320, 390, 1280]) await checkFirstLesson(width);
  for (const javaScriptEnabled of [true, false]) {
    await checkPoolBooking(javaScriptEnabled);
    console.log('/bassein/: переход к форме', javaScriptEnabled ? 'с JavaScript' : 'без JavaScript', 'OK');
  }
  console.log('Главная: контакты видны при открытом уведомлении о cookie');
  for (const path of ['/raspisanie/', '/price/']) {
    for (const slow of [false, true]) {
      await checkChoice(path, slow);
      console.log(path, slow ? 'до загрузки JavaScript' : 'после загрузки JavaScript', 'OK');
    }
  }
} finally {
  await browser.close();
}
