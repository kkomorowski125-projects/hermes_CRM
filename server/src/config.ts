// Konfiguracja z zmiennych środowiskowych. Wartości domyślne pozwalają uruchomić serwer lokalnie bez pliku .env.
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const num = (v: string | undefined, d: number) => (v && !Number.isNaN(Number(v)) ? Number(v) : d);

/** „true” oznaczałoby wiarę w nagłówek od każdego, czyli limity do obejścia, dlatego zawężamy je do sieci prywatnej. */
export const proxyTrust = (v = ''): false | string => {
  const s = v.trim();
  if (!s || s === '0' || s === 'false') return false;
  return s === 'true' ? 'loopback,uniquelocal' : s;
};

export const config = {
  port: num(process.env.PORT, 3000),
  host: process.env.HOST || '0.0.0.0',
  /** postgres://… dla PostgreSQL; pusty = SQLite w pliku SQLITE_PATH */
  databaseUrl: process.env.DATABASE_URL || '',
  sqlitePath: process.env.SQLITE_PATH || path.resolve(here, '..', 'data', 'hermes.db'),
  /** Plik frontendu serwowany pod / */
  appFile: process.env.APP_FILE || path.resolve(here, '..', '..', 'index.html'),
  /** Ikony, manifest i service worker aplikacji do zainstalowania */
  assetsDir: process.env.ASSETS_DIR || path.resolve(here, '..', '..', 'assets'),
  /** Adres aplikacji używany w linkach zaproszeń i resetu hasła */
  publicUrl: (process.env.PUBLIC_URL || 'http://localhost:3000').replace(/\/$/, ''),
  /** Ciasteczka tylko przez HTTPS (włącz w produkcji) */
  secureCookies: process.env.SECURE_COOKIES === 'true',
  /** Komu wierzyć w nagłówku X-Forwarded-For: puste = nikomu, loopback = proxy na tej samej maszynie, uniquelocal = proxy w sieci prywatnej (Caddy z docker compose), albo adresy po przecinku */
  trustProxy: proxyTrust(process.env.TRUST_PROXY),
  sessionDays: num(process.env.SESSION_DAYS, 30),
  /** Rejestracja nowych firm: open (każdy) albo closed (tylko zaproszenia) */
  signup: (process.env.SIGNUP || 'open') as 'open' | 'closed',
  anthropicKey: process.env.ANTHROPIC_API_KEY || '',
  anthropicModel: process.env.ANTHROPIC_MODEL || 'claude-sonnet-5-5',
  anthropicVersion: process.env.ANTHROPIC_VERSION || '2026-10-21',
  aiDailyLimit: num(process.env.AI_DAILY_LIMIT, 200),
  /** W trybie deweloperskim linki resetu i zaproszeń wracają w odpowiedzi API */
  dev: process.env.NODE_ENV !== 'production',
  logLevel: process.env.LOG_LEVEL || 'info',
  /** Wysyłka maili: smtp://użytkownik:hasło@host:587 albo smtps://…:465; puste = maile tylko w logu */
  smtpUrl: process.env.SMTP_URL || '',
  mailFrom: process.env.MAIL_FROM || 'Hermes CRM <no-reply@localhost>',
  /** Logowanie Google i Microsoft (OpenID Connect); puste = przycisk ukryty */
  googleClientId: process.env.GOOGLE_CLIENT_ID || '',
  googleClientSecret: process.env.GOOGLE_CLIENT_SECRET || '',
  microsoftClientId: process.env.MICROSOFT_CLIENT_ID || '',
  microsoftClientSecret: process.env.MICROSOFT_CLIENT_SECRET || '',
  microsoftTenant: process.env.MICROSOFT_TENANT || 'common',
  /** Adres webhooka (Slack, Teams, Discord) dla alertów o błędach serwera */
  alertWebhook: process.env.ALERT_WEBHOOK_URL || '',
  /** Poranny plan dnia mailem: godzina wysyłki w strefie Europe/Warsaw, puste = wyłączony */
  digestHour: process.env.DIGEST_HOUR === '' ? -1 : num(process.env.DIGEST_HOUR, 7),
  /** Wyszukiwanie firm po NIP w Białej liście MF */
  nipApi: process.env.NIP_API_URL || 'https://wl-api.mf.gov.pl',
  /** Maile w historii przez BCC: domena skrzynek (MX u dostawcy poczty przychodzącej) i sekret adresu webhooka */
  inboundDomain: (process.env.INBOUND_DOMAIN || '').toLowerCase(),
  inboundSecret: process.env.INBOUND_SECRET || '',
  /** Seria powitalna: mail po rejestracji, w dniu 2 i 5 */
  onboardingMails: process.env.ONBOARDING_MAILS !== 'false',
  /** Email do spraw danych osobowych na stronie /prywatnosc */
  privacyContact: process.env.PRIVACY_CONTACT || '',
  /** Klucz szyfrujący tokeny Google w bazie, wymagany przy PostgreSQL; przy SQLite pusty = losowy klucz w pliku .token-key obok bazy */
  tokenKey: process.env.TOKEN_KEY || '',
  /** Synchronizacja Kalendarza i Gmaila co tyle minut (0 = wyłączona) */
  googleSyncMinutes: num(process.env.GOOGLE_SYNC_MINUTES, 5),
  /** Po ilu milisekundach zmiana spotkania w CRM trafia do Google (0 = dopiero przy synchronizacji) */
  googlePushMs: 1500,
  /** Tylko testy: podmiana adresów API Google */
  googleApiOverride: {} as { cal?: string; gmail?: string; revoke?: string },
  /** Tylko testy: podmiana adresów dostawców logowania */
  oauthOverride: {} as Record<string, { auth?: string; token?: string }>
};
export type Config = typeof config;
