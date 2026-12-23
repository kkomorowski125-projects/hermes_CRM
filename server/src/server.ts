// Punkt startowy: buduje serwer i nasłuchuje na PORT (domyślnie 3000).
import { buildApp } from './app.js';
import { config } from './config.js';
import { startJobs } from './routes-growth.js';
import { googleOn, startGoogleJobs } from './google.js';

const app = await buildApp();
try {
  await app.listen({ port: config.port, host: config.host });
  app.log.info(`Hermes CRM działa: ${config.publicUrl} (baza: ${app.db.kind}, maile: ${app.mail.enabled ? 'SMTP' : 'tylko log'})`);
  if (config.publicUrl.startsWith('https:') && !config.trustProxy) app.log.warn('PUBLIC_URL używa HTTPS, a TRUST_PROXY jest puste. Za proxy wszyscy klienci dzielą wtedy jeden limit prób. Zobacz docs/wdrozenie.md.');
  if (config.googleClientId && !googleOn(config)) app.log.warn('Integracja Google jest wyłączona: przy PostgreSQL ustaw TOKEN_KEY. Zobacz docs/wdrozenie.md.');
  startJobs(app);
  if (config.googleSyncMinutes > 0) startGoogleJobs(app, config.googleSyncMinutes * 60e3);
} catch (e) { app.log.error(e); process.exit(1); }
for (const sig of ['SIGINT', 'SIGTERM']) process.on(sig, async () => { await app.close(); process.exit(0); });
