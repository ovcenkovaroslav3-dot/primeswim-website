import assert from 'node:assert/strict';
import { test } from 'node:test';
import { readFileSync } from 'node:fs';

// Run only against a synthetic counter. No network requests or personal fields.
process.env.NEXT_PUBLIC_YANDEX_METRIKA_ID = 'synthetic-test';
const { trackGoal, trackGoalOnce } = await import('../src/lib/analytics.ts');

function fixture(initialConsent, ready, callback = () => {}) {
  let consent = initialConsent;
  const calls = [];
  const win = {
    localStorage: { getItem: () => consent },
  };
  const enable = () => {
    win.ym = (...args) => {
      callback();
      calls.push(args);
    };
  };
  if (ready) enable();
  globalThis.window = win;
  return { calls, enable, setConsent: (value) => { consent = value; } };
}

test('late consent: no event before consent; fresh interaction sends once', () => {
  const f = fixture(null, true);
  const flag = { current: false };
  try {
    assert.equal(trackGoalOnce(flag, 'start_form'), false);
    assert.equal(flag.current, false);
    assert.deepEqual(f.calls, []);
    f.setConsent('granted');
    assert.deepEqual(f.calls, []); // do not replay previous interactions
    assert.equal(trackGoalOnce(flag, 'start_form'), true);
    assert.equal(trackGoalOnce(flag, 'start_form'), true);
    assert.equal(trackGoal('lead_delivered'), true);
    assert.deepEqual(f.calls.map(([, action, goal, params]) => [action, goal, params]), [
      ['reachGoal', 'start_form', undefined],
      ['reachGoal', 'lead_delivered', undefined],
    ]);
  } finally { delete globalThis.window; }
});

test('late counter: new interaction can send after readiness', () => {
  const f = fixture('granted', false);
  const start = { current: false };
  const view = { current: false };
  try {
    assert.equal(trackGoalOnce(view, 'view_form'), false);
    assert.equal(trackGoalOnce(start, 'start_form'), false);
    f.enable();
    assert.deepEqual(f.calls, []);
    // The observer verifies that the form is presently visible; not a replay.
    assert.equal(trackGoalOnce(view, 'view_form'), true);
    assert.equal(trackGoalOnce(start, 'start_form'), true);
    assert.equal(trackGoalOnce(start, 'start_form'), true);
    assert.deepEqual(f.calls.map((a) => a[2]), ['view_form', 'start_form']);
  } finally { delete globalThis.window; }
});

test('denial and counter exception never consume the one-time goal', () => {
  let fail = true;
  const f = fixture('denied', true, () => { if (fail) throw new Error('mock error'); });
  const start = { current: false };
  try {
    assert.equal(trackGoalOnce(start, 'start_form'), false);
    assert.equal(trackGoal('lead_delivered'), false);
    f.setConsent('granted');
    assert.equal(trackGoalOnce(start, 'start_form'), false);
    fail = false;
    // A failed form request would produce only start_form; no lead_delivered call.
    assert.equal(trackGoalOnce(start, 'start_form'), true);
    assert.deepEqual(f.calls.map((a) => a[2]), ['start_form']);
  } finally { delete globalThis.window; }
});

test('production form wiring: fresh valid submit marks start before POST, delivery only on success', () => {
  const source = readFileSync(new URL('../src/components/sections/LeadForm.tsx', import.meta.url), 'utf8');
  const submit = source.slice(source.indexOf('const onSubmit = '));
  assert.match(submit, /if \(Object\.keys\(found\)\.length > 0\)[\s\S]*?return;[\s\S]*?markStarted\(\);[\s\S]*?await fetch\(endpoint,/);
  assert.match(submit, /if \(response\.ok && data\?\.ok\) \{[\s\S]*?trackGoal\('lead_delivered'\);/);
  assert.equal((source.match(/trackGoal\('lead_delivered'\)/g) || []).length, 1);
  assert.match(source, /trackGoalOnce\(formStarted, 'start_form'\)/);
  assert.match(source, /analyticsConsent !== 'granted'[\s\S]*?new IntersectionObserver/);
  assert.match(source, /entry\.isIntersecting\) && trackGoalOnce\(formViewed, 'view_form'\)/);
});
