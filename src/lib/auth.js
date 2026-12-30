import { randomBytes, scrypt, timingSafeEqual, createHash } from 'node:crypto';
import { promisify } from 'node:util';
import { ipKeyGenerator, rateLimit } from 'express-rate-limit';
import { config } from '../config.js';
import { one, query } from '../db.js';

const scryptAsync = promisify(scrypt);
const COOKIE = 'zaven_admin';
const SESSION_MS = 7 * 24 * 60 * 60 * 1000;
const sha = (s) => createHash('sha256').update(s).digest('hex');

export async function hashPassword(password) {
  const salt = randomBytes(16);
  const key = await scryptAsync(password, salt, 64);
  return `${salt.toString('hex')}:${key.toString('hex')}`;
}
async function verifyPassword(password, stored) {
  const [salt, key] = stored.split(':').map((h) => Buffer.from(h, 'hex'));
  return timingSafeEqual(await scryptAsync(password, salt, 64), key);
}

export async function ensureAdmin() {
  if (await one('SELECT id FROM admins LIMIT 1')) return;
  let password = config.adminPassword;
  if (password && password.length < 10) throw new Error('ADMIN_PASSWORD must be at least 10 characters.');
  if (!password) {
    if (config.production) throw new Error('Set ADMIN_PASSWORD before the first production start.');
    password = randomBytes(9).toString('base64url');
    console.log(`\n  First admin account\n  username: ${config.adminUsername}\n  password: ${password}\n  Change it from the dashboard settings.\n`);
  }
  await query('INSERT INTO admins (username, password_hash) VALUES ($1, $2)', [config.adminUsername, await hashPassword(password)]);
}

const cookieOptions = () => ({ httpOnly: true, sameSite: 'strict', secure: config.production, path: '/' });
let dummyHash;

export async function login(res, username, password) {
  const admin = await one('SELECT * FROM admins WHERE username = $1', [username]);
  // Hash even for unknown users so response time does not reveal which names exist.
  dummyHash ??= await hashPassword('unused');
  const ok = await verifyPassword(password, admin?.password_hash ?? dummyHash);
  if (!admin || !ok) return false;
  const token = randomBytes(32).toString('hex');
  await query('DELETE FROM admin_sessions WHERE expires_at < now()');
  await query('INSERT INTO admin_sessions VALUES ($1, $2, $3)', [sha(token), admin.id, new Date(Date.now() + SESSION_MS)]);
  res.cookie(COOKIE, token, { ...cookieOptions(), maxAge: SESSION_MS });
  return true;
}

export async function logout(req, res) {
  await query('DELETE FROM admin_sessions WHERE token_hash = $1', [sha(req.cookies[COOKIE] ?? '')]);
  res.clearCookie(COOKIE, cookieOptions());
}

export async function changePassword(admin, current, next) {
  if (!(await verifyPassword(current, admin.password_hash))) return false;
  await query('UPDATE admins SET password_hash = $1 WHERE id = $2', [await hashPassword(next), admin.id]);
  await query('DELETE FROM admin_sessions WHERE admin_id = $1', [admin.id]);
  return true;
}

export async function requireAdmin(req, res, next) {
  const token = req.cookies[COOKIE];
  const admin = token && (await one(
    `SELECT a.* FROM admin_sessions s JOIN admins a ON a.id = s.admin_id
     WHERE s.token_hash = $1 AND s.expires_at > now()`, [sha(token)]));
  if (!admin) return res.status(401).json({ error: 'unauthorized' });
  req.admin = admin;
  next();
}

// SameSite=strict already stops cross-site cookies; this header check is the second lock.
export function requireAppHeader(req, res, next) {
  if (req.method === 'GET' || req.get('X-Zaven-Admin') === '1') return next();
  res.status(403).json({ error: 'forbidden' });
}

/* Per-visitor request limits. Render sits behind Cloudflare, so the socket address there belongs
   to a proxy shared by everyone; CF-Connecting-IP is set by Cloudflare and cannot be forged by visitors. */
const visitor = (req) => ipKeyGenerator((process.env.RENDER && req.get('cf-connecting-ip')) || req.ip);
export const limiter = (max, windowMs, options = {}) => rateLimit({
  windowMs, limit: max, standardHeaders: true, legacyHeaders: false, keyGenerator: visitor,
  handler: (req, res) => res.status(429).json({ error: 'rate' }), ...options,
});
