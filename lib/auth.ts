import crypto from 'crypto';
import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import { q } from './db';

const SECRET = () => process.env.SESSION_SECRET || 'prov-id-dev-secret';
const MAX_AGE = 60 * 60 * 24 * 30;

// Hardcoded admin credentials (overridable via env)
export const ADMIN_USERNAME = process.env.ADMIN_USERNAME || 'admin';
export const ADMIN_PASSWORD = process.env.ADMIN_PASSWORD || 'provadmin123';

export type User = { id: number; username: string; tokens: number; rolled_at: string | null; roll_result: number | null; casino_popups: number };

function sign(v: string) {
  return crypto.createHmac('sha256', SECRET()).update(v).digest('hex');
}
function verify(token: string | undefined): string | null {
  if (!token) return null;
  const i = token.lastIndexOf('.');
  if (i < 0) return null;
  const v = token.slice(0, i);
  const sig = Buffer.from(token.slice(i + 1));
  const exp = Buffer.from(sign(v));
  if (sig.length !== exp.length || !crypto.timingSafeEqual(sig, exp)) return null;
  const parts = v.split('.');
  if (Number(parts[parts.length - 1]) < Date.now()) return null;
  return v;
}
const cookieOpts = {
  httpOnly: true,
  sameSite: 'lax' as const,
  secure: process.env.NODE_ENV === 'production',
  path: '/',
  maxAge: MAX_AGE,
};

export function hashPassword(pw: string) {
  const salt = crypto.randomBytes(16).toString('hex');
  return `${salt}:${crypto.scryptSync(pw, salt, 64).toString('hex')}`;
}
export function checkPassword(pw: string, stored: string) {
  const [salt, hash] = stored.split(':');
  if (!salt || !hash) return false;
  const a = crypto.scryptSync(pw, salt, 64);
  const b = Buffer.from(hash, 'hex');
  return a.length === b.length && crypto.timingSafeEqual(a, b);
}

export async function setSession(userId: number) {
  const v = `${userId}.${Date.now() + MAX_AGE * 1000}`;
  (await cookies()).set('session', `${v}.${sign(v)}`, cookieOpts);
}
export async function clearSession() {
  (await cookies()).delete('session');
}
export async function getUser(): Promise<User | null> {
  const v = verify((await cookies()).get('session')?.value);
  if (!v) return null;
  const [u] = await q<User>('SELECT id, username, tokens, rolled_at, roll_result, casino_popups FROM prov_users WHERE id=$1', [Number(v.split('.')[0])]);
  return u ?? null;
}
export async function requireUser(): Promise<User> {
  const u = await getUser();
  if (!u) redirect('/');
  return u;
}

export async function setAdmin() {
  const v = `admin.${Date.now() + 60 * 60 * 8 * 1000}`;
  (await cookies()).set('admin', `${v}.${sign(v)}`, { ...cookieOpts, maxAge: 60 * 60 * 8 });
}
export async function clearAdmin() {
  (await cookies()).delete('admin');
}
export async function isAdmin() {
  return verify((await cookies()).get('admin')?.value) !== null;
}
export async function requireAdmin() {
  if (!(await isAdmin())) redirect('/admin');
}
