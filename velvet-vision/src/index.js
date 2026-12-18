// velvet-vision: the Worker behind The Velvet Desk photo tools.
//   POST /scan    {tool, image, media_type, token?}  -> free preview + sealed full result (or the full result for members)
//   POST /unlock  {sealed, session_id}               -> full result, once Stripe shows the $2 checkout was paid for this scan
//   POST /member  {session_id}                       -> member pass for the monthly plan (needs the SCANS KV binding)
//                 Only a completed Stripe checkout gives a pass; an email address alone never does.
//   GET  /        health check
// Secrets: ANTHROPIC_API_KEY, STRIPE_SECRET_KEY (restricted, read only), TOKEN_SECRET.
// Photos go to the Anthropic API and are never stored here. Results are sealed (encrypted)
// and kept by the visitor's browser until they pay, so the Worker needs no database for single scans.
import Anthropic from '@anthropic-ai/sdk';
import {TOOLS, SCHEMA, SYSTEM} from './tools.js';

const SITE_ORIGINS = ['https://thevelvetdesk.org', 'https://www.thevelvetdesk.org'];
const MEDIA_TYPES = ['image/jpeg', 'image/png', 'image/webp', 'image/gif'];
const MAX_BODY = 7 * 1024 * 1024;
const MAX_IMAGE_B64 = 5 * 1024 * 1024;     // Anthropic's per-image limit
const SEAL_HOURS = 72;                     // how long a preview can still be unlocked
const PASS_DAYS = 400;                     // member pass; each scan still checks Stripe that the plan is active
const PLAN_CACHE_MS = 10 * 60 * 1000;      // how long one instance trusts a plan check

// Per-IP limits, kept in this Worker instance's memory: a speed bump against scripted abuse.
// The Anthropic monthly spending limit is the hard ceiling.
const LIMITS = {
  scan: {perMinute: 4, perDay: 30},
  member: {perMinute: 10, perDay: 120},
  stripe: {perMinute: 6, perDay: 60}
};
const hits = new Map();

export function rateLimited(key, limit, now = Date.now()) {
  const minute = Math.floor(now / 60000), day = Math.floor(now / 86400000);
  let h = hits.get(key);
  if (!h || h.day !== day) h = {day, dayCount: 0, minute, minuteCount: 0};
  if (h.minute !== minute) { h.minute = minute; h.minuteCount = 0; }
  if (h.minuteCount >= limit.perMinute || h.dayCount >= limit.perDay) { hits.set(key, h); return true; }
  h.minuteCount++; h.dayCount++;
  hits.set(key, h);
  if (hits.size > 50000) hits.clear();
  return false;
}
export function resetLimits() { hits.clear(); }

const err = (status, message) => Object.assign(Error(message), {status});

function allowedOrigin(origin, env) {
  if (!origin) return null;
  const extra = String(env.ALLOWED_ORIGINS || '').split(',').map(s => s.trim()).filter(Boolean);
  return SITE_ORIGINS.includes(origin) || extra.includes(origin) ? origin : null;
}
function json(body, status, origin) {
  const headers = {'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store', 'vary': 'Origin'};
  if (origin) headers['access-control-allow-origin'] = origin;
  return new Response(JSON.stringify(body), {status, headers});
}
const fail = (status, message, origin) => json({ok: false, error: message}, status, origin);

// ---- small crypto helpers (Web Crypto, available in Workers and Node) ----
const enc = new TextEncoder(), dec = new TextDecoder();
const b64url = buf => { let s = ''; for (const b of new Uint8Array(buf)) s += String.fromCharCode(b); return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''); };
const unb64url = s => Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/') + '==='.slice((s.length + 3) % 4)), c => c.charCodeAt(0));
async function hmac(secret, text) {
  const key = await crypto.subtle.importKey('raw', enc.encode(secret), {name: 'HMAC', hash: 'SHA-256'}, false, ['sign']);
  return b64url(await crypto.subtle.sign('HMAC', key, enc.encode(text)));
}
async function sealKey(secret) {
  const raw = await crypto.subtle.digest('SHA-256', enc.encode('velvet-vision-seal:' + secret));
  return crypto.subtle.importKey('raw', raw, 'AES-GCM', false, ['encrypt', 'decrypt']);
}
export async function seal(secret, payload) {
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const data = await crypto.subtle.encrypt({name: 'AES-GCM', iv}, await sealKey(secret), enc.encode(JSON.stringify(payload)));
  return b64url(iv) + '.' + b64url(data);
}
export async function unseal(secret, sealed) {
  const m = typeof sealed === 'string' && sealed.length < 200000 && sealed.match(/^([\w-]{16})\.([\w-]+)$/);
  if (!m) throw err(400, 'This preview could not be read. Please scan the photo again.');
  try {
    return JSON.parse(dec.decode(await crypto.subtle.decrypt({name: 'AES-GCM', iv: unb64url(m[1])}, await sealKey(secret), unb64url(m[2]))));
  } catch { throw err(400, 'This preview could not be read. Please scan the photo again.'); }
}

// Member pass: "m2.<customer>.<expires>.<signature>". It names the Stripe customer only;
// whether the plan is still active, and which month it is in, is checked with Stripe on each scan.
export async function makePass(secret, customer, expires) {
  const body = ['m2', customer, expires].join('.');
  return body + '.' + await hmac(secret, body);
}
export async function readPass(secret, pass, now = Date.now()) {
  const m = secret && typeof pass === 'string' && pass.match(/^m2\.(cus_\w{1,64})\.(\d{10,15})\.([\w-]+)$/);
  if (!m || Number(m[2]) < now) return null;
  const expected = await hmac(secret, ['m2', m[1], m[2]].join('.'));
  if (expected.length !== m[3].length) return null;
  let diff = 0;
  for (let i = 0; i < expected.length; i++) diff |= expected.charCodeAt(i) ^ m[3].charCodeAt(i);
  return diff === 0 ? {customer: m[1]} : null;
}

async function readJson(request) {
  if (Number(request.headers.get('content-length') || 0) > MAX_BODY) throw err(413, 'That photo is too large. Try one under 5 MB.');
  const text = await request.text();
  if (text.length > MAX_BODY) throw err(413, 'That photo is too large. Try one under 5 MB.');
  try { return JSON.parse(text) || {}; } catch { throw err(400, 'Bad request.'); }
}

// ---- Stripe (read only) ----
async function stripeGet(env, path, fetchImpl) {
  const r = await fetchImpl('https://api.stripe.com/v1/' + path, {headers: {authorization: 'Bearer ' + env.STRIPE_SECRET_KEY}});
  if (r.status === 404) return null;
  if (!r.ok) throw err(502, 'Could not reach the payment service. Please try again.');
  return r.json();
}
const sessionId = s => typeof s === 'string' && /^cs_(live|test)_[A-Za-z0-9]{10,200}$/.test(s) ? s : null;
const planAmount = env => Number(env.PLAN_AMOUNT_CENTS || 999);
const scanAmount = env => Number(env.SCAN_AMOUNT_CENTS || 200);
export const scanLimit = env => Number(env.PLAN_SCANS || 100);

// Is this a monthly-plan subscription (not some other subscription on the same Stripe account)?
function isPlan(sub, env) {
  if (!sub || !['active', 'trialing'].includes(sub.status)) return false;
  return (sub.items?.data || []).some(i => env.PLAN_PRICE_ID ? i.price?.id === env.PLAN_PRICE_ID
    : i.price?.unit_amount === planAmount(env) && i.price?.recurring?.interval === 'month');
}
function periodOf(sub) {
  const start = sub.items?.data?.[0]?.current_period_start || sub.current_period_start || Math.floor(Date.now() / 1000);
  return String(start);
}
// From a completed checkout (the Stripe redirect after subscribing) to the plan it started.
export async function findPlan(env, {session_id}, fetchImpl = fetch) {
  if (!session_id) return null;
  const s = await stripeGet(env, 'checkout/sessions/' + session_id + '?expand[]=subscription', fetchImpl);
  if (!s || s.mode !== 'subscription' || s.status !== 'complete' || !s.customer) return null;
  const sub = typeof s.subscription === 'object' ? s.subscription : await stripeGet(env, 'subscriptions/' + s.subscription, fetchImpl);
  return isPlan(sub, env) ? {customer: s.customer, period: periodOf(sub)} : null;
}

// Is this customer's plan active right now, and which billing month is it in?
const planCache = new Map();
export function resetPlanCache() { planCache.clear(); }
export async function activePlan(env, customer, fetchImpl = fetch, now = Date.now()) {
  const hit = planCache.get(customer);
  if (hit && hit.at > now - PLAN_CACHE_MS) return hit.plan;
  const subs = await stripeGet(env, 'subscriptions?status=all&limit=20&customer=' + encodeURIComponent(customer), fetchImpl);
  const sub = (subs?.data || []).find(x => isPlan(x, env));
  const plan = sub ? {customer, period: periodOf(sub)} : null;
  planCache.set(customer, {at: now, plan});
  return plan;
}

// ---- the model call ----
export async function ask(env, tool, image, mediaType, client) {
  const t = TOOLS[tool];
  const anthropic = client || new Anthropic({apiKey: env.ANTHROPIC_API_KEY, maxRetries: 1, timeout: 60000});
  const response = await anthropic.beta.messages.create({
    model: env.MODEL || t.model,
    max_tokens: 8000,
    betas: ['server-side-fallback-2026-07-01'],
    fallbacks: 'default',
    output_config: {effort: 'low', format: {type: 'json_schema', schema: SCHEMA}},
    system: SYSTEM + '\n\n' + t.prompt,
    messages: [{role: 'user', content: [
      {type: 'image', source: {type: 'base64', media_type: mediaType, data: image}},
      {type: 'text', text: 'Here is the photo. Answer for this tool.'}
    ]}]
  });
  if (response.stop_reason === 'refusal') throw err(422, "This photo can't be checked. Try a different one.");
  if (response.stop_reason === 'max_tokens') throw err(502, 'The answer ran long. Please try again.');
  const text = response.content.filter(b => b.type === 'text').map(b => b.text).join('');
  try { return JSON.parse(text); } catch { throw err(502, 'The answer came back garbled. Please try again.'); }
}

// What a visitor sees before paying: what the photo shows and the shape of the answer, no figures.
export function preview(tool, r) {
  const t = TOOLS[tool];
  return {
    ok: r.ok, item: r.item, confidence: r.confidence, headline_label: r.headline_label,
    rows: (r.rows || []).map(x => ({label: t.showLabels ? x.label : ''})),
    sections: (r.sections || []).map(s => ({heading: s.heading, count: (s.items || []).length}))
  };
}

const newId = () => b64url(crypto.getRandomValues(new Uint8Array(12))).replace(/[^A-Za-z0-9]/g, 'x');

async function memberUsed(env, pass, fetchImpl) {
  if (!env.SCANS || !env.STRIPE_SECRET_KEY) throw err(503, 'The monthly plan is not switched on yet.');
  const plan = await activePlan(env, pass.customer, fetchImpl);
  if (!plan) throw err(402, "Your monthly plan isn't active. Renew it or pay for this scan.");
  const key = 'scans:' + plan.customer + ':' + plan.period;
  const used = Number(await env.SCANS.get(key) || 0);
  if (used >= scanLimit(env)) throw err(402, 'You have used all ' + scanLimit(env) + ' scans this month. They reset when your plan renews.');
  return {key, used};
}

export default {
  async fetch(request, env, ctx, deps = {}) {
    const url = new URL(request.url);
    const origin = allowedOrigin(request.headers.get('origin'), env);
    const fetchImpl = deps.fetch || fetch;

    if (request.method === 'OPTIONS') {
      if (!origin) return new Response(null, {status: 403});
      return new Response(null, {status: 204, headers: {
        'access-control-allow-origin': origin, 'access-control-allow-methods': 'POST, OPTIONS',
        'access-control-allow-headers': 'content-type', 'access-control-max-age': '86400', 'vary': 'Origin'}});
    }
    if (request.method === 'GET' && url.pathname === '/') {
      const ready = Boolean(env.ANTHROPIC_API_KEY && env.TOKEN_SECRET), paid = Boolean(env.STRIPE_SECRET_KEY);
      return json({ok: true, service: 'velvet-vision', scanning: ready, payments: paid, plan: Boolean(paid && env.SCANS), tools: Object.keys(TOOLS)}, 200, origin);
    }
    if (request.method !== 'POST') return fail(405, 'Not allowed.', origin);
    if (!origin) return fail(403, 'This service only answers thevelvetdesk.org.', null);
    const ip = request.headers.get('cf-connecting-ip') || 'unknown';

    try {
      if (url.pathname === '/ledger') {
        if (rateLimited('ledger:'+ip, LIMITS.stripe)) return fail(429,'Retry later',origin);
        const {session,statement} = await readJson(request);
        if (!sessionId(session) || !session.startsWith('cs_live_')) return fail(400,'Invalid receipt',origin);
        const s = await stripeGet(env,'checkout/sessions/'+session,fetchImpl);
        const [key,first] = (s?.client_reference_id || '').split('_');
        const deny = () => fail(403,'Check your Ledgerpath receipt or subscription.',origin);
        if (!/^[a-f0-9]{64}$/.test(first) || !s?.livemode || s.status!=='complete' || s.payment_status!=='paid' || s.currency!=='usd' || !/^[a-f0-9]{64}$/.test(key)) return deny();
        if (s.mode==='payment' && s.payment_link==='plink_1UnpkS85dWAjSsrAMGEfX9cK' && s.amount_total===900)
          return json({paid:true,key},200,origin);
        if (s.mode!=='subscription'||s.payment_link!=='plink_1UnpkV85dWAjSsrALhgQgref'||s.amount_total!==2900||!s.subscription) return deny();
        const sub=await stripeGet(env,'subscriptions/'+s.subscription,fetchImpl);
        const item=sub?.items?.data?.[0];
        const start=item?.current_period_start ?? sub?.current_period_start;
        const end=item?.current_period_end ?? sub?.current_period_end;
        const now=Date.now()/1000;
        if (sub?.status!=='active'||item?.price?.id!=='price_1UnpkK85dWAjSsrANQl7ptIE'||!(start<=now && now<end)) return deny();
        if (statement!==undefined && !/^[a-f0-9]{64}$/.test(statement)) return deny();
        const quota=env.LEDGER.get(env.LEDGER.idFromName(s.subscription+':'+start));
        const count=await quota.fetch('https://quota/',{method:'POST',body:JSON.stringify({key:s.created>=start-86400?first:null,statement})});
        if (!count.ok) return fail(409,'All 30 statements used this month.',origin);
        return json({paid:true,key,member:true,left:await count.json()},200,origin);
      }
      if (url.pathname === '/scan') {
        if (!env.ANTHROPIC_API_KEY || !env.TOKEN_SECRET) return fail(503, 'Photo scanning is not switched on yet.', origin);
        const {tool, image, media_type: mediaType, token} = await readJson(request);
        if (!TOOLS[tool]) return fail(400, 'Unknown tool.', origin);
        if (!MEDIA_TYPES.includes(mediaType)) return fail(415, 'Use a JPG, PNG, WebP or GIF photo.', origin);
        if (typeof image !== 'string' || image.length < 100 || !/^[A-Za-z0-9+/=]+$/.test(image)) return fail(400, 'That photo could not be read.', origin);
        if (image.length > MAX_IMAGE_B64) return fail(413, 'That photo is too large. Try one under 5 MB.', origin);
        const pass = token ? await readPass(env.TOKEN_SECRET, token) : null;
        if (token && !pass) return fail(401, "Your member link isn't valid. Open it again, or email support with your Stripe receipt.", origin);
        if (rateLimited((pass ? 'm:' : 's:') + ip, pass ? LIMITS.member : LIMITS.scan)) return fail(429, 'Too many scans at once. Wait a minute and try again.', origin);
        const usage = pass ? await memberUsed(env, pass, fetchImpl) : null;
        const result = await ask(env, tool, image, mediaType, deps.client);
        let left = null;
        if (usage) { // count only scans that came back with an answer
          await env.SCANS.put(usage.key, String(usage.used + 1), {expirationTtl: 60 * 60 * 24 * 40});
          left = scanLimit(env) - usage.used - 1;
        }
        // A photo the tool can't use is answered in full for free: it only says what photo to take.
        if (pass || result.ok === false) return json({ok: true, tool, full: true, result, left}, 200, origin);
        const id = newId();
        const sealed = await seal(env.TOKEN_SECRET, {i: id, t: tool, x: Date.now() + SEAL_HOURS * 3600000, r: result});
        return json({ok: true, tool, full: false, id, preview: preview(tool, result), sealed}, 200, origin);
      }

      if (url.pathname === '/unlock') {
        if (!env.STRIPE_SECRET_KEY || !env.TOKEN_SECRET) return fail(503, 'Payments are not switched on yet.', origin);
        if (rateLimited('p:' + ip, LIMITS.stripe)) return fail(429, 'Too many tries. Wait a minute and try again.', origin);
        const body = await readJson(request);
        const sid = sessionId(body.session_id);
        if (!sid) return fail(400, 'Payment reference missing.', origin);
        const data = await unseal(env.TOKEN_SECRET, body.sealed);
        const s = await stripeGet(env, 'checkout/sessions/' + sid, fetchImpl);
        const paid = s && s.mode === 'payment' && s.status === 'complete' && s.payment_status === 'paid'
          && s.client_reference_id === data.i && Number(s.amount_total) >= scanAmount(env);
        if (!paid) return fail(402, "We couldn't match a payment to this scan. If you were charged, email support with your receipt.", origin);
        // A paid scan stays unlockable even after the preview window, since the payment proves it.
        return json({ok: true, tool: data.t, id: data.i, result: data.r}, 200, origin);
      }

      if (url.pathname === '/member') {
        if (!env.STRIPE_SECRET_KEY || !env.TOKEN_SECRET || !env.SCANS) return fail(503, 'The monthly plan is not switched on yet.', origin);
        if (rateLimited('p:' + ip, LIMITS.stripe)) return fail(429, 'Too many tries. Wait a minute and try again.', origin);
        const body = await readJson(request);
        const sid = sessionId(body.session_id);
        if (!sid) return fail(400, 'Open this page from the link Stripe gives you after subscribing.', origin);
        const plan = await findPlan(env, {session_id: sid}, fetchImpl);
        if (!plan) return fail(404, "We couldn't find an active monthly plan for that checkout.", origin);
        const expires = Date.now() + PASS_DAYS * 86400000;
        const used = Number(await env.SCANS.get('scans:' + plan.customer + ':' + plan.period) || 0);
        return json({ok: true, token: await makePass(env.TOKEN_SECRET, plan.customer, expires), expires, left: Math.max(0, scanLimit(env) - used)}, 200, origin);
      }
      return fail(404, 'Not found.', origin);
    } catch (e) {
      if (e instanceof Anthropic.RateLimitError) return fail(503, 'The scanner is busy. Try again in a minute.', origin);
      if (e instanceof Anthropic.APIError) { console.error('anthropic', e.status, e.message); return fail(502, 'The scanner had a problem. Please try again.', origin); }
      if (e.status) return fail(e.status, e.message, origin);
      console.error(e);
      return fail(500, 'Something went wrong. Please try again.', origin);
    }
  }
};

export class LedgerQuota {
  constructor(ctx){ this.storage=ctx.storage }
  async fetch(request){
    const {key,statement}=await request.json();
    const ids=await this.storage.get('ids') || (key?[key]:[]);
    if(statement && !ids.includes(statement)){
      if(ids.length>=30) return new Response(null,{status:409});
      ids.push(statement);
      await this.storage.put('ids',ids);
    }
    return Response.json(30-ids.length);
  }
}
