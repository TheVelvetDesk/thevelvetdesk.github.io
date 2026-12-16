// Landing pages after Stripe: /tools/photo/unlock/ ($2 scan) and /tools/photo/member/ (monthly plan).
import {post, KEYS, saveMember} from './scan.mjs';

const $ = id => document.getElementById(id);
const get = k => { try { return JSON.parse(localStorage.getItem(k)); } catch { return null; } };
const sid = new URLSearchParams(location.search).get('session_id') || '';
const say = (title, text, link) => {
  $('title').textContent = title;
  $('text').textContent = text;
  $('next').hidden = !link;
  if (link) { $('next').href = link.href; $('next').textContent = link.label; }
};
const back = () => { const slug = get(KEYS.lastTool); return /^[a-z0-9-]{3,80}$/.test(slug || '') ? '/tools/' + slug + '/' : '/products/#photo-tools'; };

async function unlock() {
  if (!/^cs_(live|test)_\w+$/.test(sid)) return say('No payment found', 'This page opens after paying for a scan. Head back and scan your photo.', {href: back(), label: 'Back to the tool'});
  const ids = [];
  const last = get(KEYS.lastPending);
  if (last) ids.push(last);
  for (let i = 0; i < localStorage.length; i++) {
    const k = localStorage.key(i);
    if (k?.startsWith('vd-photo-pending:') && k.slice(17) !== last) ids.push(k.slice(17));
  }
  if (!ids.length) return say('Payment received', "This browser doesn't have the scan you paid for. Open the payment link on the same phone or computer you scanned with, or email support with your Stripe receipt and we'll sort it out.", {href: '/#reach-out', label: 'Contact support'});
  let lastError = null;
  for (const id of ids.slice(0, 5)) {
    const pending = get(KEYS.pending(id));
    if (!pending) continue;
    try {
      const data = await post('/unlock', {sealed: pending.sealed, session_id: sid});
      localStorage.setItem(KEYS.result(data.id), JSON.stringify({tool: data.tool, result: data.result, at: Date.now()}));
      localStorage.removeItem(KEYS.pending(id));
      if (get(KEYS.lastPending) === id) localStorage.removeItem(KEYS.lastPending);
      say('Unlocked', 'Taking you to your result…');
      location.replace('/tools/' + encodeURIComponent(pending.slug) + '/#result=' + data.id);
      return;
    } catch (e) { lastError = e; if (e.status !== 402) break; }
  }
  say('We could not unlock it yet', (lastError?.message || 'Something went wrong.') + ' Your payment is safe. Try again in a moment.', {href: location.href, label: 'Try again'});
}

async function member() {
  if (!/^cs_(live|test)_\w+$/.test(sid)) return say('No subscription found', 'This page opens after starting the monthly plan.', {href: '/products/#photo-tools', label: 'See the photo tools'});
  try {
    const data = await post('/member', {session_id: sid});
    saveMember(data);
    say("You're on the monthly plan", data.left + ' scans this month on every photo tool. Scan a photo to see the full result right away.', {href: back(), label: 'Start scanning'});
  } catch (e) {
    say('We could not confirm the plan yet', e.message + ' If you were charged, wait a minute and try again, or email support with your receipt.', {href: location.href, label: 'Try again'});
  }
}

(document.body.dataset.page === 'member' ? member : unlock)();
