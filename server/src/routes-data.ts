// Dane CRM: pełny stan, synchronizacja zmian z przeglądarki, zmiany od innych osób, eksport, import i RODO.
import type { FastifyInstance } from 'fastify';
import { isDeepStrictEqual } from 'node:util';
import type { Db } from './db.js';
import { HttpError, bad, need, audit, parseJson, type Ctx } from './context.js';
import { now } from './security.js';
import { queueCalendar } from './google.js';
import { dispatch, eventsFor, type HookEvent } from './webhooks.js';

export const TYPES = ['company', 'contact', 'lead', 'deal', 'project', 'task', 'activity'] as const;
type RType = typeof TYPES[number];
/** Rekordy z właścicielem (kolumna owner): leady, szanse, projekty i zadania (osoba odpowiedzialna) */
export const OWNED = ['lead', 'deal', 'project', 'task'];
/** Rekordy, których historia i zadania znikają razem z nimi przy widoczności „tylko moje” */
const PARENTS = ['lead', 'deal', 'project'];
const ownerOf = (type: string, data: any) => OWNED.includes(type) ? (data.owner || null) : null;
/** Ustawienia całej firmy, które zmienia administrator; reszta to preferencje osoby */
const ORG_KEYS = ['target', 'targetSet', 'company', 'stages', 'leadStages', 'phases', 'currency', 'rates', 'phoneCC', 'labels', 'custom', 'meTargets', 'rules', 'products', 'offer', 'templates', 'activityTarget'];
const PREF_KEYS = ['aLayout', 'onboardingHidden', 'onboardingCollapsed', 'taskGoal', 'celebrate', 'digest', 'views', 'lastReview', 'booking'];

type Rec = { type: RType; id: string; data: Record<string, any>; deleted: boolean; updated_at: string };

async function loadAll(db: Db, orgId: string, since?: string): Promise<Rec[]> {
  const rows = since
    ? await db.all('SELECT type, id, data, deleted, updated_at FROM records WHERE org_id = ? AND updated_at >= ? ORDER BY updated_at', [orgId, since])
    : await db.all('SELECT type, id, data, deleted, updated_at FROM records WHERE org_id = ? AND deleted = 0', [orgId]);
  return rows.map(r => ({ type: r.type, id: r.id, data: parseJson(r.data, {}), deleted: !!Number(r.deleted), updated_at: r.updated_at }));
}
/** Widoczność „tylko moje”: leady, szanse i projekty innych właścicieli oraz ich historia są ukryte.
 *  Zadanie jest widoczne, gdy jest przypisane do tej osoby (jak w HubSpocie) albo dotyczy jej rekordu. */
function visibleFilter(c: Ctx, all: Rec[]) {
  if (c.visibility !== 'own' || c.role === 'admin') return all;
  const me = c.user.name;
  const hidden = new Set(all.filter(r => PARENTS.includes(r.type) && r.data.owner && r.data.owner !== me).map(r => `${r.type}:${r.id}`));
  const mine = new Set(all.filter(r => PARENTS.includes(r.type) && r.data.owner === me).map(r => `${r.type}:${r.id}`));
  const taskOk = (r: Rec) => r.data.owner === me || (!hidden.has(`${r.data.obj}:${r.data.rid}`) && (!r.data.owner || mine.has(`${r.data.obj}:${r.data.rid}`)));
  return all.filter(r => !hidden.has(`${r.type}:${r.id}`) && !(r.type === 'activity' && hidden.has(`${r.data.obj}:${r.data.rid}`)) && !(r.type === 'task' && !taskOk(r)));
}
const group = (recs: Rec[]) => {
  const db: Record<string, any[]> = { company: [], contact: [], lead: [], deal: [], project: [], task: [], activity: [] };
  for (const r of recs) if (!r.deleted) db[r.type].push(r.data);
  db.activity.sort((a, b) => String(b.at).localeCompare(String(a.at)));
  return db;
};
/** Nakłada na rekord z bazy tylko pola zmienione w przeglądarce. „was” to wartości tych pól sprzed zmiany:
 *  gdy baza ma już inną wartość niż „was”, ktoś zmienił to samo pole w tym samym czasie i wygrywa późniejszy zapis. */
export function mergeRecord(stored: Record<string, any>, data: Record<string, any>, was: Record<string, unknown>) {
  const same = (a: unknown, b: unknown) => isDeepStrictEqual(a ?? null, b ?? null);
  const out = { ...stored }, conflicts: string[] = [];
  for (const k of Object.keys(was)) {
    if (k === 'id') continue;
    if (!same(stored[k], was[k]) && !same(stored[k], data[k])) conflicts.push(k);
    if (k in data) out[k] = data[k]; else delete out[k];
  }
  return { data: out, conflicts };
}
/** Pola, na których liczy cała aplikacja. Sprawdzamy tylko zmienione, żeby stary zapis nie blokował poprawy innego pola. */
const NUMS = ['value', 'mrr'], TEXTS = ['name', 'stage', 'status', 'title', 'owner', 'phase'], DAYS = ['due', 'close', 'closedAt', 'created'];
export function badField(data: Record<string, any>, stored: Record<string, any> | null) {
  const empty = (v: unknown) => v === undefined || v === null || v === '';
  const wrong = (k: string, ok: (v: any) => boolean) => !empty(data[k]) && !ok(data[k]) && !isDeepStrictEqual(data[k], stored?.[k]);
  return NUMS.find(k => wrong(k, v => typeof v === 'number' && Number.isFinite(v) && v >= 0))
    || TEXTS.find(k => wrong(k, v => typeof v === 'string'))
    || DAYS.find(k => wrong(k, v => typeof v === 'string' && /^\d{4}-\d{2}-\d{2}/.test(v) && !Number.isNaN(Date.parse(v))))
    || (wrong('contacts', v => Array.isArray(v) && v.every(x => typeof x === 'string')) ? 'contacts' : undefined);
}
const cursorOf = (recs: Rec[], fallback: string) => recs.reduce((m, r) => (r.updated_at > m ? r.updated_at : m), fallback);

function settingsFor(c: Ctx) {
  const s = c.org.settings as Record<string, any>;
  return { ...s, company: c.org.name, userName: c.user.name, ...Object.fromEntries(PREF_KEYS.filter(k => k in c.user.prefs).map(k => [k, c.user.prefs[k]])) };
}

export default async function dataRoutes(app: FastifyInstance) {
  const { db } = app;

  app.get('/api/state', async req => {
    const c = need(req);
    const t = now();
    const all = visibleFilter(c, await loadAll(db, c.org.id));
    return { db: group(all), settings: settingsFor(c), cursor: cursorOf(all, t) };
  });

  app.get('/api/changes', async req => {
    const c = need(req);
    const since = String((req.query as any).since || '');
    if (!since) throw bad('since', 'Brak parametru since.');
    const t = now();
    const changed = visibleFilter(c, await loadAll(db, c.org.id, since));
    return {
      changes: changed.map(r => ({ type: r.type, id: r.id, data: r.deleted ? null : r.data })),
      settings: settingsFor(c), cursor: cursorOf(changed, since > t ? since : t)
    };
  });

  app.post('/api/sync', async req => {
    const c = need(req);
    if (c.role === 'viewer') throw new HttpError(403, 'read_only', 'Masz dostęp tylko do podglądu.');
    const b = (req.body || {}) as { upserts?: any[]; deletes?: any[]; settings?: Record<string, unknown>; prefs?: Record<string, unknown> };
    const ups = Array.isArray(b.upserts) ? b.upserts : [], dels = Array.isArray(b.deletes) ? b.deletes : [];
    if (ups.length + dels.length > 5000) throw bad('too_large', 'Za dużo zmian naraz.');
    const rejected: { type: string; id: string; reason: string; field?: string }[] = [];
    const conflicts: { type: string; id: string; fields: string[] }[] = [];
    const t = now();
    const own = c.visibility === 'own' && c.role !== 'admin';
    const hookEvents: HookEvent[] = [];
    const lock = db.kind === 'pg' ? ' FOR UPDATE' : '';
    await db.tx(async tx => {
      const existing = async (type: string, id: string) => tx.one(`SELECT data, owner, deleted FROM records WHERE org_id = ? AND type = ? AND id = ?${lock}`, [c.org.id, type, id]);
      const parentHidden = async (obj: string, rid: string) => {
        if (!own || !PARENTS.includes(obj)) return false;
        const p = await existing(obj, rid);
        return !!(p && p.owner && p.owner !== c.user.name);
      };
      const parentMine = async (obj: string, rid: string) => {
        if (!PARENTS.includes(obj)) return false;
        const p = await existing(obj, rid);
        return !!(p && p.owner === c.user.name);
      };
      /* własne zadania zawsze; zadania innych osób tylko na własnym rekordzie */
      const taskForbidden = async (data: any) => !!data && data.owner !== c.user.name && ((await parentHidden(data.obj, data.rid)) || (!!data.owner && !(await parentMine(data.obj, data.rid))));
      for (const u of ups) {
        const type = String(u?.type), id = String(u?.id || '');
        let data = u?.data;
        if (!TYPES.includes(type as RType) || !id || id.length > 80 || !data || typeof data !== 'object' || data.id !== id) { rejected.push({ type, id, reason: 'invalid' }); continue; }
        const prev = await existing(type, id);
        const stored = prev ? parseJson<any>(prev.data, {}) : null;
        /* dane usunięte na prośbę osoby (RODO) nie wracają ze starej karty ani z kolejki offline */
        if (stored?.erased) { rejected.push({ type, id, reason: 'erased' }); continue; }
        /* was: null oznacza nowy rekord; jeśli już jest w bazie, to ponowienie po zerwanym połączeniu i też go scalamy */
        if (prev && !Number(prev.deleted) && typeof u.was === 'object') {
          const m = mergeRecord(stored, data, u.was || Object.fromEntries(Object.keys(data).map(k => [k, null])));
          data = m.data;
          if (m.conflicts.length) conflicts.push({ type, id, fields: m.conflicts });
        }
        const wrong = badField(data, stored);
        if (wrong) { rejected.push({ type, id, reason: 'invalid', field: wrong }); continue; }
        if (own && PARENTS.includes(type) && ((prev && prev.owner && prev.owner !== c.user.name) || (data.owner && data.owner !== c.user.name))) { rejected.push({ type, id, reason: 'not_owner' }); continue; }
        if (own && type === 'task' && ((prev && !Number(prev.deleted) && await taskForbidden(parseJson<any>(prev.data, {}))) || await taskForbidden(data))) { rejected.push({ type, id, reason: 'not_owner' }); continue; }
        if (type === 'activity' && await parentHidden(data.obj, data.rid)) { rejected.push({ type, id, reason: 'not_owner' }); continue; }
        const json = JSON.stringify(data);
        const owner = ownerOf(type, data);
        if (prev) await tx.run('UPDATE records SET data = ?, owner = ?, updated_at = ?, updated_by = ?, deleted = 0 WHERE org_id = ? AND type = ? AND id = ?', [json, owner, t, c.user.id, c.org.id, type, id]);
        else await tx.run('INSERT INTO records (org_id, type, id, data, owner, updated_at, updated_by, deleted) VALUES (?, ?, ?, ?, ?, ?, ?, 0)', [c.org.id, type, id, json, owner, t, c.user.id]);
        if (type !== 'activity' && type !== 'task') await audit(tx, { orgId: c.org.id, userId: c.user.id }, prev && !Number(prev.deleted) ? 'record_updated' : 'record_created', type, id, { name: data.name });
        if (type === 'lead' || type === 'deal') hookEvents.push(...eventsFor(type, prev && !Number(prev.deleted) ? parseJson(prev.data, {}) : null, data));
      }
      for (const d of dels) {
        const type = String(d?.type), id = String(d?.id || '');
        const prev = TYPES.includes(type as RType) ? await existing(type, id) : undefined;
        if (!prev) continue;
        if (own && PARENTS.includes(type) && prev.owner && prev.owner !== c.user.name) { rejected.push({ type, id, reason: 'not_owner' }); continue; }
        if (own && type === 'task' && await taskForbidden(parseJson<any>(prev.data, {}))) { rejected.push({ type, id, reason: 'not_owner' }); continue; }
        await tx.run('UPDATE records SET deleted = 1, updated_at = ?, updated_by = ? WHERE org_id = ? AND type = ? AND id = ?', [t, c.user.id, c.org.id, type, id]);
        if (type !== 'activity' && type !== 'task') await audit(tx, { orgId: c.org.id, userId: c.user.id }, 'record_deleted', type, id, { name: parseJson<any>(prev.data, {}).name });
      }
      if (b.settings && typeof b.settings === 'object' && c.role === 'admin') {
        const cur = await tx.one(`SELECT settings FROM orgs WHERE id = ?${lock}`, [c.org.id]);
        const next = { ...parseJson<any>(cur?.settings, {}), ...Object.fromEntries(ORG_KEYS.filter(k => k in b.settings!).map(k => [k, b.settings![k]])) } as Record<string, any>;
        const name = typeof next.company === 'string' && next.company.trim() ? next.company.trim().slice(0, 200) : c.org.name;
        await tx.run('UPDATE orgs SET settings = ?, name = ? WHERE id = ?', [JSON.stringify(next), name, c.org.id]);
      }
      if (b.prefs && typeof b.prefs === 'object') {
        const cur = await tx.one(`SELECT prefs FROM users WHERE id = ?${lock}`, [c.user.id]);
        const p = { ...parseJson<any>(cur?.prefs, {}), ...Object.fromEntries(PREF_KEYS.filter(k => k in b.prefs!).map(k => [k, b.prefs![k]])) };
        await tx.run('UPDATE users SET prefs = ? WHERE id = ?', [JSON.stringify(p), c.user.id]);
      }
    });
    if (ups.some(u => u?.type === 'activity' && u.data?.type === 'appt') || dels.some(d => d?.type === 'activity')) queueCalendar(app, c.user.id);
    void dispatch(app, c.org.id, hookEvents).catch(e => app.log.error(e, 'Webhooki nieudane'));
    return { ok: true, rejected, conflicts, cursor: t };
  });

  /** Kopia zapasowa w formacie prototypu (Ustawienia → Pobierz kopię działa tak samo). */
  app.get('/api/export', async req => {
    const c = need(req, 'admin');
    const all = await loadAll(db, c.org.id);
    await audit(db, { orgId: c.org.id, userId: c.user.id }, 'export');
    const s = c.org.settings as Record<string, any>;
    return { app: 'hermes-crm', v: 3, savedAt: now(), db: group(all), settings: settingsFor(c), labels: s.labels || {}, custom: s.custom || {} };
  });

  /** Import kopii z prototypu: dodaje i nadpisuje rekordy o tych samych identyfikatorach. */
  app.post('/api/import', { bodyLimit: 50 * 1024 * 1024 }, async req => {
    const c = need(req, 'admin');
    const s = (req.body || {}) as any;
    if (s.app !== 'hermes-crm' || !s.db) throw bad('format', 'To nie jest kopia Hermesa.');
    const t = now(); let n = 0;
    await db.tx(async tx => {
      for (const type of TYPES) for (const data of (Array.isArray(s.db[type]) ? s.db[type] : [])) {
        if (!data?.id) continue;
        const owner = ownerOf(type, data);
        const exists = await tx.one('SELECT 1 AS x FROM records WHERE org_id = ? AND type = ? AND id = ?', [c.org.id, type, String(data.id)]);
        if (exists) await tx.run('UPDATE records SET data = ?, owner = ?, updated_at = ?, updated_by = ?, deleted = 0 WHERE org_id = ? AND type = ? AND id = ?', [JSON.stringify(data), owner, t, c.user.id, c.org.id, type, String(data.id)]);
        else await tx.run('INSERT INTO records (org_id, type, id, data, owner, updated_at, updated_by, deleted) VALUES (?, ?, ?, ?, ?, ?, ?, 0)', [c.org.id, type, String(data.id), JSON.stringify(data), owner, t, c.user.id]);
        n++;
      }
      const keep = ['target', 'targetSet', 'stages', 'leadStages', 'phases', 'currency', 'rates', 'phoneCC'];
      const next = { ...c.org.settings, ...Object.fromEntries(keep.filter(k => s.settings && k in s.settings).map(k => [k, s.settings[k]])), labels: s.labels || {}, custom: s.custom || {} };
      await tx.run('UPDATE orgs SET settings = ? WHERE id = ?', [JSON.stringify(next), c.org.id]);
      await audit(tx, { orgId: c.org.id, userId: c.user.id }, 'import', null, null, { records: n });
    });
    return { ok: true, records: n };
  });

  /* RODO: dane jednej osoby (art. 15 i 20) i ich usunięcie (art. 17) */
  app.get('/api/gdpr/contacts/:id', async req => {
    const c = need(req, 'admin');
    const id = (req.params as any).id as string;
    const all = await loadAll(db, c.org.id);
    const person = all.find(r => r.type === 'contact' && r.id === id);
    if (!person) throw new HttpError(404, 'not_found', 'Nie ma takiego kontaktu.');
    await audit(db, { orgId: c.org.id, userId: c.user.id }, 'gdpr_export', 'contact', id);
    return {
      exportedAt: now(), contact: person.data,
      company: all.find(r => r.type === 'company' && r.id === person.data.company)?.data?.name || null,
      leads: all.filter(r => r.type === 'lead' && (r.data.contacts || []).includes(id)).map(r => ({ name: r.data.name, status: r.data.status, created: r.data.created })),
      deals: all.filter(r => r.type === 'deal' && (r.data.contacts || []).includes(id)).map(r => ({ name: r.data.name, stage: r.data.stage, created: r.data.created })),
      projects: all.filter(r => r.type === 'project' && (r.data.contacts || []).includes(id)).map(r => ({ name: r.data.name, phase: r.data.phase, status: r.data.status, created: r.data.created })),
      tasks: all.filter(r => r.type === 'task' && r.data.obj === 'contact' && r.data.rid === id).map(r => ({ title: r.data.title, due: r.data.due, done: !!r.data.done })),
      activity: all.filter(r => r.type === 'activity' && ((r.data.obj === 'contact' && r.data.rid === id) || r.data.who === id)).map(r => r.data)
    };
  });
  app.delete('/api/gdpr/contacts/:id', async req => {
    const c = need(req, 'admin');
    const id = (req.params as any).id as string;
    const all = await loadAll(db, c.org.id);
    const person = all.find(r => r.type === 'contact' && r.id === id);
    if (!person) throw new HttpError(404, 'not_found', 'Nie ma takiego kontaktu.');
    const t = now();
    let acts = 0, links = 0;
    await db.tx(async tx => {
      await tx.run("UPDATE records SET data = ?, deleted = 1, updated_at = ?, updated_by = ? WHERE org_id = ? AND type = 'contact' AND id = ?", [JSON.stringify({ id, erased: true }), t, c.user.id, c.org.id, id]);
      for (const r of all) {
        if (r.type === 'activity' && r.data.obj === 'contact' && r.data.rid === id) {
          await tx.run("UPDATE records SET data = ?, deleted = 1, updated_at = ? WHERE org_id = ? AND type = 'activity' AND id = ?", [JSON.stringify({ id: r.id, erased: true }), t, c.org.id, r.id]); acts++;
        } else if (r.type === 'activity' && r.data.who === id) {
          const d = { ...r.data }; delete d.who;
          await tx.run("UPDATE records SET data = ?, updated_at = ? WHERE org_id = ? AND type = 'activity' AND id = ?", [JSON.stringify(d), t, c.org.id, r.id]);
        } else if (r.type === 'task' && r.data.obj === 'contact' && r.data.rid === id) {
          await tx.run("UPDATE records SET data = ?, deleted = 1, updated_at = ? WHERE org_id = ? AND type = 'task' AND id = ?", [JSON.stringify({ id: r.id, erased: true }), t, c.org.id, r.id]); acts++;
        } else if (PARENTS.includes(r.type) && (r.data.contacts || []).includes(id)) {
          const d = { ...r.data, contacts: r.data.contacts.filter((x: string) => x !== id) };
          await tx.run('UPDATE records SET data = ?, updated_at = ? WHERE org_id = ? AND type = ? AND id = ?', [JSON.stringify(d), t, c.org.id, r.type, r.id]); links++;
        }
      }
      await tx.run("UPDATE bookings SET name = 'usunięty kontakt', email = '', phone = '', company = '', topic = '' WHERE org_id = ? AND contact_id = ?", [c.org.id, id]);
      await audit(tx, { orgId: c.org.id, userId: c.user.id }, 'gdpr_erase', 'contact', id, { activities: acts, links });
    });
    return { ok: true, activities: acts, links };
  });
}
