import { existsSync } from 'node:fs';

if (existsSync('.env')) process.loadEnvFile('.env');

const env = process.env;
export const config = {
  port: Number(env.PORT) || 3000,
  siteUrl: (env.SITE_URL || env.RENDER_EXTERNAL_URL || `http://localhost:${env.PORT || 3000}`).replace(/\/$/, ''),
  databaseUrl: env.DATABASE_URL || '',
  dataDir: env.DATA_DIR || './data/db',
  production: env.NODE_ENV === 'production',
  adminUsername: env.ADMIN_USERNAME || 'admin',
  adminPassword: env.ADMIN_PASSWORD || '',
};
