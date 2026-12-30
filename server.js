import express from 'express';
import helmet from 'helmet';
import compression from 'compression';
import cookieParser from 'cookie-parser';
import { ZodError } from 'zod';
import { config } from './src/config.js';
import { closeDb, initDb, one } from './src/db.js';
import { ensureAdmin } from './src/lib/auth.js';
import { seedDefaults } from './src/seed.js';
import { artSvg, ART_KEYS } from './src/views/art.js';
import { api } from './src/routes/api.js';
import { admin } from './src/routes/admin.js';
import { store, storeError } from './src/routes/store.js';

export async function createApp() {
  await initDb();
  await seedDefaults();
  await ensureAdmin();

  const app = express();
  app.disable('x-powered-by');
  if (config.production) app.set('trust proxy', 1);
  app.use(helmet({
    contentSecurityPolicy: {
      directives: {
        defaultSrc: ["'self'"], imgSrc: ["'self'", 'data:', 'blob:'], styleSrc: ["'self'"], scriptSrc: ["'self'"],
        objectSrc: ["'none'"], frameAncestors: ["'none'"], upgradeInsecureRequests: config.production ? [] : null,
      },
    },
    strictTransportSecurity: config.production,
    // The checkout opens a tab first and then points it at WhatsApp.
    crossOriginOpenerPolicy: { policy: 'same-origin-allow-popups' },
    referrerPolicy: { policy: 'strict-origin-when-cross-origin' },
  }));
  app.use(compression());
  app.use(cookieParser());

  const forever = { maxAge: '1y', immutable: true, index: false };
  app.use('/fonts/alexandria', express.static('node_modules/@fontsource-variable/alexandria/files', forever));
  app.use('/fonts/heebo', express.static('node_modules/@fontsource-variable/heebo/files', forever));
  app.use('/static', express.static('public', { maxAge: config.production ? '7d' : 0, index: false }));
  app.get('/art/:name.svg', (req, res, next) =>
    (ART_KEYS.includes(req.params.name) ? res.type('svg').set('Cache-Control', 'public, max-age=86400').send(artSvg(req.params.name)) : next()));
  app.get('/media/:id/:size.webp', async (req, res) => {
    const { id, size } = req.params;
    const row = /^[0-9a-f-]{36}$/i.test(id) && ['large', 'small'].includes(size) && (await one(`SELECT ${size} AS data FROM media WHERE id = $1`, [id]));
    if (!row) return res.sendStatus(404);
    res.type('webp').set('Cache-Control', 'public, max-age=31536000, immutable').send(Buffer.from(row.data));
  });
  app.get('/health', async (req, res) => { await one('SELECT 1 AS ok'); res.send('ok'); });

  app.use('/api', express.json({ limit: '200kb' }));
  app.use('/api/admin', admin);
  app.use('/api', api, (req, res) => res.status(404).json({ error: 'not_found' }));
  app.use('/api', (err, req, res, next) => {
    if (res.headersSent) return next(err);
    if (err instanceof ZodError) return res.status(400).json({ error: 'invalid', fields: err.issues.map((i) => i.path.join('.')) });
    if (err.status >= 400 && err.status < 500) return res.status(err.status).json({ error: err.publicCode ?? 'bad_request' });
    console.error(err);
    res.status(500).json({ error: 'server' });
  });
  app.get('/admin', (req, res) => res.set('Cache-Control', 'no-store').sendFile('admin/index.html', { root: 'public' }));
  app.use(store, storeError);
  return app;
}

if (process.argv[1] === import.meta.filename) {
  const app = await createApp();
  const server = app.listen(config.port, () => console.log(`ZAVEN is running on ${config.siteUrl}\nDashboard: ${config.siteUrl}/admin`));
  for (const signal of ['SIGINT', 'SIGTERM']) process.on(signal, () => server.close(async () => { await closeDb(); process.exit(0); }));
}
