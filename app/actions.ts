'use server';
import { redirect } from 'next/navigation';
import { revalidatePath } from 'next/cache';
import { q, tx } from '@/lib/db';
import { checkPassword, clearSession, hashPassword, requireUser, setSession } from '@/lib/auth';
import { castVote, CASINO_POPUP_LIMIT, drawRollPrize, INITIAL_TOKENS } from '@/lib/market';

export type FormState = { error?: string; ok?: string } | undefined;

function creds(fd: FormData) {
  return {
    username: String(fd.get('username') ?? '').trim(),
    password: String(fd.get('password') ?? ''),
  };
}

export async function register(_: FormState, fd: FormData): Promise<FormState> {
  const { username, password } = creds(fd);
  if (!/^[A-Za-z0-9_.-]{3,24}$/.test(username))
    return { error: 'Username: 3-24 characters (letters, numbers, _ . -)' };
  if (password.length < 6) return { error: 'Password must be at least 6 characters' };
  const exists = await q('SELECT 1 FROM prov_users WHERE lower(username)=lower($1)', [username]);
  if (exists.length) return { error: 'Username is already taken' };
  const [u] = await q<{ id: number }>(
    'INSERT INTO prov_users (username, password_hash, tokens) VALUES ($1,$2,$3) RETURNING id',
    [username, hashPassword(password), INITIAL_TOKENS]);
  await setSession(u.id);
  redirect('/markets');
}

export async function login(_: FormState, fd: FormData): Promise<FormState> {
  const { username, password } = creds(fd);
  const [u] = await q<{ id: number; password_hash: string }>(
    'SELECT id, password_hash FROM prov_users WHERE lower(username)=lower($1)', [username]);
  if (!u || !checkPassword(password, u.password_hash)) return { error: 'Wrong username or password' };
  await setSession(u.id);
  redirect('/markets');
}

export async function logout() {
  await clearSession();
  redirect('/');
}

export async function vote(_: FormState, fd: FormData): Promise<FormState> {
  const user = await requireUser();
  const outcomeId = Number(fd.get('outcome_id'));
  const side = fd.get('side') === 'no' ? 'no' : 'yes';
  const marketId = Number(fd.get('market_id'));
  try {
    const msg = await tx((c) => castVote(c, user.id, outcomeId, side));
    revalidatePath(`/market/${marketId}`);
    revalidatePath('/markets');
    return { ok: msg };
  } catch (e) {
    return { error: (e as Error).message };
  }
}

export type RollResult = { prize?: number; tokens?: number; error?: string };

/** One casino roll per account. The prize is drawn on the server. */
export async function roll(): Promise<RollResult> {
  const user = await requireUser();
  const prize = drawRollPrize();
  const [row] = await q<{ tokens: number }>(
    `UPDATE prov_users SET tokens = tokens + $1, rolled_at = now(), roll_result = $1
     WHERE id = $2 AND rolled_at IS NULL RETURNING tokens`, [prize, user.id]);
  if (!row) return { error: 'You have already used your roll.' };
  // No revalidatePath here: the wheel refreshes the page after the spin animation,
  // so the header balance does not reveal the prize while the wheel is still spinning.
  return { prize, tokens: row.tokens };
}

/** Count one showing of the casino popup on the home page. */
export async function markCasinoPopupShown() {
  const user = await requireUser();
  await q('UPDATE prov_users SET casino_popups = casino_popups + 1 WHERE id=$1 AND casino_popups < $2', [user.id, CASINO_POPUP_LIMIT]);
}
