import {test} from 'node:test';
import assert from 'node:assert/strict';
import worker, {rateLimited, resetLimits, resetPlanCache, makePass, readPass, seal, unseal, findPlan, activePlan, preview} from '../src/index.js';
import {TOOLS, SCHEMA} from '../src/tools.js';

const ORIGIN = 'https://thevelvetdesk.org';
const IMG = 'A'.repeat(400);
const kv = () => { const m = new Map(); return {m, get: async k => m.get(k) ?? null, put: async (k, v) => { m.set(k, v); }}; };
const baseEnv = () => ({ANTHROPIC_API_KEY: 'test-key', TOKEN_SECRET: 'secret-for-tests', STRIPE_SECRET_KEY: 'rk_test', ALLOWED_ORIGINS: 'https://preview.example', SCANS: kv()});
const answer = {ok: true, item: 'Pyrex mixing bowl set, 3 pieces, good condition', summary: 'Sells steadily.', headline_label: 'Typical used price', headline_value: '$45 to $70',
  rows: [{label: 'Quick sale', value: '$40', note: '', search: ''}, {label: 'Typical sale', value: '$55', note: '', search: ''}],
  sections: [{heading: 'What raises the price', items: ['Original box', 'No chips']}], search_query: 'Pyrex mixing bowl set', confidence: 'medium', caveat: 'Pattern not confirmed.'};
const reply = (obj = answer, stop = 'end_turn') => ({stop_reason: stop, content: [{type: 'text', text: typeof obj === 'string' ? obj : JSON.stringify(obj)}]});
const fakeClient = (calls, r = reply()) => ({beta: {messages: {create: async p => { calls.push(p); return r; }}}});
const post = (path, body, origin = ORIGIN, ip = '1.1.1.1') => new Request('https://vv.example.workers.dev' + path,
  {method: 'POST', headers: {'content-type': 'application/json', origin, 'cf-connecting-ip': ip}, body: JSON.stringify(body)});
const scanBody = (tool = 'resale', extra = {}) => ({tool, image: IMG, media_type: 'image/jpeg', ...extra});

test('every tool has a prompt, model and preview setting', () => {
  for (const key of ['resale', 'dish', 'fridge', 'car', 'home', 'plant', 'outfit', 'label']) {
    assert.ok(TOOLS[key]?.prompt.length > 100, key);
    assert.equal(typeof TOOLS[key].showLabels, 'boolean', key);
  }
  assert.equal(SCHEMA.additionalProperties, false);
});

test('scan returns a preview with no figures, plus a sealed result', async () => {
  resetLimits();
  const env = baseEnv(), calls = [];
  const r = await worker.fetch(post('/scan', scanBody()), env, {}, {client: fakeClient(calls)});
  assert.equal(r.status, 200);
  assert.equal(r.headers.get('access-control-allow-origin'), ORIGIN);
  const body = await r.json();
  assert.equal(body.full, false);
  assert.equal(body.result, undefined);
  const text = JSON.stringify(body.preview);
  assert.ok(!text.includes('$'), 'preview must not leak prices');
  assert.equal(body.preview.item, answer.item);
  assert.deepEqual(body.preview.rows, [{label: 'Quick sale'}, {label: 'Typical sale'}]);
  assert.deepEqual(body.preview.sections, [{heading: 'What raises the price', count: 2}]);
  assert.match(body.id, /^[A-Za-z0-9]{16}$/);
  const opened = await unseal(env.TOKEN_SECRET, body.sealed);
  assert.equal(opened.i, body.id);
  assert.deepEqual(opened.r, answer);
  const p = calls[0];
  assert.equal(p.model, 'claude-sonnet-5-5');
  assert.equal(p.output_config.format.type, 'json_schema');
  assert.match(p.system, /Resale check/);
  assert.equal(p.messages[0].content[0].source.data, IMG);
});

test('tools that hide row names in the preview', () => {
  assert.deepEqual(preview('fridge', answer).rows, [{label: ''}, {label: ''}]);
  assert.deepEqual(preview('plant', answer).rows, [{label: ''}, {label: ''}]);
});

test('an unusable photo is answered in full for free', async () => {
  resetLimits();
  const bad = {...answer, ok: false, summary: 'Take a closer photo of the label.', rows: [], sections: []};
  const body = await (await worker.fetch(post('/scan', scanBody('label')), baseEnv(), {}, {client: fakeClient([], reply(bad))})).json();
  assert.equal(body.full, true);
  assert.equal(body.result.summary, bad.summary);
});

test('MODEL variable overrides the model', async () => {
  resetLimits();
  const calls = [];
  await worker.fetch(post('/scan', scanBody('plant')), {...baseEnv(), MODEL: 'claude-haiku-5-5'}, {}, {client: fakeClient(calls)});
  assert.equal(calls[0].model, 'claude-haiku-5-5');
});

test('other sites are refused; allowed preview sites pass', async () => {
  const r = await worker.fetch(post('/scan', scanBody(), 'https://evil.example'), baseEnv(), {}, {client: fakeClient([])});
  assert.equal(r.status, 403);
  assert.equal(r.headers.get('access-control-allow-origin'), null);
  const pre = await worker.fetch(new Request('https://x.dev/scan', {method: 'OPTIONS', headers: {origin: 'https://preview.example'}}), baseEnv());
  assert.equal(pre.status, 204);
});

test('bad input is rejected before any model call', async () => {
  resetLimits();
  const calls = [], c = fakeClient(calls), env = baseEnv();
  assert.equal((await worker.fetch(post('/scan', scanBody('nope')), env, {}, {client: c})).status, 400);
  assert.equal((await worker.fetch(post('/scan', scanBody('car', {media_type: 'image/heic'})), env, {}, {client: c})).status, 415);
  assert.equal((await worker.fetch(post('/scan', scanBody('car', {image: 'not base64!!'.repeat(20)})), env, {}, {client: c})).status, 400);
  assert.equal((await worker.fetch(post('/scan', scanBody('car', {image: 'A'.repeat(5 * 1024 * 1024 + 4)})), env, {}, {client: c})).status, 413);
  assert.equal(calls.length, 0);
});

test('missing secrets give a clear not-switched-on answer', async () => {
  assert.equal((await worker.fetch(post('/scan', scanBody()), {ANTHROPIC_API_KEY: 'k'}, {}, {client: fakeClient([])})).status, 503);
  assert.equal((await worker.fetch(post('/unlock', {}), {TOKEN_SECRET: 't'})).status, 503);
  assert.equal((await worker.fetch(post('/member', {}), {TOKEN_SECRET: 't', STRIPE_SECRET_KEY: 'k'})).status, 503);
});

test('refusal and garbled output become friendly errors', async () => {
  resetLimits();
  assert.equal((await worker.fetch(post('/scan', scanBody('home')), baseEnv(), {}, {client: fakeClient([], reply('', 'refusal'))})).status, 422);
  assert.equal((await worker.fetch(post('/scan', scanBody('home')), baseEnv(), {}, {client: fakeClient([], reply('{oops'))})).status, 502);
});

test('per-IP limit kicks in', async () => {
  resetLimits();
  const lim = {perMinute: 2, perDay: 3}, t = 1_000_000_000_000;
  assert.equal(rateLimited('k', lim, t), false);
  assert.equal(rateLimited('k', lim, t), false);
  assert.equal(rateLimited('k', lim, t), true);
  assert.equal(rateLimited('k', lim, t + 61000), false);
  assert.equal(rateLimited('k', lim, t + 62000), true);
  resetLimits();
  const codes = [];
  for (let i = 0; i < 6; i++) codes.push((await worker.fetch(post('/scan', scanBody('label'), ORIGIN, '9.9.9.9'), baseEnv(), {}, {client: fakeClient([])})).status);
  assert.deepEqual(codes, [200, 200, 200, 200, 429, 429]);
});

test('sealed results cannot be read or altered without the secret', async () => {
  const s = await seal('a', {i: 'x', r: answer});
  assert.deepEqual((await unseal('a', s)).r, answer);
  await assert.rejects(unseal('b', s), {status: 400});
  await assert.rejects(unseal('a', s.slice(0, -2) + (s.endsWith('AA') ? 'BB' : 'AA')), {status: 400});
  await assert.rejects(unseal('a', 'junk'), {status: 400});
});

function stripe(sessions = {}, extra = {}) {
  const seen = [];
  const f = async (u, init) => {
    seen.push([u, init.headers.authorization]);
    const m = u.match(/checkout\/sessions\/([^?]+)/);
    if (m) return sessions[m[1]] ? Response.json(sessions[m[1]]) : new Response('{}', {status: 404});
    for (const [k, v] of Object.entries(extra)) if (u.includes(k)) return Response.json(v);
    return Response.json({data: []});
  };
  f.seen = seen;
  return f;
}

test('unlock returns the full result only for a paid $2 checkout tied to this scan', async () => {
  resetLimits();
  const env = baseEnv();
  const scan = await (await worker.fetch(post('/scan', scanBody()), env, {}, {client: fakeClient([])})).json();
  const good = {mode: 'payment', status: 'complete', payment_status: 'paid', client_reference_id: scan.id, amount_total: 200};
  const f = stripe({
    cs_test_goodsession123: good,
    cs_test_otherscan12345: {...good, client_reference_id: 'someotherscan123'},
    cs_test_unpaid12345678: {...good, payment_status: 'unpaid'},
    cs_test_cheap123456789: {...good, amount_total: 100}
  });
  const unlock = sid => worker.fetch(post('/unlock', {sealed: scan.sealed, session_id: sid}), env, {}, {fetch: f});
  const ok = await unlock('cs_test_goodsession123');
  assert.equal(ok.status, 200);
  assert.deepEqual((await ok.json()).result, answer);
  assert.equal(f.seen[0][1], 'Bearer rk_test');
  for (const sid of ['cs_test_otherscan12345', 'cs_test_unpaid12345678', 'cs_test_cheap123456789', 'cs_test_missing1234567'])
    assert.equal((await unlock(sid)).status, 402, sid);
  assert.equal((await unlock('../customers')).status, 400);
});

test('monthly plan: only a completed checkout gives a pass; an email alone gets nothing', async () => {
  resetLimits(); resetPlanCache();
  const env = {...baseEnv(), PLAN_SCANS: '2'};
  const planSub = {status: 'active', items: {data: [{current_period_start: 1765000000, price: {unit_amount: 999, recurring: {interval: 'month'}}}]}};
  const otherSub = {status: 'active', items: {data: [{price: {unit_amount: 1000, recurring: {interval: 'month'}}}]}};
  const f = stripe({cs_test_plansession12: {mode: 'subscription', status: 'complete', customer: 'cus_A1', subscription: planSub},
    cs_test_otherplan1234: {mode: 'subscription', status: 'complete', customer: 'cus_C3', subscription: otherSub}},
    {'customer=cus_A1': {data: [otherSub, planSub]}});
  let r = await worker.fetch(post('/member', {session_id: 'cs_test_plansession12'}), env, {}, {fetch: f});
  assert.equal(r.status, 200);
  const {token, left} = await r.json();
  assert.equal(left, 2);
  assert.deepEqual(await readPass(env.TOKEN_SECRET, token), {customer: 'cus_A1'});
  // An email address is no longer accepted, and Stripe is never searched by email
  const before = f.seen.length;
  assert.equal((await worker.fetch(post('/member', {email: 'me@example.com'}), env, {}, {fetch: f})).status, 400);
  assert.equal(f.seen.length, before);
  assert.ok(!f.seen.some(([u]) => u.includes('email=')));
  // Another subscription on the same Stripe account (e.g. $10/mo) doesn't count
  assert.equal((await worker.fetch(post('/member', {session_id: 'cs_test_otherplan1234'}), env, {}, {fetch: f})).status, 404);
  // Members get full results with no seal, counted against the plan
  const c = fakeClient([]);
  const s1 = await (await worker.fetch(post('/scan', scanBody('outfit', {token})), env, {}, {client: c, fetch: f})).json();
  assert.equal(s1.full, true);
  assert.deepEqual(s1.result, answer);
  assert.equal(s1.left, 1);
  assert.ok(env.SCANS.m.has('scans:cus_A1:1765000000'));
  // A failed scan isn't counted
  await worker.fetch(post('/scan', scanBody('outfit', {token})), env, {}, {client: fakeClient([], reply('{bad')), fetch: f});
  const s2 = await (await worker.fetch(post('/scan', scanBody('outfit', {token})), env, {}, {client: c, fetch: f})).json();
  assert.equal(s2.left, 0);
  assert.equal((await worker.fetch(post('/scan', scanBody('outfit', {token})), env, {}, {client: c, fetch: f})).status, 402);
  assert.equal((await worker.fetch(post('/scan', scanBody('outfit', {token: token.replace(/.$/, 'x')})), env, {}, {client: c, fetch: f})).status, 401);
});

test('a cancelled plan stops working even with a valid pass', async () => {
  resetLimits(); resetPlanCache();
  const env = baseEnv();
  const token = await makePass(env.TOKEN_SECRET, 'cus_Gone', Date.now() + 86400000);
  const f = stripe({}, {'customer=cus_Gone': {data: [{status: 'canceled', items: {data: [{price: {unit_amount: 999, recurring: {interval: 'month'}}}]}}]}});
  const calls = [];
  const r = await worker.fetch(post('/scan', scanBody('resale', {token})), env, {}, {client: fakeClient(calls), fetch: f});
  assert.equal(r.status, 402);
  assert.equal(calls.length, 0, 'no model call for an inactive plan');
  // Plan checks are cached briefly per customer
  const g = stripe({}, {'customer=cus_P': {data: [{status: 'active', items: {data: [{current_period_start: 1, price: {unit_amount: 999, recurring: {interval: 'month'}}}]}}]}});
  await activePlan(env, 'cus_P', g, 1000); await activePlan(env, 'cus_P', g, 2000);
  assert.equal(g.seen.length, 1);
  await activePlan(env, 'cus_P', g, 1000 + 11 * 60 * 1000);
  assert.equal(g.seen.length, 2);
});

test('member passes are signed and expire', async () => {
  const now = Date.now();
  const p = await makePass('s1', 'cus_X', now + 1000);
  assert.ok(await readPass('s1', p, now));
  assert.equal(await readPass('s2', p, now), null);
  assert.equal(await readPass('s1', p, now + 2000), null);
});
