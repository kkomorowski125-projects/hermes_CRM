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
import { zoned, whenLabel } from './booking.js';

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
/** Klucze Google są wpisane i jest czym trwale zaszyfrować tokeny. PostgreSQL wymaga TOKEN_KEY, bo klucz z pamięci zniknąłby po restarcie. */
export const googleOn = (cfg: Config) => !!(cfg.googleClientId && cfg.googleClientSecret && (cfg.tokenKey || !cfg.databaseUrl));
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
    method: 'POST', signal: AbortSignal.timeout(20e3), headers: { 'content-type': 'application/x-www-form-urlencoded', accept: 'application/json' },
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
export async function gfetch(app: FastifyInstance, acc: Row, url: string, init: { method?: string; body?: unknown } = {}, again = false): Promise<any> {
  const tok = await accessToken(app, acc);
  const res = await fetch(url, { method: init.method || 'GET', signal: AbortSignal.timeout(20e3), headers: { authorization: `Bearer ${tok}`, accept: 'application/json', ...(init.body ? { 'content-type': 'application/json' } : {}) }, body: init.body ? JSON.stringify(init.body) : undefined });
  /* dostęp cofnięty w ustawieniach konta Google: odświeżenie tokena od razu pokaże „połącz ponownie”, a nie dopiero po godzinie */
  if (res.status === 401 && !again) { acc.access_expires = ''; return gfetch(app, acc, url, init, true); }
  if (res.status === 204) return null;
  const j: any = await res.json().catch(() => ({}));
  if (!res.ok) throw new GoogleError(res.status, j?.error?.message || `Google ${res.status}`);
  return j;
}

/* ---- dane CRM ---- */
type Rec = Record<string, any> & { _t: string };
async function crm(db: Db, orgId: string): Promise<Rec[]> {
  return (await db.all("SELECT type, data FROM records WHERE org_id = ? AND deleted = 0 AND type IN ('contact', 'company', 'deal', 'lead', 'project', 'activity')", [orgId]))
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
/** Klient: osoba albo jej firma ma otwartego leada, szansę inną niż przegrana albo projekt inny niż anulowany.
 *  Sam wpis w Kontaktach nie wystarcza, bo może to być dostawca, księgowa albo znajomy. */
function isClient(recs: Rec[], contactId: string | null, companyId: unknown): boolean {
  return recs.some(r => {
    const live = r._t === 'lead' ? !CLOSED_LEAD.includes(r.status) : r._t === 'deal' ? r.stage !== 'Przegrana' : r._t === 'project' && r.status !== 'Anulowany';
    return live && ((!!companyId && r.company === companyId) || (!!contactId && (r.contact === contactId || (Array.isArray(r.contacts) && r.contacts.includes(contactId)))));
  });
}
const ROBOT = /^(no|do-?not|nie)[-_.]?(reply|odpowiadaj)|^(newsletter|notifications?|powiadomienia|mailer-daemon|postmaster|bounces?)\b/;
/** Kontakt klienta po adresie; nieznany adres z domeny firmy klienta staje się nowym kontaktem tej firmy, reszta jest pomijana. */
function contactFor(recs: Rec[], email: string, name: string, day: string, put: Rec[]): Rec | null {
  const c = recs.find(r => r._t === 'contact' && String(r.email || '').toLowerCase() === email);
  if (c) return isClient(recs, c.id, c.company) ? c : null;
  if (ROBOT.test(email)) return null;
  const dom = email.split('@')[1] || '';
  const comp = FREE.has(dom) ? null : recs.find(r => r._t === 'company' && domainOf(r.domain || r.website) === dom);
  if (!comp || !isClient(recs, null, comp.id)) return null;
  const n: Rec = { _t: 'contact', id: newId('p'), name: name || email, email, phone: '', company: comp.id, role: '', created: day };
  recs.push(n); put.push(n);
  return n;
}
async function teamEmails(db: Db, orgId: string) {
  return new Set((await db.all('SELECT u.email, g.email AS google FROM memberships m JOIN users u ON u.id = m.user_id LEFT JOIN google_accounts g ON g.user_id = u.id WHERE m.org_id = ?', [orgId]))
    .flatMap(r => [r.email, r.google]).filter(Boolean).map(e => String(e).toLowerCase()));
}

/* ---- zapis do CRM ---- */
const strip = ({ _t, ...r }: Rec) => r;
/** Stały identyfikator wpisu z Google: ponowna synchronizacja, druga osoba z zespołu ani usunięty wpis nie tworzą duplikatu. */
const stableId = (prefix: string, text: string) => prefix + crypto.createHash('sha256').update(text).digest('hex').slice(0, 24);
const exists = async (db: Db, orgId: string, id: string) => !!(await db.one("SELECT 1 AS x FROM records WHERE org_id = ? AND type = 'activity' AND id = ?", [orgId, id]));
async function insertRecs(tx: Db, orgId: string, recs: Rec[]) {
  for (const r of recs) await tx.run('INSERT INTO records (org_id, type, id, data, owner, updated_at, updated_by, deleted) VALUES (?, ?, ?, ?, ?, ?, ?, 0) ON CONFLICT DO NOTHING', [orgId, r._t, r.id, JSON.stringify(strip(r)), null, now(), null]);
}
/** Zmienia w rekordzie tylko podane pola na świeżej wersji z bazy, żeby nie cofnąć zmian zrobionych w trakcie rozmowy z Google. */
async function patchRec(tx: Db, orgId: string, type: string, id: string, change: (cur: any) => Record<string, unknown> | null) {
  const row = await tx.one(`SELECT data FROM records WHERE org_id = ? AND type = ? AND id = ?${tx.kind === 'pg' ? ' FOR UPDATE' : ''}`, [orgId, type, id]);
  const cur = row ? parseJson<any>(row.data, {}) : null;
  const fields = cur && !cur.erased ? change(cur) : null;
  if (!fields) return null;
  const next = { ...cur, ...fields };
  await tx.run('UPDATE records SET data = ?, updated_at = ?, updated_by = NULL WHERE org_id = ? AND type = ? AND id = ?', [JSON.stringify(next), now(), orgId, type, id]);
  return next;
}

/* ---- Kalendarz ----
   Spotkanie w CRM pamięta wydarzenie w Google: gcal (identyfikator), gsig (stan z ostatniej synchronizacji),
   gdel (usunięte w Google) i ginv (klient dostał zaproszenie z Google). Zmiana po obu stronach naraz: wygrywa Hermes. */
type User = { id: string; name: string; email: string };
const localAt = (iso: string) => warsaw(new Date(iso)).at;
const isTimed = (v: unknown) => /^\d{4}-\d\d-\d\dT\d\d:\d\d/.test(String(v || ''));
/** "2026-12-04T10:00" w czasie polskim na RFC 3339 dla Google. */
const rfc = (local: string) => new Date(zoned(local.slice(0, 10), local.slice(11, 16))).toISOString();
const endOf = (a: any): string => (isTimed(a.end) ? a.end : localAt(new Date(Date.parse(rfc(a.at)) + 3600e3).toISOString()));
const sigOf = (a: any) => [a.at, endOf(a), a.text || '', a.location || ''].join('|');
const wantsMeet = (loc: unknown) => /google meet/i.test(String(loc || ''));
const isMeetLink = (loc: unknown) => /^https:\/\/meet\.google\.com\//.test(String(loc || ''));
const meetLink = (e: any) => String(e?.hangoutLink || (e?.conferenceData?.entryPoints || []).find((p: any) => p.entryPointType === 'video')?.uri || '');
const calUrl = (app: FastifyInstance) => `${endpoints(app.cfg).cal}/calendars/primary/events`;

/** Tworzy albo aktualizuje wydarzenie w Google i od razu zapisuje jego identyfikator w CRM. */
async function pushEvent(app: FastifyInstance, acc: Row, a: Rec, recs: Rec[], invite = false): Promise<Rec> {
  const { db } = app, base = calUrl(app), sig = sigOf(a), fromGoogle = a.via === 'google';
  const person = recs.find(r => r._t === 'contact' && r.id === a.who);
  /* klient z linku do umawiania sam podał email i czeka na potwierdzenie; pozostałych zaprasza dopiero kliknięcie */
  const guest = !fromGoogle && person?.email && (invite || (a.bookingId && !a.gcal)) ? [{ email: person.email, displayName: person.name }] : undefined;
  const notify = invite || a.bookingId ? 'all' : 'none';
  const meet = wantsMeet(a.location);
  const body: any = {
    status: 'confirmed', summary: a.text || 'Spotkanie', ...(meet || isMeetLink(a.location) ? {} : { location: a.location || '' }),
    start: { dateTime: rfc(a.at), timeZone: 'Europe/Warsaw' }, end: { dateTime: rfc(endOf(a)), timeZone: 'Europe/Warsaw' },
    ...(guest ? { attendees: guest } : {}), ...(fromGoogle ? {} : { extendedProperties: { private: { hermes: a.id } } }),
    ...(meet ? { conferenceData: { createRequest: { requestId: stableId('', a.id + sig), conferenceSolutionKey: { type: 'hangoutsMeet' } } } } : {})
  };
  const q = `sendUpdates=${notify}&conferenceDataVersion=1`;
  /* identyfikator nadajemy sami, więc ponowienie po zerwanym połączeniu trafia w to samo wydarzenie */
  const id = a.gcal || stableId('hermes', `${acc.org_id}|${a.id}`);
  const patch = () => gfetch(app, acc, `${base}/${encodeURIComponent(id)}?${q}`, { method: 'PATCH', body });
  let e: any;
  if (a.gcal) e = await patch();
  else {
    try { e = await gfetch(app, acc, `${base}?${q}`, { method: 'POST', body: { ...body, id } }); }
    catch (err) { if (!(err instanceof GoogleError && err.status === 409)) throw err; e = await patch(); }
  }
  const link = meet ? meetLink(e).slice(0, 300) : '';
  const next = await db.tx(tx => patchRec(tx, acc.org_id, 'activity', a.id, cur => {
    const swap = !!link && cur.location === a.location;
    return { gcal: e?.id || id, gdel: false, ...(guest || invite ? { ginv: true } : {}), ...(swap ? { location: link } : {}), gsig: sigOf({ ...a, ...(swap ? { location: link } : {}) }) };
  }));
  return Object.assign(a, next || {});
}
async function dropEvent(app: FastifyInstance, acc: Row, a: Rec) {
  await gfetch(app, acc, `${calUrl(app)}/${encodeURIComponent(a.gcal)}?sendUpdates=${a.ginv || a.bookingId || a.via === 'google' ? 'all' : 'none'}`, { method: 'DELETE' })
    .catch(e => { if (!(e instanceof GoogleError && (e.status === 404 || e.status === 410))) throw e; });
  await app.db.tx(tx => patchRec(tx, acc.org_id, 'activity', a.id, () => ({ gdel: true })));
  a.gdel = true;
}
/** Zmiana terminu, nazwy albo odwołanie w Google: spotkanie, następny krok i rezerwacja z linku w CRM. */
async function applyChange(app: FastifyInstance, orgId: string, a: Rec, ch: { at: string; end: string; text: string; location?: string } | null) {
  const seen = sigOf(a);
  const next = await app.db.tx(async tx => {
    const n = await patchRec(tx, orgId, 'activity', a.id, cur => {
      if (cur.cancelled || cur.type !== 'appt' || sigOf(cur) !== seen) return null; /* w Hermesie jest już nowsza zmiana */
      return ch ? { ...ch, gsig: sigOf({ ...cur, ...ch }), seq: (Number(cur.seq) || 0) + 1 } : { cancelled: true, gdel: true };
    });
    if (!n) return null;
    const moved = !!ch && (ch.at !== a.at || ch.end !== endOf(a)), day = String(a.at).slice(0, 10), prefix = String(a.text || '').split(':')[0] + ':';
    if (!ch || moved) await patchRec(tx, orgId, a.obj, a.rid, r => {
      if (!String(r.nextStep || '').startsWith(prefix) || r.nextDate !== day) return null;
      return ch ? { nextDate: ch.at.slice(0, 10) } : { nextStep: 'Ustalić nowy termin spotkania', nextDate: warsaw().day };
    });
    if (a.bookingId && !ch) await tx.run("UPDATE bookings SET status = 'cancelled' WHERE org_id = ? AND id = ?", [orgId, a.bookingId]);
    if (a.bookingId && moved) {
      const s = rfc(ch!.at), clash = await tx.one("SELECT 1 AS x FROM bookings b JOIN bookings m ON m.id = ? WHERE b.user_id = m.user_id AND b.start_at = ? AND b.status = 'confirmed' AND b.id <> m.id", [a.bookingId, s]);
      if (!clash) await tx.run('UPDATE bookings SET start_at = ?, end_at = ? WHERE org_id = ? AND id = ?', [s, rfc(ch!.end), orgId, a.bookingId]);
    }
    if (!ch || moved) {
      const was = whenLabel(rfc(a.at), rfc(endOf(a)));
      await insertRecs(tx, orgId, [{ _t: 'activity', id: newId('a'), obj: a.obj, rid: a.rid, type: 'system', text: ch ? `Przełożono spotkanie w Kalendarzu Google: ${was} na ${whenLabel(rfc(ch.at), rfc(ch.end))}` : `Odwołano spotkanie w Kalendarzu Google: ${was}`, at: warsaw().at }]);
    }
    return n;
  });
  if (next) Object.assign(a, next);
  return !!next;
}

/** Wydarzenie oznaczone w Google jako prywatne: jego nazwa nie trafia do CRM, zostaje sama zajęta godzina. */
const hidden = (e: any) => e.visibility === 'private' || e.visibility === 'confidential';
export async function syncCalendar(app: FastifyInstance, acc: Row, user: User) {
  const { db } = app, base = calUrl(app), org = acc.org_id as string;
  const from = new Date(Date.now() - 14 * 864e5).toISOString(), to = new Date(Date.now() + 90 * 864e5).toISOString();
  const items: any[] = [];
  let pageToken = '';
  for (let i = 0; i < 10; i++) {
    const q = new URLSearchParams({ timeMin: from, timeMax: to, singleEvents: 'true', showDeleted: 'true', maxResults: '250', orderBy: 'startTime', ...(pageToken ? { pageToken } : {}) });
    const j = await gfetch(app, acc, `${base}?${q}`);
    items.push(...(j.items || []));
    if (!j.nextPageToken) break;
    pageToken = j.nextPageToken;
  }
  /* zajętość do umawiania przez link: zastępujemy okno w całości; wydarzenia całodniowe blokują dzień, gdy są oznaczone jako „zajęty” */
  const midnight = (d: string) => new Date(zoned(d, '00:00')).toISOString();
  await db.tx(async tx => {
    await tx.run('DELETE FROM google_events WHERE user_id = ?', [user.id]);
    for (const e of items) {
      const s = e.start?.dateTime ? new Date(e.start.dateTime).toISOString() : e.start?.date ? midnight(e.start.date) : '';
      const f = e.end?.dateTime ? new Date(e.end.dateTime).toISOString() : e.end?.date ? midnight(e.end.date) : '';
      if (e.status === 'cancelled' || !s || !f) continue;
      const mine = (e.attendees || []).find((a: any) => a.self);
      const busy = e.transparency !== 'transparent' && mine?.responseStatus !== 'declined';
      await tx.run('INSERT INTO google_events (user_id, gid, start_at, end_at, busy, hermes) VALUES (?, ?, ?, ?, ?, ?) ON CONFLICT DO NOTHING',
        [user.id, String(e.id), s, f, busy ? 1 : 0, e.extendedProperties?.private?.hermes ? 1 : 0]);
    }
  });

  const recs = await crm(db, org), team = await teamEmails(db, org), day = warsaw().day;
  const acts = recs.filter(r => r._t === 'activity');
  const soon = new Date(Date.now() + 14 * 864e5).toISOString();
  let pulled = 0, pushed = 0;

  /* z Google do CRM */
  for (const e of items) {
    const gid = String(e.id), old = acts.find(a => a.gcal === gid);
    if (old) {
      /* wpis należy do osoby, której kalendarz go utworzył; usunięcie z cudzego kalendarza nie odwołuje spotkania */
      if (old.type !== 'appt' || old.by !== user.name || old.cancelled || old.gdel || (!old.gro && sigOf(old) !== old.gsig)) continue;
      if (e.status === 'cancelled') { if (await applyChange(app, org, old, null)) pulled++; continue; }
      if (!e.start?.dateTime || !e.end?.dateTime) continue;
      const ch = { at: localAt(e.start.dateTime), end: localAt(e.end.dateTime), text: hidden(e) ? old.text : String(e.summary || 'Spotkanie').slice(0, 300) };
      if ((old.at !== ch.at || endOf(old) !== ch.end || old.text !== ch.text) && await applyChange(app, org, old, ch)) pulled++;
      continue;
    }
    if (e.status === 'cancelled' || e.extendedProperties?.private?.hermes || !e.start?.dateTime || !e.end?.dateTime || hidden(e)) continue;
    if (e.recurringEventId && new Date(e.start.dateTime).toISOString() > soon) continue; /* spotkania cykliczne: tylko najbliższe dwa tygodnie */
    const guests = (e.attendees || []).filter((a: any) => !a.self && a.email && !a.resource && !team.has(String(a.email).toLowerCase()));
    if (!guests.length) continue;
    const id = stableId('ag', gid);
    if (await exists(db, org, id)) continue; /* usunięte w CRM albo na podstawie RODO: nie wraca */
    const put: Rec[] = [];
    let person: Rec | null = null;
    for (const g of guests) if ((person = contactFor(recs, String(g.email).toLowerCase(), String(g.displayName || ''), day, put))) break;
    if (!person) continue;
    const p = parentOf(recs, person.id);
    const a: Rec = { _t: 'activity', id, obj: p.obj, rid: p.id, type: 'appt', who: person.id, text: String(e.summary || 'Spotkanie').slice(0, 300), at: localAt(e.start.dateTime), end: localAt(e.end.dateTime), by: user.name, location: String(meetLink(e) || e.location || '').slice(0, 300), via: 'google', gcal: gid, ...(e.organizer?.self === false ? { gro: true } : {}) };
    a.gsig = sigOf(a);
    await db.tx(tx => insertRecs(tx, org, [...put, a]));
    recs.push(a); pulled++;
  }

  /* z CRM do Google: spotkania tej osoby */
  const nowAt = warsaw().at;
  for (const a of acts) {
    if (a.type !== 'appt' || !isTimed(a.at) || a.by !== user.name || a.gro) continue;
    if (a.cancelled) { if (a.gcal && !a.gdel && !a.noshow) { await dropEvent(app, acc, a); pushed++; } continue; }
    if (a.gcal ? !a.gdel && a.gsig === sigOf(a) : a.at < nowAt) continue;
    await pushEvent(app, acc, a, recs); pushed++;
  }
  /* spotkania usunięte w CRM; wydarzenia utworzone w Google zostają w kalendarzu */
  for (const r of await db.all("SELECT id, data FROM records WHERE org_id = ? AND type = 'activity' AND deleted = 1 AND data LIKE '%\"gcal\"%'", [org])) {
    const a = { ...parseJson<any>(r.data, {}), _t: 'activity' };
    if (a.type !== 'appt' || a.by !== user.name || a.via === 'google' || a.gdel || !a.gcal || String(a.at) < nowAt) continue;
    await dropEvent(app, acc, a); pushed++;
  }
  await db.run('UPDATE google_accounts SET cal_synced_at = ? WHERE user_id = ?', [now(), user.id]);
  return { events: items.length, pulled, pushed };
}

/** Zaproszenie dla klienta wysyła Google: tylko po kliknięciu w Hermesie. */
export const inviteGuest = (app: FastifyInstance, userId: string, activityId: string) => locked(userId, async () => {
  const acc = await account(app, userId);
  if (!has(acc, 'calendar')) throw new GoogleError(409, 'not_connected');
  const recs = await crm(app.db, acc!.org_id), a = recs.find(r => r._t === 'activity' && r.id === activityId);
  const person = a && recs.find(r => r._t === 'contact' && r.id === a.who);
  if (!a || a.type !== 'appt' || a.cancelled || a.by !== acc!.user_name || a.gro || !person?.email) throw new GoogleError(404, 'not_found');
  const next = await pushEvent(app, acc!, a, recs, true);
  return { email: person.email as string, activity: strip(next) };
});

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

const MAIL_BATCH = 400;
export async function syncGmail(app: FastifyInstance, acc: Row, user: User) {
  const { db } = app, E = endpoints(app.cfg), org = acc.org_id as string, me = String(acc.email || user.email).toLowerCase(), started = now();
  const since = acc.mail_synced_at ? Math.floor(Date.parse(acc.mail_synced_at) / 1000) - 3600 : Math.floor(Date.now() / 1000) - 14 * 86400;
  const ids: string[] = [];
  let pageToken = '';
  do {
    const q = new URLSearchParams({ q: `after:${since} -in:drafts -in:chats -category:promotions -category:social`, maxResults: '500', ...(pageToken ? { pageToken } : {}) });
    const j = await gfetch(app, acc, `${E.gmail}/users/me/messages?${q}`);
    ids.push(...(j.messages || []).map((m: any) => String(m.id)));
    pageToken = j.nextPageToken || '';
  } while (pageToken && ids.length < 20000);
  const seen = new Set((await db.all('SELECT mid FROM google_seen WHERE user_id = ?', [user.id])).map(r => r.mid));
  const fresh = ids.filter(id => !seen.has(id)).reverse(), batch = fresh.slice(0, MAIL_BATCH);
  const recs = await crm(db, org), team = await teamEmails(db, org); team.add(me);
  const day = warsaw().day, url = (id: string) => `${E.gmail}/users/me/messages/${encodeURIComponent(id)}`;
  let logged = 0;
  for (const id of batch) {
    if (!(await db.one('SELECT 1 AS x FROM google_accounts WHERE user_id = ? AND created_at = ?', [user.id, acc.created_at]))) break; /* odłączone w trakcie */
    /* najpierw same nagłówki: treść pobieramy tylko, gdy po drugiej stronie jest klient */
    let m: any;
    try { m = await gfetch(app, acc, `${url(id)}?format=metadata&metadataHeaders=From&metadataHeaders=To&metadataHeaders=Cc&metadataHeaders=Subject&metadataHeaders=Message-ID`); }
    catch (e) { if (e instanceof GoogleError && e.status === 404) continue; throw e; }
    const from = parseAddrs(header(m, 'From'))[0], put: Rec[] = [], people: { c: Rec }[] = [];
    const sent = !!from && (from.email === me || (m.labelIds || []).includes('SENT'));
    if (from) {
      const rcpt = [...parseAddrs(header(m, 'To')), ...parseAddrs(header(m, 'Cc'))];
      const who = sent ? rcpt.filter(a => !team.has(a.email)) : team.has(from.email) ? [] : [from];
      for (const p of [...new Map(who.map(x => [x.email, x])).values()].slice(0, 10)) { const c = contactFor(recs, p.email, p.name, day, put); if (c) people.push({ c }); }
    }
    const mid = header(m, 'Message-ID').slice(0, 300) || 'gmail:' + id;
    const todo = people.filter(({ c }) => !recs.some(r => r._t === 'activity' && r.mid === mid && r.rid === c.id));
    if (todo.length) {
      const text = cleanBody(bodyText((await gfetch(app, acc, `${url(id)}?format=full`)).payload));
      const subject = (header(m, 'Subject') || '(bez tematu)').slice(0, 300), at = warsaw(new Date(Number(m.internalDate) || Date.now())).at;
      for (const { c } of todo) {
        const a: Rec = { _t: 'activity', id: stableId('am', mid + '|' + c.id), obj: 'contact', rid: c.id, type: 'email', who: c.id, text: `${sent ? 'Wysłano' : 'Otrzymano'}: ${subject}${text ? '\n\n' + text : ''}`, at, mid, ...(sent ? { by: user.name } : {}), via: 'gmail' };
        recs.push(a); put.push(a); logged++;
      }
    }
    /* wpis w historii i znacznik „przeczytane” razem: przerwana synchronizacja niczego nie gubi */
    await db.tx(async tx => {
      await insertRecs(tx, org, put);
      await tx.run('INSERT INTO google_seen (user_id, mid) VALUES (?, ?) ON CONFLICT DO NOTHING', [user.id, id]);
    });
  }
  /* resztę większej skrzynki dobiera następny przebieg, dlatego znacznik czasu przesuwamy dopiero na końcu */
  if (fresh.length <= batch.length) await db.run('UPDATE google_accounts SET mail_synced_at = ? WHERE user_id = ?', [started, user.id]);
  return { checked: batch.length, logged, left: fresh.length - batch.length };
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

/* Jedno konto synchronizuje się w jednym miejscu naraz: przebieg co kilka minut, zmiana w CRM i przycisk czekają na siebie. */
const running = new Map<string, Promise<unknown>>();
async function locked<T>(userId: string, fn: () => Promise<T>): Promise<T> {
  const before = running.get(userId) || Promise.resolve();
  const p = before.catch(() => null).then(fn);
  running.set(userId, p);
  try { return await p; } finally { if (running.get(userId) === p) running.delete(userId); }
}
/** Odłączenie działa od razu; synchronizacja, która jeszcze trwała, mogła dopisać zajęte godziny, więc po niej sprzątamy drugi raz. */
export async function forget(app: FastifyInstance, userId: string) {
  await app.db.run('DELETE FROM google_accounts WHERE user_id = ?', [userId]);
  const clean = () => app.db.run('DELETE FROM google_events WHERE user_id = ? AND NOT EXISTS (SELECT 1 FROM google_accounts a WHERE a.user_id = google_events.user_id)', [userId]);
  await clean();
  if (running.has(userId)) void locked(userId, clean).catch(e => app.log.warn({ userId, err: e?.message }, 'Sprzątanie po odłączeniu Google nieudane'));
}
/** Konto osoby, która nadal jest w tej firmie i może zapisywać dane. */
const account = (app: FastifyInstance, userId: string) => app.db.one(`SELECT a.*, u.name AS user_name, u.email AS user_email FROM google_accounts a JOIN users u ON u.id = a.user_id
  JOIN memberships m ON m.user_id = a.user_id AND m.org_id = a.org_id WHERE a.user_id = ? AND m.role <> 'viewer'`, [userId]);

/** Synchronizacja jednego konta. Błąd Kalendarza nie zatrzymuje Gmaila i odwrotnie; ostatni błąd zostaje przy koncie. */
export const syncAccount = (app: FastifyInstance, userId: string, only?: Feature) => locked(userId, async () => {
  const acc = await account(app, userId);
  if (!acc || acc.status === 'expired') return null;
  const user = { id: acc.user_id, name: acc.user_name, email: acc.user_email };
  const out: Record<string, unknown> = {};
  let failed: any = null;
  for (const [f, run] of [['calendar', syncCalendar], ['gmail', syncGmail]] as const) {
    if ((only && only !== f) || !has(acc, f)) continue;
    try { out[f] = await run(app, acc, user); }
    catch (e: any) { failed = e; app.log.warn({ userId, f, err: e?.message }, 'Synchronizacja Google nieudana'); if (e?.message === 'reconnect') break; }
  }
  if (failed?.message === 'reconnect') throw failed;
  await app.db.run('UPDATE google_accounts SET status = ?, last_error = ? WHERE user_id = ?', [failed ? 'error' : 'ok', failed ? String(failed?.message || failed).slice(0, 300) : null, userId]);
  if (failed) throw failed;
  return out;
});

/** Zmiana spotkania w CRM trafia do Google po chwili, bez czekania na kolejny przebieg. */
const queued = new Map<string, NodeJS.Timeout>();
export function queueCalendar(app: FastifyInstance, userId: string) {
  if (!googleOn(app.cfg) || app.cfg.googlePushMs <= 0) return;
  clearTimeout(queued.get(userId));
  const t = setTimeout(() => { queued.delete(userId); void syncAccount(app, userId, 'calendar').catch(() => null); }, app.cfg.googlePushMs);
  t.unref(); queued.set(userId, t);
}
/** Czy zaproszenia dla klientów tej osoby wysyła Google. */
export async function googleInvites(app: FastifyInstance, userId: string) {
  if (!googleOn(app.cfg)) return false;
  const a = await account(app, userId);
  return !!a && a.status !== 'expired' && has(a, 'calendar');
}
export function startGoogleJobs(app: FastifyInstance, everyMs = 5 * 60e3) {
  let busy = false;
  const tick = async () => {
    if (busy || !googleOn(app.cfg)) return;
    busy = true;
    try { for (const r of await app.db.all("SELECT user_id FROM google_accounts WHERE status <> 'expired'")) await syncAccount(app, r.user_id).catch(() => null); }
    catch (e: any) { app.log.warn({ err: e?.message }, 'Synchronizacja Google nieudana'); }
    finally { busy = false; }
  };
  const t = setInterval(tick, everyMs); void tick();
  return () => clearInterval(t);
}
