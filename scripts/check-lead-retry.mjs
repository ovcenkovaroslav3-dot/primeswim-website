// Synthetic browser regression: no real submissions or external requests.
import assert from 'node:assert/strict';
import { chromium } from 'playwright';
const base = 'http://127.0.0.1:4322';
const endpoint = 'https://lead.test.invalid/lead';
const browser = await chromium.launch({ channel: 'chrome' });
try {
  const context = await browser.newContext({ serviceWorkers: 'block', viewport: { width: 390, height: 844 } });
  const requests = [];
  await context.route('**/*', async route => {
    const request = route.request();
    const url = request.url();
    if (url === endpoint) {
      const headers = {
        'access-control-allow-origin': base,
        'access-control-allow-methods': 'POST, OPTIONS',
        'access-control-allow-headers': 'content-type',
      };
      if (request.method() === 'OPTIONS') return route.fulfill({ status: 204, headers });
      if (request.method() !== 'POST') return route.abort();
      requests.push(request.postDataJSON());
      const n = requests.length;
      const reply = n === 1 ? { status: 503, data: { ok: false } }
        : n === 2 ? { status: 200, data: { ok: true } }
        : n === 3 ? { status: 409, data: { ok: false, code: 'request_conflict' } }
        : { status: 200, data: { ok: true, ticket: '2812-1234' } };
      return route.fulfill({ status: reply.status, headers, contentType: 'application/json', body: JSON.stringify(reply.data) });
    }
    if (new URL(url).origin === base && ['GET', 'HEAD'].includes(request.method())) return route.continue();
    return route.abort();
  });
  const page = await context.newPage();
  page.setDefaultTimeout(15_000);
  await page.goto(base + '/price/#booking');
  await page.locator('form input[name=name]').waitFor();
  await page.waitForFunction(() => !document.querySelector('form fieldset').disabled);
  await page.locator('[name=name]').fill('Синтетический тест');
  await page.locator('[name=phone]').fill('00000000000');
  await page.locator('[name=age]').selectOption('7-8');
  await page.locator('[name=consent]').check();
  const submit = page.locator('form button[type=submit]');
  await submit.click();
  await page.getByText('Сервер не подтвердил доставку.', { exact: false }).waitFor();
  assert.equal(requests.length, 1);
  await submit.click();
  await page.getByText('Не удалось подтвердить доставку заявки.', { exact: false }).waitFor();
  assert.equal(requests.length, 2);
  assert.equal(requests[0].requestId, requests[1].requestId);
  assert.equal(await page.getByText('Заявка принята', { exact: true }).count(), 0);
  await submit.click();
  await page.getByText('Ключ заявки не принят.', { exact: false }).waitFor();
  assert.equal(requests.length, 3);
  assert.equal(requests[2].requestId, requests[0].requestId);
  await page.locator('[name=name]').fill('Изменённый синтетический тест');
  await submit.click();
  await page.getByText('Новая отправка может создать ещё одну заявку.', { exact: false }).waitFor();
  assert.equal(requests.length, 3);
  assert.equal(await page.locator('[name=name]').inputValue(), 'Изменённый синтетический тест');
  // Further edit after the confirmation is displayed cannot reuse stale confirmation.
  await page.locator('[name=name]').fill('Уточнённый синтетический тест');
  await page.getByRole('button', { name: 'Всё равно отправить новую заявку' }).click();
  assert.equal(requests.length, 3);
  await page.getByRole('button', { name: 'Всё равно отправить новую заявку' }).click();
  await page.getByText('2812-1234', { exact: true }).waitFor();
  assert.equal(requests.length, 4);
  assert.notEqual(requests[3].requestId, requests[0].requestId);
  assert.equal(requests[3].name, 'Уточнённый синтетический тест');
  console.log('PASS: synthetic retry, malformed success, conflict, changed payload, explicit confirmation');
  await context.close();
} finally { await browser.close(); }
