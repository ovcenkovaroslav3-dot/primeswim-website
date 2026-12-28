import { test } from 'node:test';
import assert from 'node:assert/strict';
import { serializeJsonLd } from './json-ld.ts';

test('JSON-LD cannot close its containing script and retains original JSON data', () => {
  const data = { name: '</script><b>SYNTHETIC</b>' };
  const json = serializeJsonLd(data);
  assert.ok(!json.includes('<'));
  assert.deepEqual(JSON.parse(json), data);
});
