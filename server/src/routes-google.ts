// Trasy integracji Google: połączenie konta (OAuth z dostępem offline i PKCE), stan, ręczna synchronizacja,
// wysyłka maila z Gmaila i odłączenie. Każda osoba łączy własne konto; zakres wybiera przy łączeniu.
import crypto from 'node:crypto';
import type { FastifyInstance, FastifyReply } from 'fastify';
import { HttpError, bad, need, audit, parseJson } from './context.js';
import { newToken, now, sha256 } from './security.js';
import { SCOPES, endpoints, googleOn, has, seal, unseal, tokenKey, gfetch, mime, syncAccount, inviteGuest, GoogleError, type Feature } from './google.js';

const b64url = (b: Buffer) => b.toString('base64url');
const claimsOf = (jwt: string) => { try { return JSON.parse(Buffer.from(String(jwt).split('.')[1] || '', 'base64url').toString('utf8')); } catch { return {}; } };

export default async function googleRoutes(app: FastifyInstance) {
  const { db, cfg } = app;
  const redirectUri = () => `${cfg.publicUrl}/api/google/callback`;
  const back = (reply: FastifyReply, q: string) => reply.redirect(`${cfg.publicUrl}/?${q}`, 302);
  const view = (a: any) => a ? {
    email: a.email, calendar: has(a, 'calendar'), gmail: has(a, 'gmail'), status: a.status, lastError: a.last_error || null,
    calendarSyncedAt: a.cal_synced_at || null, gmailSyncedAt: a.mail_synced_at || null, connectedAt: a.created_at
  } : null;

  app.get('/api/google', async req => {
    const c = need(req);
    const a = await db.one('SELECT * FROM google_accounts WHERE user_id = ?', [c.user.id]);
    /* zajętość z Google do planowania w aplikacji: same godziny, bez nazw wydarzeń */
    const busy = has(a, 'calendar') ? await db.all('SELECT start_at, end_at FROM google_events WHERE user_id = ? AND busy = 1 AND hermes = 0 AND end_at > ?', [c.user.id, now()]) : [];
    return { available: googleOn(cfg), redirectUri: redirectUri(), account: view(a), busy: busy.map(e => ({ s: e.start_at, e: e.end_at })) };
  });

  app.get('/api/google/connect', async (req, reply) => {
    if (!req.ctx) return back(reply, 'google_error=session');
    if (!googleOn(cfg)) return back(reply, 'google_error=off');
    if (req.ctx.role === 'viewer') return back(reply, 'google_error=role');
    const q = req.query as Record<string, string>;
    const want = String(q.f || 'calendar,gmail').split(',').filter((f): f is Feature => f === 'calendar' || f === 'gmail');
    if (!want.length) return back(reply, 'google_error=scope');
    const verifier = newToken(), state = newToken();
    await db.run('INSERT INTO oauth_states (id, data, expires_at) VALUES (?, ?, ?)', [sha256(state), JSON.stringify({ kind: 'google', want, verifier, userId: req.ctx.user.id, orgId: req.ctx.org.id }), new Date(Date.now() + 10 * 60e3).toISOString()]);
    const u = new URL(endpoints(cfg).auth);
    u.search = new URLSearchParams({
      client_id: cfg.googleClientId, response_type: 'code', redirect_uri: redirectUri(), state,
      scope: [...SCOPES.base, ...want.flatMap(f => SCOPES[f])].join(' '),
      access_type: 'offline', prompt: 'consent', include_granted_scopes: 'true', login_hint: req.ctx.user.email,
      code_challenge: b64url(crypto.createHash('sha256').update(verifier).digest()), code_challenge_method: 'S256'
    }).toString();
    return reply.redirect(u.toString(), 302);
  });

  app.get('/api/google/callback', async (req, reply) => {
    const q = req.query as Record<string, string>;
    const id = sha256(String(q.state || ''));
    const r = await db.one('SELECT data, expires_at FROM oauth_states WHERE id = ?', [id]);
    await db.run('DELETE FROM oauth_states WHERE id = ? OR expires_at < ?', [id, now()]);
    const st = r && r.expires_at >= now() ? parseJson<Record<string, any>>(r.data, {}) : null;
    if (!st || st.kind !== 'google') return back(reply, 'google_error=state');
    /* zgodę musi dokończyć ta sama osoba, która zaczęła; inaczej cudzy link podpiąłby jej Gmaila do obcego konta */
    if (!req.ctx || req.ctx.user.id !== st.userId || req.ctx.org.id !== st.orgId) return back(reply, 'google_error=session');
    if (q.error || !q.code) return back(reply, 'google_error=cancelled');
    let tok: any;
    try {
      const res = await fetch(endpoints(cfg).token, {
        method: 'POST', signal: AbortSignal.timeout(20e3), headers: { 'content-type': 'application/x-www-form-urlencoded', accept: 'application/json' },
        body: new URLSearchParams({ grant_type: 'authorization_code', code: q.code, redirect_uri: redirectUri(), client_id: cfg.googleClientId, client_secret: cfg.googleClientSecret, code_verifier: st.verifier }).toString()
      });
      tok = await res.json().catch(() => ({}));
      if (!res.ok || !tok.access_token) throw new Error('token ' + res.status);
    } catch (e: any) {
      app.log.warn({ err: e?.message }, 'Połączenie Google nieudane');
      return back(reply, 'google_error=provider');
    }
    /* na ekranie zgody Google można odznaczyć pojedyncze uprawnienia */
    if (!(st.want || []).some((f: Feature) => has({ scopes: tok.scope }, f))) return back(reply, 'google_error=scope');
    const key = tokenKey(cfg), old = await db.one('SELECT refresh_token FROM google_accounts WHERE user_id = ?', [st.userId]);
    const refresh = tok.refresh_token ? seal(key, tok.refresh_token) : old?.refresh_token;
    if (!refresh) return back(reply, 'google_error=offline');
    const email = String(claimsOf(tok.id_token).email || '').toLowerCase();
    const exp = new Date(Date.now() + (Number(tok.expires_in) || 3600) * 1000).toISOString(), t = now();
    await db.run('DELETE FROM google_accounts WHERE user_id = ?', [st.userId]);
    await db.run('INSERT INTO google_accounts (user_id, org_id, email, scopes, refresh_token, access_token, access_expires, status, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)',
      [st.userId, st.orgId, email, String(tok.scope || ''), refresh, seal(key, tok.access_token), exp, 'ok', t]);
    await audit(db, { orgId: st.orgId, userId: st.userId }, 'google_connected', null, null, { email, scopes: tok.scope });
    void syncAccount(app, st.userId).catch(() => null);
    return back(reply, 'google=ok');
  });

  app.post('/api/google/sync', async req => {
    const c = need(req);
    const a = await db.one('SELECT status FROM google_accounts WHERE user_id = ?', [c.user.id]);
    if (!a) throw new HttpError(404, 'not_connected', 'Najpierw połącz konto Google.');
    if (a.status === 'expired') throw new HttpError(409, 'reconnect', 'Google cofnął dostęp. Połącz konto ponownie.');
    try { return { ok: true, result: await syncAccount(app, c.user.id) }; }
    catch (e: any) { throw new HttpError(502, 'google', e instanceof GoogleError && e.message === 'reconnect' ? 'Google cofnął dostęp. Połącz konto ponownie.' : `Synchronizacja z Google nie powiodła się: ${e?.message || e}`); }
  });

  app.post('/api/google/invite', async req => {
    const c = need(req);
    if (c.role === 'viewer') throw new HttpError(403, 'read_only', 'Masz dostęp tylko do podglądu.');
    try {
      const r = await inviteGuest(app, c.user.id, String((req.body as any)?.id || ''));
      await audit(db, { orgId: c.org.id, userId: c.user.id }, 'google_invited', null, null, { email: r.email });
      return { ok: true, ...r };
    } catch (e: any) {
      if (!(e instanceof GoogleError)) throw e;
      if (e.message === 'not_connected') throw new HttpError(409, 'not_connected', 'Połącz Kalendarz Google w Ustawieniach.');
      if (e.message === 'not_found') throw new HttpError(404, 'not_found', 'Tego spotkania nie da się wysłać z Twojego Kalendarza Google.');
      throw new HttpError(502, 'google', e.message === 'reconnect' ? 'Google cofnął dostęp. Połącz konto ponownie.' : 'Google nie przyjął zaproszenia. Spróbuj ponownie.');
    }
  });

  app.post('/api/google/gmail/send', async req => {
    const c = need(req);
    if (c.role === 'viewer') throw new HttpError(403, 'read_only', 'Masz dostęp tylko do podglądu.');
    const a = await db.one('SELECT * FROM google_accounts WHERE user_id = ?', [c.user.id]);
    if (!has(a, 'gmail')) throw new HttpError(409, 'not_connected', 'Połącz Gmaila w Ustawieniach, żeby wysyłać z Hermesa.');
    const b = (req.body || {}) as Record<string, unknown>;
    const to = String(b.to || '').trim(), subject = String(b.subject || '').trim().slice(0, 300), text = String(b.text || '').slice(0, 50000);
    if (!/^[^\s@,<>]+@[^\s@,<>]+\.[^\s@,<>]+$/.test(to)) throw bad('to', 'Podaj poprawny adres odbiorcy.');
    if (!subject) throw bad('subject', 'Podaj temat wiadomości.');
    let sent: any;
    try { sent = await gfetch(app, a!, `${endpoints(cfg).gmail}/users/me/messages/send`, { method: 'POST', body: { raw: mime({ from: a!.email || c.user.email, fromName: c.user.name, to, subject, text }) } }); }
    catch (e: any) { throw new HttpError(502, 'gmail', e instanceof GoogleError && e.message === 'reconnect' ? 'Google cofnął dostęp. Połącz konto ponownie.' : 'Gmail nie przyjął wiadomości. Spróbuj ponownie.'); }
    /* wysłane z Hermesa nie wrócą drugi raz z synchronizacją; historię zapisuje aplikacja */
    if (sent?.id) await db.run('INSERT INTO google_seen (user_id, mid) VALUES (?, ?) ON CONFLICT DO NOTHING', [c.user.id, String(sent.id)]);
    await audit(db, { orgId: c.org.id, userId: c.user.id }, 'gmail_sent', null, null, { to });
    return { ok: true, id: sent?.id || null };
  });

  app.delete('/api/google', async req => {
    const c = need(req);
    const a = await db.one('SELECT refresh_token FROM google_accounts WHERE user_id = ?', [c.user.id]);
    if (a) {
      try { await fetch(`${endpoints(cfg).revoke}?token=${encodeURIComponent(unseal(tokenKey(cfg), a.refresh_token))}`, { method: 'POST', signal: AbortSignal.timeout(10e3) }); } catch { /* dostęp i tak usuwamy po naszej stronie */ }
      await db.run('DELETE FROM google_accounts WHERE user_id = ?', [c.user.id]);
      await db.run('DELETE FROM google_events WHERE user_id = ?', [c.user.id]);
      await audit(db, { orgId: c.org.id, userId: c.user.id }, 'google_disconnected');
    }
    return { ok: true };
  });
}
