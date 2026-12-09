// construction-noise-forms: receives Get Help, Contact and Subscribe form submissions.
// Get Help / Contact: stored in KV (SUBMISSIONS) and emailed to Caleb via Email Routing (SEND_EMAIL binding,
// destination calebshaw@live.com).
// Subscribe: stored in the same KV under key "sub:<email>" with a personal unsubscribe token; Caleb is notified.
// GET /unsubscribe?e=<email>&t=<token> marks a subscriber as unsubscribed.
// Deployed as Worker "construction-noise-forms".
import { EmailMessage } from 'cloudflare:email';
const ALLOWED = [/^https:\/\/([a-z0-9-]+\.)?construction-noise(-site)?\.pages\.dev$/, /^https:\/\/(www\.)?construction-noise\.co\.uk$/, /^http:\/\/localhost(:\d+)?$/];
const cors = (origin) => ({
  'Access-Control-Allow-Origin': ALLOWED.some((r) => r.test(origin || '')) ? origin : 'https://construction-noise.co.uk',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type',
  'Vary': 'Origin',
});
const clip = (v, n) => String(v ?? '').replace(/[\r\n]+/g, n > 400 ? '\n' : ' ').slice(0, n).trim();
const json = (obj, origin, status = 200) => new Response(JSON.stringify(obj), { status, headers: { ...cors(origin), 'Content-Type': 'application/json' } });
const TO = 'calebshaw@live.com';
const FROM = 'forms@construction-noise.co.uk';
const EMAIL_RE = /^[^@\s<>]+@[^@\s<>]+\.[^@\s<>]+$/;
const b64 = (s) => btoa(unescape(encodeURIComponent(s)));
const encHeader = (s) => '=?UTF-8?B?' + b64(s) + '?=';
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

function mime(subj, body, replyTo) {
  return [
    'From: ' + encHeader('Construction Noise Guide') + ' <' + FROM + '>',
    'To: <' + TO + '>',
    ...(replyTo ? ['Reply-To: <' + replyTo + '>'] : []),
    'Subject: ' + encHeader(subj),
    'Message-ID: <' + crypto.randomUUID() + '@construction-noise.co.uk>',
    'Date: ' + new Date().toUTCString(),
    'MIME-Version: 1.0',
    'Content-Type: text/plain; charset=UTF-8',
    'Content-Transfer-Encoding: base64',
    '',
    b64(body).replace(/(.{76})/g, '$1\r\n'),
  ].join('\r\n');
}

function buildMime(rec) {
  const subj = rec.form === 'contact'
    ? 'Website contact: ' + (rec.subject || 'message') + ' from ' + rec.name
    : 'Get Help request (' + (rec.who || 'unknown') + '): ' + (rec.location || rec.name);
  const labels = { form: 'Form', who: 'I am a', name: 'Name', email: 'Email', company: 'Company', subject: 'Subject', location: 'Site / location', page: 'Sent from page', received: 'Received', country: 'Country' };
  let body = Object.entries(labels).filter(([k]) => rec[k]).map(([k, l]) => l + ': ' + rec[k]).join('\r\n');
  body += '\r\n\r\nMessage:\r\n' + rec.details.replace(/\r?\n/g, '\r\n') + '\r\n\r\n(Reply to this email to answer ' + rec.name + ' directly.)\r\n';
  return mime(subj, body, rec.email);
}

function page(title, text) {
  return new Response('<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex"><title>' + esc(title) + '</title></head><body style="font-family:system-ui,sans-serif;max-width:560px;margin:60px auto;padding:0 20px;line-height:1.5"><h1>' + esc(title) + '</h1><p>' + esc(text) + '</p><p><a href="https://construction-noise.co.uk/">Back to the Construction Noise Guide</a></p></body></html>', { headers: { 'Content-Type': 'text/html; charset=UTF-8' } });
}

async function unsubscribe(url, env) {
  const email = (url.searchParams.get('e') || '').toLowerCase().trim();
  const token = url.searchParams.get('t') || '';
  const raw = email ? await env.SUBMISSIONS.get('sub:' + email) : null;
  if (!raw) return page('Already unsubscribed', 'This email address is not on our list.');
  const sub = JSON.parse(raw);
  if (!token || sub.token !== token) return page('Link not recognised', 'Please use the unsubscribe link from one of our emails, or reply to any email and we will remove you.');
  if (sub.status !== 'unsubscribed') {
    sub.status = 'unsubscribed';
    sub.unsubscribed_at = new Date().toISOString();
    await env.SUBMISSIONS.put('sub:' + email, JSON.stringify(sub));
  }
  return page('You have been unsubscribed', 'You will not receive any more emails from the Construction Noise Guide.');
}

async function subscribe(d, req, env, origin) {
  const email = clip(d.email, 200).toLowerCase();
  if (!EMAIL_RE.test(email) || d.consent !== 'yes') return json({ ok: false, error: 'missing fields' }, origin, 422);
  const key = 'sub:' + email;
  const old = await env.SUBMISSIONS.get(key);
  const prev = old ? JSON.parse(old) : null;
  const now = new Date().toISOString();
  const sub = {
    email, name: clip(d.name, 120), who: clip(d.who, 20), page: clip(d.page, 300), country: req.cf?.country || '',
    status: 'active', consent: 'Ticked: I agree to receive emails from the Construction Noise Guide', consented_at: now,
    first_subscribed: prev?.first_subscribed || now,
    token: prev?.token || crypto.randomUUID().replace(/-/g, ''),
  };
  await env.SUBMISSIONS.put(key, JSON.stringify(sub));
  if (env.SEND_EMAIL && !(prev && prev.status === 'active')) {
    const body = 'New email subscriber\r\n\r\nEmail: ' + sub.email + '\r\nName: ' + (sub.name || '-') + '\r\nI am a: ' + (sub.who || '-') + '\r\nSigned up from: ' + (sub.page || '-') + '\r\nCountry: ' + (sub.country || '-') + '\r\nReceived: ' + now + '\r\n\r\nUnsubscribe link for this person:\r\nhttps://construction-noise-forms.' + 'workers.dev/unsubscribe (see KV record for full link)\r\n';
    try { await env.SEND_EMAIL.send(new EmailMessage(FROM, TO, mime('New subscriber: ' + sub.email, body))); } catch (e) {}
  }
  return json({ ok: true }, origin);
}

export default {
  async fetch(req, env) {
    const origin = req.headers.get('Origin');
    const url = new URL(req.url);
    if (req.method === 'GET' && url.pathname === '/unsubscribe') return unsubscribe(url, env);
    if (req.method === 'OPTIONS') return new Response(null, { headers: cors(origin) });
    if (req.method !== 'POST') return new Response('Not found', { status: 404 });
    let d;
    try { d = await req.json(); } catch { return json({ ok: false, error: 'bad request' }, origin, 400); }
    if (d.website) return json({ ok: true }, origin); // honeypot
    if (d.form === 'subscribe') return subscribe(d, req, env, origin);
    const rec = {
      form: clip(d.form, 40), who: clip(d.who, 20), name: clip(d.name, 120), email: clip(d.email, 200),
      company: clip(d.company, 200), subject: clip(d.subject, 120), location: clip(d.location, 300),
      details: clip(d.details || d.message, 5000), page: clip(d.page, 300),
      received: new Date().toISOString(), country: req.cf?.country || '',
    };
    if (!rec.name || !EMAIL_RE.test(rec.email) || !rec.details) {
      return json({ ok: false, error: 'missing fields' }, origin, 422);
    }
    const key = rec.received + '_' + crypto.randomUUID().slice(0, 8);
    rec.emailed = false;
    if (env.SEND_EMAIL) {
      try { await env.SEND_EMAIL.send(new EmailMessage(FROM, TO, buildMime(rec))); rec.emailed = true; }
      catch (e) { rec.email_error = String(e && e.message || e).slice(0, 300); }
    }
    await env.SUBMISSIONS.put(key, JSON.stringify(rec));
    return json({ ok: true }, origin);
  },
};
