// PR-only check of the exact local release ZIP; does not call any live service.
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { join } from 'node:path';
const root = fileURLToPath(new URL('../server/lead/', import.meta.url));
const archive = join(root, 'lead-function.zip');
const dist = join(root, 'dist');
const expected = ['index.js', 'package.json', 'server.js'];
const names = execFileSync('unzip', ['-Z1', archive], { encoding: 'utf8' }).trim().split(/\r?\n/).sort();
assert.deepEqual(names, expected, 'ZIP must contain only runtime files');
const digest = (bytes) => createHash('sha256').update(bytes).digest('hex');
const knownSecretPattern = /(?:-----BEGIN (?:RSA |EC |OPENSSH )?PRIVATE KEY-----|sk-(?:proj-)?[A-Za-z0-9_-]{20,}|gh[pousr]_[A-Za-z0-9]{20,}|AKIA[A-Z0-9]{16}|[0-9]{6,12}:[A-Za-z0-9_-]{30,})/;
const manifest = {};
for (const name of expected) {
  const packed = execFileSync('unzip', ['-p', archive, name], { maxBuffer: 8 * 1024 * 1024 });
  const local = readFileSync(join(dist, name));
  assert.ok(local.equals(packed), 'ZIP file must match local build byte-for-byte');
  assert.ok(!knownSecretPattern.test(packed.toString('utf8')), 'unexpected credential-shaped string in ZIP');
  manifest[name] = digest(packed);
}
assert.deepEqual(JSON.parse(readFileSync(join(dist, 'package.json'), 'utf8')), {
  name: 'primeswim-lead', private: true, type: 'commonjs', main: 'server.js',
});

// This program must be started by CI with an empty inherited environment.
// The bundled function is loaded only after configuring a fake recipient/transport.
assert.ok(!process.env.MAX_BOT_TOKEN && !process.env.MAX_CHAT_ID && !process.env.MAX_USER_ID);
process.env.MAX_BOT_TOKEN = 'synthetic-token';
process.env.MAX_CHAT_ID = 'synthetic-chat';
process.env.MAX_API_BASE = 'https://lead.test.invalid';
const originalFetch = globalThis.fetch;
const originalLog = console.log;
const logs = [];
let finish;
let calls = 0;
let errorBodyReads = 0;
globalThis.fetch = async (url, options) => {
  assert.equal(new URL(url).origin, 'https://lead.test.invalid');
  assert.equal(new URL(url).pathname, '/messages');
  assert.equal(options.method, 'POST');
  assert.equal(options.headers.Authorization, 'synthetic-token');
  calls += 1;
  if (calls === 1) return new Promise(resolve => { finish = resolve; });
  if (calls === 2) return {
    ok: false, status: 400, body: null,
    text: async () => { errorBodyReads += 1; return 'SYNTHETIC_PRIVATE'; },
  };
  return { ok: true };
};
console.log = message => { logs.push(String(message)); };
try {
  const require = createRequire(import.meta.url);
  const { handler } = require(join(dist, 'index.js'));
  assert.equal(typeof handler, 'function');
  const origin = 'https://www.primeswim.ru';
  const payload = {
    name: 'Synthetic', phone: '00000000000', age: '7-8',
    program: 'beginners', comment: '', consent: true, hpx7: '', requestId: 'mock-1',
  };
  const call = (overrides = {}) => handler({
    httpMethod: 'POST', headers: { origin }, body: JSON.stringify({ ...payload, ...overrides }),
    requestContext: { identity: { sourceIp: '203.0.113.9' } },
  });
  const denied = await handler({ httpMethod: 'POST', headers: { origin: 'https://example.invalid' }, body: '{}' });
  assert.equal(denied.statusCode, 403);
  assert.equal(calls, 0);
  const first = call();
  const pending = await call();
  assert.equal(pending.statusCode, 409);
  assert.equal(JSON.parse(pending.body).code, 'request_in_flight');
  const conflict = await call({ name: 'Synthetic edit' });
  assert.equal(conflict.statusCode, 409);
  assert.equal(JSON.parse(conflict.body).code, 'request_conflict');
  assert.equal(calls, 1);
  assert.equal(typeof finish, 'function');
  finish({ ok: true });
  const success = await first;
  assert.equal(success.statusCode, 200);
  const ticket = JSON.parse(success.body).ticket;
  assert.match(ticket, /^\d{4}-\d{4}$/);
  const duplicate = await call();
  assert.equal(JSON.parse(duplicate.body).ticket, ticket);
  assert.equal(JSON.parse(duplicate.body).duplicate, true);
  assert.equal(calls, 1);
  const refused = await call({ requestId: 'mock-2' });
  assert.equal(refused.statusCode, 502);
  assert.equal(errorBodyReads, 0);
  assert.equal(calls, 2);
  const recovered = await call({ requestId: 'mock-2' });
  assert.equal(recovered.statusCode, 200);
  assert.equal(calls, 3);
  assert.ok(!logs.join('\n').includes('SYNTHETIC_PRIVATE'));
  assert.ok(!logs.join('\n').includes('00000000000'));
  assert.ok(!logs.join('\n').includes('synthetic-token'));
} finally {
  console.log = originalLog;
  globalThis.fetch = originalFetch;
  delete process.env.MAX_BOT_TOKEN;
  delete process.env.MAX_CHAT_ID;
  delete process.env.MAX_API_BASE;
}
console.log('PASS: local release ZIP exact files, bytes and synthetic index.handler smoke');
console.log(JSON.stringify({ archiveSha256: digest(readFileSync(archive)), fileSha256: manifest }));
