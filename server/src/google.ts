// Integracja z Google: Kalendarz (w obie strony) i Gmail (wysyłka z własnej skrzynki, maile z klientami w historii).
// Każdy handlowiec łączy własne konto Google. Token odświeżania jest szyfrowany (AES-256-GCM) kluczem spoza bazy.
// Logika synchronizacji jest tutaj, trasy w routes-google.ts. Adresy API da się podmienić w testach (googleApiOverride).
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import type { FastifyInstance } from 'fastify';
import type { Db, Row } from './db.js';
import type { Config } from './config.js';
import { parseJson } from './context.js';
import { newId, now } from './security.js';
import { warsaw } from './routes-growth.js';
import { parseAddrs, cleanBody } from './routes-inbound.js';
import { zoned } from './booking.js';

export const SCOPES = {
  base: ['openid', 'email'],
  calendar: ['https://www.googleapis.com/auth/calendar.events'],
  gmail: ['https://www.googleapis.com/auth/gmail.send', 'https://www.googleapis.com/auth/gmail.readonly']
};
export type Feature = 'calendar' | 'gmail';
const FREE = new Set(['gmail.com', 'googlemail.com', 'wp.pl', 'o2.pl', 'onet.pl', 'op.pl', 'interia.pl', 'interia.eu', 'poczta.fm', 'gazeta.pl', 'tlen.pl', 'outlook.com', 'hotmail.com', 'live.com', 'yahoo.com', 'icloud.com', 'me.com', 'proton.me', 'protonmail.com', 'vp.pl', 'int.pl']);
const CLOSED_DEAL = ['Wygrana', 'Przegrana'], CLOSED_LEAD = ['Skonwertowany', 'Odrzucony'];

export function endpoints(cfg: Config) {
  const o = cfg.oauthOverride?.google || {}, a = cfg.googleApiOverride || {};
  return {
    auth: o.auth || 'https://accounts.google.com/o/oauth2/v2/auth',
    token: o.token || 'https://oauth2.googleapis.com/token',
    revoke: a.revoke || 'https://oauth2.googleapis.com/revoke',
    cal: a.cal || 'https://www.googleapis.com/calendar/v3',
    gmail: a.gmail || 'https://gmail.googleapis.com/gmail/v1'
  };
}
export const googleOn = (cfg: Config) => !!(cfg.googleClientId && cfg.googleClientSecret);
export const has = (acc: Row | undefined, f: Feature) => !!acc && SCOPES[f].every(s => String(acc.scopes || '').split(' ').includes(s));

/* ---- szyfrowanie tokenów ---- */
let memKey: Buffer | null = null;
/** Klucz z TOKEN_KEY albo z pliku .token-key obok bazy SQLite (tworzony przy pierwszym użyciu, prawa 600). */
export function tokenKey(cfg: Config): Buffer {
  if (cfg.tokenKey) return crypto.createHash('sha256').update(cfg.tokenKey).digest();
  if (cfg.databaseUrl || !cfg.sqlitePath || cfg.sqlitePath === ':memory:') return memKey ||= crypto.randomBytes(32);
  const file = path.join(path.dirname(cfg.sqlitePath), '.token-key');
  if (!fs.existsSync(file)) { fs.mkdirSync(path.dirname(file), { recursive: true }); fs.writeFileSync(file, crypto.randomBytes(32).toString('base64'), { mode: 0o600 }); }
  return Buffer.from(fs.readFileSync(file, 'utf8').trim(), 'base64');
}
export function seal(key: Buffer, text: string) {
  const iv = crypto.randomBytes(12), c = crypto.createCipheriv('aes-256-gcm', key, iv);
  const ct = Buffer.concat([c.update(text, 'utf8'), c.final()]);
  return ['v1', iv.toString('base64'), c.getAuthTag().toString('base64'), ct.toString('base64')].join(':');
}
export function unseal(key: Buffer, s: string) {
  const [v, iv, tag, ct] = String(s || '').split(':');
  if (v !== 'v1') throw new Error('token');
  const d = crypto.createDecipheriv('aes-256-gcm', key, Buffer.from(iv, 'base64'));
  d.setAuthTag(Buffer.from(tag, 'base64'));
  return Buffer.concat([d.update(Buffer.from(ct, 'base64')), d.final()]).toString('utf8');
}

/* ---- dostęp do API ---- */
export class GoogleError extends Error { constructor(public status: number, message: string) { super(message); } }

export async function accessToken(app: FastifyInstance, acc: Row): Promise<string> {
  const key = tokenKey(app.cfg);
  if (acc.access_token && acc.access_expires > new Date(Date.now() + 60e3).toISOString()) return unseal(key, acc.access_token);
  const res = await fetch(endpoints(app.cfg).token, {
    method: 'POST', headers: { 'content-type': 'application/x-www-form-urlencoded', accept: 'application/json' },
    body: new URLSearchParams({ grant_type: 'refresh_token', refresh_token: unseal(key, acc.refresh_token), client_id: app.cfg.googleClientId, client_secret: app.cfg.googleClientSecret }).toString()
  });
  const j: any = await res.json().catch(() => ({}));
  if (!res.ok || !j.access_token) {
    const expired = j.error === 'invalid_grant';
    await app.db.run('UPDATE google_accounts SET status = ?, last_error = ? WHERE user_id = ?', [expired ? 'expired' : 'error', expired ? 'Google cofnął dostęp. Połącz konto ponownie.' : `Odświeżenie tokena nieudane (${res.status}).`, acc.user_id]);
    throw new GoogleError(401, expired ? 'reconnect' : 'token');
  }
  const exp = new Date(Date.now() + (Number(j.expires_in) || 3600) * 1000).toISOString();
  await app.db.run('UPDATE google_accounts SET access_token = ?, access_expires = ?, status = ? WHERE user_id = ?', [seal(key, j.access_token), exp, 'ok', acc.user_id]);
  acc.access_token = seal(key, j.access_token); acc.access_expires = exp;
  return j.access_token;
}
export async function gfetch(app: FastifyInstance, acc: Row, url: string, init: { method?: string; body?: unknown } = {}): Promise<any> {
  const tok = await accessToken(app, acc);
  const res = await fetch(url, { method: init.method || 'GET', headers: { authorization: `Bearer ${tok}`, accept: 'application/json', ...(init.body ? { 'content-type': 'application/json' } : {}) }, body: init.body ? JSON.stringify(init.body) : undefined });
  if (res.status === 204) return null;
  const j: any = await res.json().catch(() => ({}));
  if (!res.ok) throw new GoogleError(res.status, j?.error?.message || `Google ${res.status}`);
  return j;
}

/* ---- dane CRM ---- */
type Rec = Record<string, any> & { _t: string };
async function crm(db: Db, orgId: string): Promise<Rec[]> {
  return (await db.all("SELECT type, data FROM records WHERE org_id = ? AND deleted = 0 AND type IN ('contact', 'company', 'deal', 'lead', 'activity')", [orgId]))
    .map(r => ({ ...parseJson<any>(r.data, {}), _t: r.type }));
}
/** Rekord, pod którym zapisać spotkanie lub mail z kontaktem: otwarta szansa, otwarty lead, a w ostatniej kolejności sam kontakt. */
function parentOf(recs: Rec[], contactId: string): { obj: string; id: string } {
  const inIt = (r: Rec) => (Array.isArray(r.contacts) && r.contacts.includes(contactId)) || r.contact === contactId;
  const d = recs.find(r => r._t === 'deal' && !CLOSED_DEAL.includes(r.stage) && inIt(r));
  if (d) return { obj: 'deal', id: d.id };
  const l = recs.find(r => r._t === 'lead' && !CLOSED_LEAD.includes(r.status) && inIt(r));
  if (l) return { obj: 'lead', id: l.id };
  return { obj: 'contact', id: contactId };
}
const domainOf = (w: unknown) => String(w || '').toLowerCase().replace(/^https?:\/\//, '').replace(/^www\./, '').replace(/\/.*$/, '');
/** Kontakt po adresie; nieznany adres z domeny firmy z CRM staje się nowym kontaktem tej firmy, reszta jest pomijana. */
function contactFor(recs: Rec[], email: string, name: string, day: string, put: Rec[]): Rec | null {
  const c = recs.find(r => r._t === 'contact' && String(r.email || '').toLowerCase() === email);
  if (c) return c;
  const dom = email.split('@')[1] || '';
  const comp = FREE.has(dom) ? null : recs.find(r => r._t === 'company' && domainOf(r.domain || r.website) === dom);
  if (!comp) return null;
  const n: Rec = { _t: 'contact', id: newId('p'), name: name || email, email, phone: '', company: comp.id, role: '', created: day };
  recs.push(n); put.push(n);
  return n;
}
async function write(db: Db, orgId: string, put: Rec[], upd: Rec[]) {
  if (!put.length && !upd.length) return;
  const t = now(), strip = ({ _t, ...r }: Rec) => r;
  await db.tx(async tx => {
    for (const r of put) await tx.run('INSERT INTO records (org_id, type, id, data, owner, updated_at, updated_by, deleted) VALUES (?, ?, ?, ?, ?, ?, ?, 0)', [orgId, r._t, r.id, JSON.stringify(strip(r)), null, t, null]);
    for (const r of upd) await tx.run('UPDATE records SET data = ?, updated_at = ?, updated_by = NULL WHERE org_id = ? AND type = ? AND id = ?', [JSON.stringify(strip(r)), t, orgId, r._t, r.id]);
  });
}
async function teamEmails(db: Db, orgId: string) {
  return new Set((await db.all('SELECT u.email FROM memberships m JOIN users u ON u.id = m.user_id WHERE m.org_id = ?', [orgId])).map(r => String(r.email).toLowerCase()));
}

/* ---- Kalendarz ---- */
const localAt = (iso: string) => warsaw(new Date(iso)).at;
const isTimed = (a: any) => /^\d{4}-\d\d-\d\dT\d\d:\d\d/.test(String(a?.at || ''));
/** "2026-12-04T10:00" w czasie polskim na RFC 3339 dla Google. */
const rfc = (local: string) => new Date(zoned(local.slice(0, 10), local.slice(11, 16))).toISOString();

export async function syncCalendar(app: FastifyInstance, acc: Row, user: { id: string; name: string; email: string }) {
  const { db } = app, E = endpoints(app.cfg), base = `${E.cal}/calendars/primary/events`;
  const from = new Date(Date.now() - 14 * 864e5).toISOString(), to = new Date(Date.now() + 90 * 864e5).toISOString();
  const items: any[] = [];
  let pageToken = '';
  for (let i = 0; i < 5; i++) {
    const q = new URLSearchParams({ timeMin: from, timeMax: to, singleEvents: 'true', showDeleted: 'true', maxResults: '250', orderBy: 'startTime', ...(pageToken ? { pageToken } : {}) });
    const j = await gfetch(app, acc, `${base}?${q}`);
    items.push(...(j.items || []));
    if (!j.nextPageToken) break;
    pageToken = j.nextPageToken;
  }
  /* zajętość do umawiania przez link: zastępujemy okno w całości */
  await db.tx(async tx => {
    await tx.run('DELETE FROM google_events WHERE user_id = ?', [user.id]);
    for (const e of items) {
      if (e.status === 'cancelled' || !e.start?.dateTime || !e.end?.dateTime) continue;
      const mine = (e.attendees || []).find((a: any) => a.self);
      const busy = e.transparency !== 'transparent' && mine?.responseStatus !== 'declined';
      await tx.run('INSERT INTO google_events (user_id, gid, start_at, end_at, summary, busy, hermes) VALUES (?, ?, ?, ?, ?, ?, ?)',
        [user.id, String(e.id), new Date(e.start.dateTime).toISOString(), new Date(e.end.dateTime).toISOString(), String(e.summary || '').slice(0, 300), busy ? 1 : 0, e.extendedProperties?.private?.hermes ? 1 : 0]);
    }
  });

  const recs = await crm(db, acc.org_id), team = await teamEmails(db, acc.org_id);
  const put: Rec[] = [], upd: Rec[] = [], day = warsaw().day;
  const acts = recs.filter(r => r._t === 'activity');
  let pulled = 0, pushed = 0;

  /* z Google do CRM: spotkania z kontaktami z CRM */
  for (const e of items) {
    if (e.extendedProperties?.private?.hermes || !e.start?.dateTime) continue;
    const gid = String(e.id);
    const old = acts.find(a => a.gid === gid);
    if (e.status === 'cancelled') { if (old && !old.cancelled) { old.cancelled = true; upd.push(old); } continue; }
    const guest = (e.attendees || []).find((a: any) => !a.self && a.email && !team.has(String(a.email).toLowerCase()) && !a.resource);
    if (!guest) continue;
    const person = contactFor(recs, String(guest.email).toLowerCase(), String(guest.displayName || ''), day, put);
    if (!person) continue;
    const at = localAt(e.start.dateTime), end = localAt(e.end.dateTime), text = String(e.summary || 'Spotkanie').slice(0, 300);
    if (old) {
      if (old.at !== at || old.end !== end || old.text !== text || old.cancelled) { Object.assign(old, { at, end, text, cancelled: false }); upd.push(old); pulled++; }
      continue;
    }
    const p = parentOf(recs, person.id);
    const a: Rec = { _t: 'activity', id: newId('a'), obj: p.obj, rid: p.id, type: 'appt', who: person.id, text, at, end, by: user.name, location: String(e.hangoutLink || e.location || '').slice(0, 300), via: 'google', gid };
    acts.push(a); put.push(a); pulled++;
  }

  /* z CRM do Google: spotkania zaplanowane w Hermesie przez tę osobę */
  const nowAt = warsaw().at;
  for (const a of acts) {
    if (a.type !== 'appt' || a.via === 'google' || !isTimed(a) || (a.by && a.by !== user.name)) continue;
    const sig = [a.at, a.end, a.text].join('|');
    if (a.cancelled) {
      if (a.gcal && !a.gdel) { await gfetch(app, acc, `${base}/${encodeURIComponent(a.gcal)}?sendUpdates=none`, { method: 'DELETE' }).catch(() => null); a.gdel = true; upd.push(a); pushed++; }
      continue;
    }
    if (a.gcal && a.gsig === sig) continue;
    if (!a.gcal && a.at < nowAt) continue;
    const person = recs.find(r => r._t === 'contact' && r.id === a.who);
    const end = isTimed({ at: a.end }) ? a.end : localAt(new Date(Date.parse(rfc(a.at)) + 3600e3).toISOString());
    const body = {
      summary: a.text || 'Spotkanie', location: a.location || undefined,
      start: { dateTime: rfc(a.at), timeZone: 'Europe/Warsaw' }, end: { dateTime: rfc(end), timeZone: 'Europe/Warsaw' },
      attendees: person?.email ? [{ email: person.email, displayName: person.name }] : undefined,
      extendedProperties: { private: { hermes: a.id } }
    };
    const j = a.gcal
      ? await gfetch(app, acc, `${base}/${encodeURIComponent(a.gcal)}?sendUpdates=none`, { method: 'PATCH', body })
      : await gfetch(app, acc, `${base}?sendUpdates=none`, { method: 'POST', body });
    a.gcal = j.id; a.gsig = sig; upd.push(a); pushed++;
  }
  await write(db, acc.org_id, put.filter(r => !upd.includes(r)), upd.filter(r => !put.includes(r)));
  await db.run('UPDATE google_accounts SET cal_synced_at = ?, status = ?, last_error = NULL WHERE user_id = ?', [now(), 'ok', user.id]);
  return { events: items.length, pulled, pushed };
}

/* ---- Gmail ---- */
const header = (m: any, n: string) => String((m.payload?.headers || []).find((h: any) => String(h.name).toLowerCase() === n.toLowerCase())?.value || '');
/** Tekst wiadomości: pierwsza część text/plain, a gdy jej nie ma, HTML bez znaczników. */
export function bodyText(payload: any): string {
  const dec = (d: string) => Buffer.from(String(d || ''), 'base64url').toString('utf8');
  const walk = (p: any, type: string): string => {
    if (!p) return '';
    if (p.mimeType === type && p.body?.data) return dec(p.body.data);
    for (const c of p.parts || []) { const t = walk(c, type); if (t) return t; }
    return '';
  };
  const plain = walk(payload, 'text/plain');
  if (plain) return plain;
  return walk(payload, 'text/html').replace(/<(style|script|head)[\s\S]*?<\/\1>/gi, '').replace(/<br\s*\/?>|<\/(p|div|li|tr|h\d)>/gi, '\n')
    .replace(/<[^>]+>/g, '').replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/[ \t]+/g, ' ').replace(/ *\n */g, '\n');
}

export async function syncGmail(app: FastifyInstance, acc: Row, user: { id: string; name: string; email: string }) {
  const { db } = app, E = endpoints(app.cfg), me = String(acc.email || user.email).toLowerCase();
  const since = acc.mail_synced_at ? Math.floor(Date.parse(acc.mail_synced_at) / 1000) - 3600 : Math.floor(Date.now() / 1000) - 14 * 86400;
  const ids: string[] = [];
  let pageToken = '';
  for (let i = 0; i < 3; i++) {
    const q = new URLSearchParams({ q: `after:${since} -category:promotions -category:social`, maxResults: '100', ...(pageToken ? { pageToken } : {}) });
    const j = await gfetch(app, acc, `${E.gmail}/users/me/messages?${q}`);
    ids.push(...(j.messages || []).map((m: any) => String(m.id)));
    if (!j.nextPageToken) break;
    pageToken = j.nextPageToken;
  }
  const seen = new Set((await db.all('SELECT mid FROM google_seen WHERE user_id = ?', [user.id])).map(r => r.mid));
  const fresh = ids.filter(id => !seen.has(id));
  const recs = await crm(db, acc.org_id), team = await teamEmails(db, acc.org_id); team.add(me);
  const put: Rec[] = [], day = warsaw().day;
  let logged = 0;
  for (const id of fresh) {
    const m = await gfetch(app, acc, `${E.gmail}/users/me/messages/${encodeURIComponent(id)}?format=full`);
    await db.run('INSERT INTO google_seen (user_id, mid) VALUES (?, ?) ON CONFLICT DO NOTHING', [user.id, id]);
    const from = parseAddrs(header(m, 'From'))[0];
    if (!from) continue;
    const rcpt = [...parseAddrs(header(m, 'To')), ...parseAddrs(header(m, 'Cc'))];
    const sent = from.email === me || (m.labelIds || []).includes('SENT');
    const people = sent ? rcpt.filter(a => !team.has(a.email)) : team.has(from.email) ? [] : [from];
    const mid = header(m, 'Message-ID').slice(0, 300) || 'gmail:' + id;
    const subject = (header(m, 'Subject') || '(bez tematu)').slice(0, 300), text = cleanBody(bodyText(m.payload));
    const at = warsaw(new Date(Number(m.internalDate) || Date.now())).at;
    for (const p of [...new Map(people.map(x => [x.email, x])).values()].slice(0, 10)) {
      const c = contactFor(recs, p.email, p.name, day, put);
      if (!c || recs.some(r => r._t === 'activity' && r.mid === mid && r.rid === c.id)) continue;
      const a: Rec = { _t: 'activity', id: newId('a'), obj: 'contact', rid: c.id, type: 'email', who: c.id, text: `${sent ? 'Wysłano' : 'Otrzymano'}: ${subject}${text ? '\n\n' + text : ''}`, at, mid, by: sent ? user.name : undefined, via: 'gmail' };
      recs.push(a); put.push(a); logged++;
    }
  }
  await write(db, acc.org_id, put, []);
  await db.run('UPDATE google_accounts SET mail_synced_at = ?, status = ?, last_error = NULL WHERE user_id = ?', [now(), 'ok', user.id]);
  return { checked: fresh.length, logged };
}

/** Wiadomość RFC 822 w UTF-8 dla Gmail API (users.messages.send). */
export function mime(o: { from: string; fromName: string; to: string; cc?: string; subject: string; text: string }) {
  const enc = (s: string) => /^[\x20-\x7e]*$/.test(s) ? s : `=?UTF-8?B?${Buffer.from(s, 'utf8').toString('base64')}?=`;
  const addr = (name: string, email: string) => (name ? `${enc(name.replace(/["\r\n]/g, ''))} <${email}>` : email);
  const clean = (s: string) => String(s || '').replace(/[\r\n]+/g, ' ').trim();
  const lines = [
    `From: ${addr(clean(o.fromName), clean(o.from))}`, `To: ${clean(o.to)}`, o.cc ? `Cc: ${clean(o.cc)}` : '',
    `Subject: ${enc(clean(o.subject))}`, 'MIME-Version: 1.0', 'Content-Type: text/plain; charset=UTF-8', 'Content-Transfer-Encoding: base64', '',
    Buffer.from(String(o.text || '').replace(/\r?\n/g, '\r\n'), 'utf8').toString('base64').replace(/.{76}/g, '$&\r\n')
  ].filter((l, i) => l !== '' || i > 3);
  return Buffer.from(lines.join('\r\n'), 'utf8').toString('base64url');
}

/** Synchronizacja jednego konta; błędy zapisuje przy koncie zamiast przerywać pozostałe. */
export async function syncAccount(app: FastifyInstance, userId: string) {
  const acc = await app.db.one('SELECT a.*, u.name AS user_name, u.email AS user_email FROM google_accounts a JOIN users u ON u.id = a.user_id WHERE a.user_id = ?', [userId]);
  if (!acc || acc.status === 'expired') return null;
  const user = { id: acc.user_id, name: acc.user_name, email: acc.user_email };
  const out: Record<string, unknown> = {};
  try {
    if (has(acc, 'calendar')) out.calendar = await syncCalendar(app, acc, user);
    if (has(acc, 'gmail')) out.gmail = await syncGmail(app, acc, user);
  } catch (e: any) {
    if (!(e instanceof GoogleError && e.message === 'reconnect')) await app.db.run('UPDATE google_accounts SET status = ?, last_error = ? WHERE user_id = ?', ['error', String(e?.message || e).slice(0, 300), userId]);
    app.log.warn({ userId, err: e?.message }, 'Synchronizacja Google nieudana');
    throw e;
  }
  return out;
}
export function startGoogleJobs(app: FastifyInstance, everyMs = 5 * 60e3) {
  let running = false;
  const tick = async () => {
    if (running || !googleOn(app.cfg)) return;
    running = true;
    try { for (const r of await app.db.all("SELECT user_id FROM google_accounts WHERE status <> 'expired'")) await syncAccount(app, r.user_id).catch(() => null); }
    finally { running = false; }
  };
  const t = setInterval(tick, everyMs); void tick();
  return () => clearInterval(t);
}
