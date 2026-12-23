'use server';
import { redirect } from 'next/navigation';
import { revalidatePath } from 'next/cache';
import { q, tx } from '@/lib/db';
import { ADMIN_PASSWORD, ADMIN_USERNAME, checkPassword, clearAdmin, requireAdmin, setAdmin } from '@/lib/auth';
import { recomputeShares, resolveOutcome, resolveWinner } from '@/lib/market';

export type AdminState = { error?: string; ok?: string } | undefined;

export async function adminLogin(_: AdminState, fd: FormData): Promise<AdminState> {
  const username = String(fd.get('username') ?? '').trim();
  const password = String(fd.get('password') ?? '');
  let ok = username === ADMIN_USERNAME && password === ADMIN_PASSWORD;
  if (!ok) {
    // Admin accounts stored in the database (prov_admins)
    const [a] = await q<{ password_hash: string }>(
      'SELECT password_hash FROM prov_admins WHERE lower(username) = lower($1)', [username]);
    ok = !!a && checkPassword(password, a.password_hash);
  }
  if (!ok) return { error: 'Invalid admin credentials' };
  await setAdmin();
  redirect('/admin');
}
export async function adminLogout() {
  await clearAdmin();
  redirect('/admin');
}

const str = (fd: FormData, k: string) => String(fd.get(k) ?? '').trim();
const orNull = (s: string) => (s === '' ? null : s);

function marketFields(fd: FormData) {
  const title = str(fd, 'title');
  if (!title) throw new Error('Title is required');
  return [title, orNull(str(fd, 'image_url')), orNull(str(fd, 'icon')), orNull(str(fd, 'description')), orNull(str(fd, 'end_date'))];
}

export async function createMarket(fd: FormData) {
  await requireAdmin();
  const fields = marketFields(fd);
  const labels = str(fd, 'outcomes').split('\n').map((s) => s.trim()).filter(Boolean);
  const list = labels.length ? labels : ['Yes'];
  const start = list.length > 1 ? 1 / list.length : 0.5;
  const id = await tx(async (c) => {
    const { rows: [m] } = await c.query(
      `INSERT INTO prov_markets (title, image_url, icon, description, end_date) VALUES ($1,$2,$3,$4,$5) RETURNING id`, fields);
    for (let i = 0; i < list.length; i++) {
      const { rows: [o] } = await c.query(
        'INSERT INTO prov_outcomes (market_id, label, price, sort_order) VALUES ($1,$2,$3,$4) RETURNING id', [m.id, list[i], start, i]);
      await c.query('INSERT INTO prov_price_history (outcome_id, price) VALUES ($1,$2)', [o.id, start]);
    }
    return m.id;
  });
  revalidatePath('/markets');
  redirect(`/admin/markets/${id}`);
}

export async function updateMarket(fd: FormData) {
  await requireAdmin();
  const id = Number(fd.get('id'));
  await q(`UPDATE prov_markets SET title=$1, image_url=$2, icon=$3, description=$4, end_date=$5 WHERE id=$6`, [...marketFields(fd), id]);
  revalidatePath('/', 'layout');
  redirect(`/admin/markets/${id}?saved=1`);
}

export async function deleteMarket(fd: FormData) {
  await requireAdmin();
  await q('DELETE FROM prov_markets WHERE id=$1', [Number(fd.get('id'))]);
  revalidatePath('/', 'layout');
  redirect('/admin');
}

export async function addOutcome(fd: FormData) {
  await requireAdmin();
  const marketId = Number(fd.get('market_id'));
  const label = str(fd, 'label');
  if (label) {
    await tx(async (c) => {
      const { rows: [o] } = await c.query(
        `INSERT INTO prov_outcomes (market_id, label, price, sort_order)
         VALUES ($1,$2,0,(SELECT COALESCE(MAX(sort_order),0)+1 FROM prov_outcomes WHERE market_id=$1)) RETURNING id`,
        [marketId, label]);
      await c.query('INSERT INTO prov_price_history (outcome_id, price) VALUES ($1,0)', [o.id]);
      await recomputeShares(c, marketId);
    });
  }
  revalidatePath('/', 'layout');
  redirect(`/admin/markets/${marketId}`);
}

export async function updateOutcome(fd: FormData) {
  await requireAdmin();
  const marketId = Number(fd.get('market_id'));
  await q('UPDATE prov_outcomes SET label=COALESCE(NULLIF($1, \'\'), label), sort_order=$2 WHERE id=$3',
    [str(fd, 'label'), Number(fd.get('sort_order')) || 0, Number(fd.get('id'))]);
  revalidatePath('/', 'layout');
  redirect(`/admin/markets/${marketId}`);
}

export async function deleteOutcome(fd: FormData) {
  await requireAdmin();
  const marketId = Number(fd.get('market_id'));
  await tx(async (c) => {
    await c.query('DELETE FROM prov_outcomes WHERE id=$1', [Number(fd.get('id'))]);
    await recomputeShares(c, marketId);
  });
  revalidatePath('/', 'layout');
  redirect(`/admin/markets/${marketId}`);
}

/** Single question: result yes/no. Multi-option: `winner` = winning option id. */
export async function resolve(fd: FormData) {
  await requireAdmin();
  const marketId = Number(fd.get('market_id'));
  const winner = Number(fd.get('winner'));
  await tx((c) => winner
    ? resolveWinner(c, marketId, winner)
    : resolveOutcome(c, Number(fd.get('id')), fd.get('result') === 'no' ? 'no' : 'yes'));
  revalidatePath('/', 'layout');
  redirect(`/admin/markets/${marketId}`);
}

/** Undo a resolution so the market can be resolved again. */
export async function unresolve(fd: FormData) {
  await requireAdmin();
  const marketId = Number(fd.get('market_id'));
  await tx(async (c) => {
    await c.query('UPDATE prov_outcomes SET resolution=NULL, resolved_at=NULL WHERE market_id=$1', [marketId]);
    await recomputeShares(c, marketId);
  });
  revalidatePath('/', 'layout');
  redirect(`/admin/markets/${marketId}`);
}

export async function updateUser(fd: FormData) {
  await requireAdmin();
  await q('UPDATE prov_users SET tokens=$1 WHERE id=$2', [Math.max(0, Math.floor(Number(fd.get('tokens')) || 0)), Number(fd.get('id'))]);
  revalidatePath('/', 'layout');
  redirect('/admin#users');
}

export async function resetRoll(fd: FormData) {
  await requireAdmin();
  await q('UPDATE prov_users SET rolled_at=NULL, roll_result=NULL WHERE id=$1', [Number(fd.get('id'))]);
  revalidatePath('/', 'layout');
  redirect('/admin#users');
}

export async function deleteUser(fd: FormData) {
  await requireAdmin();
  const affected = await q<{ market_id: number }>('SELECT DISTINCT market_id FROM prov_votes WHERE user_id=$1', [Number(fd.get('id'))]);
  await tx(async (c) => {
    await c.query('DELETE FROM prov_users WHERE id=$1', [Number(fd.get('id'))]);
    for (const a of affected) await recomputeShares(c, a.market_id);
  });
  revalidatePath('/', 'layout');
  redirect('/admin#users');
}

/** Delete a vote (no token refund). Used from the winners list. */
export async function deleteVote(fd: FormData) {
  await requireAdmin();
  await tx(async (c) => {
    const { rows: [v] } = await c.query('DELETE FROM prov_votes WHERE id=$1 RETURNING market_id', [Number(fd.get('id'))]);
    if (v) await recomputeShares(c, v.market_id);
  });
  revalidatePath('/', 'layout');
  redirect('/admin#winners');
}
