// Umawianie spotkań: ustawienia dostępności, wolne terminy w czasie polskim i zaproszenia w formacie iCalendar.
// Logika jest czysta (bez bazy), żeby testy mogły ją sprawdzać na stałych datach.
import { warsaw } from './routes-growth.js';
import { parseJson } from './context.js';
import { newId, now } from './security.js';
import type { Db } from './db.js';

export type BookingType = { id: string; slug: string; title: string; duration: number; loc: 'video' | 'phone' | 'place'; location: string; intro: string; active: boolean };
export type BookingDay = { on: boolean; from: string; to: string };
/** Od 0.28: kilka typów spotkań (jak w Cal.com) i godziny pracy osobno na każdy dzień tygodnia.
 *  title, duration, location, intro, days, from, to to skrót do pierwszego aktywnego typu i całego tygodnia (zgodność ze starszymi wersjami). */
export type BookingSettings = {
  title: string; duration: number; buffer: number; days: number[]; from: string; to: string;
  notice: number; horizon: number; location: string; intro: string; active: boolean;
  week: BookingDay[]; types: BookingType[]; holidays: boolean;
};
const DUR = [15, 20, 30, 45, 60, 90];
const DEFAULT_TYPES: BookingType[] = [
  { id: 'bt1', slug: 'rozmowa', title: 'Rozmowa wstępna', duration: 15, loc: 'phone', location: 'Telefon', intro: 'Krótka rozmowa, żeby poznać Twoje potrzeby.', active: true },
  { id: 'bt2', slug: 'spotkanie', title: 'Spotkanie online', duration: 30, loc: 'video', location: 'Google Meet', intro: 'Omówimy szczegóły i pokażę, jak możemy pomóc.', active: true }
];
export const DEFAULT_BOOKING = {
  title: 'Rozmowa', duration: 30, buffer: 10, days: [1, 2, 3, 4, 5], from: '09:00', to: '16:00',
  notice: 4, horizon: 21, location: 'Google Meet albo telefon', intro: '', active: true
};
const hm = (v: unknown, d: string) => (typeof v === 'string' && /^([01]\d|2[0-3]):[0-5]\d$/.test(v) ? v : d);
const num = (v: unknown, min: number, max: number, d: number) => { const n = Math.round(Number(v)); return v !== null && v !== '' && Number.isFinite(n) ? Math.min(max, Math.max(min, n)) : d; };
export const slugify = (t: unknown, taken: string[] = []) => {
  const b = String(t || 'spotkanie').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/ł/g, 'l').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 40) || 'spotkanie';
  let x = b, i = 2; while (taken.includes(x)) x = `${b}-${i++}`; return x;
};

/** Zadanie po odwołanym spotkaniu. Od 0.34 rekord nie ma pola „następny krok”: planem są zadania i umówione spotkania. */
const REBOOK = 'Ustalić nowy termin spotkania';
const CLOSED = ['Wygrana', 'Przegrana', 'Skonwertowany', 'Odrzucony', 'Zakończony', 'Anulowany'];
/** Po odwołaniu spotkania dopisuje jedno zadanie przy otwartym leadzie, szansie albo projekcie. Drugie odwołanie nie tworzy kopii. */
export async function addRebookTask(tx: Db, orgId: string, obj: string, rid: string, owner: string) {
  if (!['lead', 'deal', 'project'].includes(obj)) return;
  const row = await tx.one('SELECT data FROM records WHERE org_id = ? AND type = ? AND id = ? AND deleted = 0', [orgId, obj, rid]);
  const r = row && parseJson<any>(row.data, {});
  if (!r || CLOSED.includes(obj === 'deal' ? r.stage : r.status) || (await openRebook(tx, orgId, obj, rid)).length) return;
  const id = newId('t'), day = warsaw().day, who = String(r.owner || owner || '');
  const data = { id, title: REBOOK, type: 'call', priority: 4, due: day, time: '', obj, rid, owner: who, notes: '', recur: '', done: false, doneAt: '', created: day };
  await tx.run('INSERT INTO records (org_id, type, id, data, owner, updated_at, updated_by, deleted) VALUES (?, ?, ?, ?, ?, ?, ?, 0)', [orgId, 'task', id, JSON.stringify(data), who || null, now(), null]);
}
/** Nowy termin ustalony: zadanie po odwołanym spotkaniu jest zrobione. */
export async function closeRebookTask(tx: Db, orgId: string, obj: string, rid: string) {
  for (const d of await openRebook(tx, orgId, obj, rid)) await tx.run("UPDATE records SET data = ?, updated_at = ?, updated_by = NULL WHERE org_id = ? AND type = 'task' AND id = ?", [JSON.stringify({ ...d, done: true, doneAt: warsaw().day }), now(), orgId, d.id]);
}
async function openRebook(tx: Db, orgId: string, obj: string, rid: string) {
  return (await tx.all("SELECT data FROM records WHERE org_id = ? AND type = 'task' AND deleted = 0", [orgId])).map(x => parseJson<any>(x.data, {})).filter(d => !d.done && d.title === REBOOK && d.obj === obj && d.rid === rid);
}
/** Ustawienia z zapytania przycięte do bezpiecznych wartości (ta sama zasada co bkNorm w aplikacji). */
export function cleanBooking(raw: any): BookingSettings {
  const b = raw && typeof raw === 'object' ? raw : {};
  const D = DEFAULT_BOOKING;
  let from = hm(b.from, D.from), to = hm(b.to, D.to);
  if (to <= from) { from = D.from; to = D.to; }
  const legacyDays = Array.isArray(b.days) ? [...new Set(b.days.map(Number).filter((x: number) => x >= 1 && x <= 7))] as number[] : D.days;
  const week: BookingDay[] = Array.isArray(b.week) && b.week.length === 7
    ? b.week.map((w: any) => { let f = hm(w?.from, D.from), t = hm(w?.to, D.to); if (t <= f) { f = D.from; t = D.to; } return { on: !!w?.on, from: f, to: t }; })
    : [1, 2, 3, 4, 5, 6, 7].map(d => ({ on: (legacyDays.length ? legacyDays : D.days).includes(d), from, to }));
  const rawTypes: any[] = Array.isArray(b.types) && b.types.length ? b.types
    : (b.title || b.duration) ? [{ id: 'bt1', title: b.title, duration: b.duration, loc: 'video', location: b.location ?? D.location, intro: b.intro, active: true }] : DEFAULT_TYPES;
  const seen: string[] = [];
  const types: BookingType[] = rawTypes.slice(0, 12).map((t, i) => {
    const slug = slugify(t?.slug || t?.title, seen); seen.push(slug);
    return { id: String(t?.id || 'bt' + (i + 1)).slice(0, 40), slug, title: String(t?.title ?? D.title).trim().slice(0, 80) || D.title,
      duration: DUR.includes(Number(t?.duration)) ? Number(t.duration) : D.duration, loc: ['video', 'phone', 'place'].includes(t?.loc) ? t.loc : 'video',
      location: String(t?.location ?? '').trim().slice(0, 200), intro: String(t?.intro ?? '').trim().slice(0, 600), active: t?.active !== false };
  });
  const t0 = types.find(t => t.active) || types[0], onW = week.filter(w => w.on);
  return {
    title: t0.title, duration: t0.duration, location: t0.location, intro: t0.intro,
    buffer: num(b.buffer, 0, 60, D.buffer), notice: num(b.notice, 0, 168, D.notice), horizon: num(b.horizon, 1, 60, D.horizon),
    days: week.map((w, i) => (w.on ? i + 1 : 0)).filter(Boolean), from: onW.length ? onW.map(w => w.from).sort()[0] : from, to: onW.length ? onW.map(w => w.to).sort().pop()! : to,
    active: b.active !== false, week, types, holidays: b.holidays !== false
  };
}
/** Dni wolne od pracy w Polsce (z Wigilią od 2025). Ta sama lista co w aplikacji (plHolidays). */
const holCache = new Map<number, Map<string, string>>();
export function plHolidays(y: number) {
  const hit = holCache.get(y); if (hit) return hit;
  const a = y % 19, b = Math.floor(y / 100), c = y % 100, d = Math.floor(b / 4), e = b % 4, f = Math.floor((b + 8) / 25), g = Math.floor((b - f + 1) / 3), h = (19 * a + b - d - g + 15) % 30;
  const i = Math.floor(c / 4), k = c % 4, l = (32 + 2 * e + 2 * i - h - k) % 7, m = Math.floor((a + 11 * h + 22 * l) / 451), mo = Math.floor((h + l - 7 * m + 114) / 31), da = ((h + l - 7 * m + 114) % 31) + 1;
  const E = Date.UTC(y, mo - 1, da), add = (n: number) => new Date(E + n * 864e5).toISOString().slice(0, 10);
  const out = new Map<string, string>([['01-01', 'Nowy Rok'], ['01-06', 'Trzech Króli'], ['05-01', 'Święto Pracy'], ['05-03', 'Święto Konstytucji 3 Maja'], ['08-15', 'Wniebowzięcie NMP'], ['11-01', 'Wszystkich Świętych'], ['11-11', 'Święto Niepodległości'], ['12-25', 'Boże Narodzenie'], ['12-26', 'Drugi dzień świąt'], ...(y >= 2025 ? [['12-24', 'Wigilia']] as [string, string][] : [])].map(([md, n]) => [`${y}-${md}`, n]));
  out.set(add(0), 'Wielkanoc'); out.set(add(1), 'Poniedziałek Wielkanocny'); out.set(add(49), 'Zielone Świątki'); out.set(add(60), 'Boże Ciało');
  holCache.set(y, out); return out;
}
export const typeOf = (s: BookingSettings, slug: unknown) => s.types.find(t => t.active && t.slug === slug) || (slug ? undefined : s.types.find(t => t.active));

/** Przesunięcie strefy Europe/Warsaw względem UTC w minutach dla danej chwili. */
function offsetMin(ms: number) {
  const a = warsaw(new Date(ms)).at;
  const local = Date.UTC(+a.slice(0, 4), +a.slice(5, 7) - 1, +a.slice(8, 10), +a.slice(11, 13), +a.slice(14, 16));
  return Math.round((local - Math.floor(ms / 60000) * 60000) / 60000);
}
/** Godzina zegarowa w Polsce (dzień + HH:MM) jako chwila UTC w milisekundach, także przy zmianie czasu. */
export function zoned(day: string, time: string) {
  const guess = Date.UTC(+day.slice(0, 4), +day.slice(5, 7) - 1, +day.slice(8, 10), +time.slice(0, 2), +time.slice(3, 5));
  let utc = guess - offsetMin(guess) * 60000;
  const o2 = offsetMin(utc);
  if (guess - o2 * 60000 !== utc) utc = guess - o2 * 60000;
  return utc;
}
export const addDay = (day: string, n: number) => new Date(Date.UTC(+day.slice(0, 4), +day.slice(5, 7) - 1, +day.slice(8, 10) + n, 12)).toISOString().slice(0, 10);
const isoDow = (day: string) => new Date(day + 'T12:00:00Z').getUTCDay() || 7;

export type Busy = { s: number; e: number };
/** Wolne terminy: dni robocze z ustawień, godziny pracy, minimalne wyprzedzenie, bufor wokół zajętych spotkań. */
export function freeSlots(s: BookingSettings, busy: Busy[], nowMs = Date.now(), duration = s.duration) {
  const out: { day: string; times: string[] }[] = [];
  const dur = duration * 60000, buf = s.buffer * 60000, step = (duration <= 15 ? 15 : 30) * 60000;
  const earliest = nowMs + s.notice * 3600000;
  const first = warsaw(new Date(nowMs)).day;
  for (let i = 0; i < s.horizon; i++) {
    const day = addDay(first, i);
    const w = s.week[isoDow(day) - 1];
    if (!w || !w.on || (s.holidays !== false && plHolidays(+day.slice(0, 4)).has(day))) continue;
    const end = zoned(day, w.to), times: string[] = [];
    for (let t = zoned(day, w.from); t + dur <= end; t += step) {
      if (t < earliest) continue;
      if (busy.some(b => t - buf < b.e && t + dur + buf > b.s)) continue;
      times.push(new Date(t).toISOString());
    }
    if (times.length) out.push({ day, times });
  }
  return out;
}

const PL = new Intl.DateTimeFormat('pl-PL', { timeZone: 'Europe/Warsaw', weekday: 'long', day: 'numeric', month: 'long' });
const PLT = new Intl.DateTimeFormat('pl-PL', { timeZone: 'Europe/Warsaw', hour: '2-digit', minute: '2-digit' });
/** „poniedziałek, 3 listopada, 10:00 do 10:30” */
export const whenLabel = (startIso: string, endIso: string) => `${PL.format(new Date(startIso))}, ${PLT.format(new Date(startIso))} do ${PLT.format(new Date(endIso))}`;

const icsDate = (iso: string) => new Date(iso).toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, '');
const icsText = (s: string) => String(s || '').replace(/\\/g, '\\\\').replace(/\n/g, '\\n').replace(/([,;])/g, '\\$1');
/** Zaproszenie .ics (METHOD:REQUEST) albo odwołanie (METHOD:CANCEL) zgodne z Google, Outlook i Apple. */
export function ics(o: { uid: string; start: string; end: string; title: string; description?: string; location?: string; organizer: { name: string; email: string }; attendee: { name: string; email: string }; cancel?: boolean; sequence?: number }) {
  const lines = [
    'BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Hermes CRM//PL', 'CALSCALE:GREGORIAN', `METHOD:${o.cancel ? 'CANCEL' : 'REQUEST'}`,
    'BEGIN:VEVENT', `UID:${o.uid}@hermes-crm`, `DTSTAMP:${icsDate(new Date().toISOString())}`, `DTSTART:${icsDate(o.start)}`, `DTEND:${icsDate(o.end)}`,
    `SUMMARY:${icsText(o.title)}`, o.description ? `DESCRIPTION:${icsText(o.description)}` : '', o.location ? `LOCATION:${icsText(o.location)}` : '',
    `ORGANIZER;CN=${icsText(o.organizer.name)}:mailto:${o.organizer.email}`,
    `ATTENDEE;CN=${icsText(o.attendee.name)};ROLE=REQ-PARTICIPANT;PARTSTAT=ACCEPTED;RSVP=FALSE:mailto:${o.attendee.email}`,
    `SEQUENCE:${o.sequence ?? (o.cancel ? 1 : 0)}`, `STATUS:${o.cancel ? 'CANCELLED' : 'CONFIRMED'}`, 'END:VEVENT', 'END:VCALENDAR'
  ].filter(Boolean);
  /* linie dłuższe niż 75 bajtów zawijamy zgodnie z RFC 5545 */
  return lines.map(l => { const out: string[] = []; let rest = l; while (Buffer.byteLength(rest) > 74) { let cut = 74; while (Buffer.byteLength(rest.slice(0, cut)) > 74) cut--; out.push(rest.slice(0, cut)); rest = ' ' + rest.slice(cut); } out.push(rest); return out.join('\r\n'); }).join('\r\n') + '\r\n';
}
