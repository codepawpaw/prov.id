import crypto from 'crypto';
import type { PoolClient } from 'pg';
import { q } from './db';

/** Tokens every newly registered user starts with. */
export const INITIAL_TOKENS = Number(process.env.INITIAL_TOKENS) > 0 ? Math.floor(Number(process.env.INITIAL_TOKENS)) : 10;
/** Max number of times the casino popup is shown on the home page. */
export const CASINO_POPUP_LIMIT = 2;
/** Cost of one vote. */
export const VOTE_COST = 2;
/** Casino roll prizes (tokens) and their weights (percent). One roll per account. */
export const ROLL_PRIZES = [
  { tokens: 2, weight: 35 },
  { tokens: 4, weight: 30 },
  { tokens: 6, weight: 20 },
  { tokens: 10, weight: 10 },
  { tokens: 12, weight: 5 },
] as const;

export function drawRollPrize(): number {
  const total = ROLL_PRIZES.reduce((s, p) => s + p.weight, 0);
  let r = crypto.randomInt(total);
  for (const p of ROLL_PRIZES) {
    if (r < p.weight) return p.tokens;
    r -= p.weight;
  }
  return ROLL_PRIZES[0].tokens;
}

export type Outcome = {
  id: number; market_id: number; label: string; price: number; sort_order: number;
  resolution: 'yes' | 'no' | null; yes_votes: number; no_votes: number;
};
export type Market = {
  id: number; title: string; image_url: string | null; icon: string | null;
  description: string | null; end_date: string | null; created_at: string; votes: number;
  outcomes: Outcome[];
};

const OUTCOME_SQL = `
  SELECT o.*, COALESCE(v.yes_votes, 0)::int AS yes_votes, COALESCE(v.no_votes, 0)::int AS no_votes
  FROM prov_outcomes o
  LEFT JOIN (
    SELECT outcome_id, COUNT(*) FILTER (WHERE side = 'yes') AS yes_votes, COUNT(*) FILTER (WHERE side = 'no') AS no_votes
    FROM prov_votes GROUP BY outcome_id
  ) v ON v.outcome_id = o.id`;

function attach(markets: Omit<Market, 'outcomes' | 'votes'>[], outcomes: Outcome[]): Market[] {
  return markets.map((m) => {
    const os = outcomes.filter((o) => o.market_id === m.id)
      .sort((a, b) => a.sort_order - b.sort_order || a.id - b.id);
    return { ...m, outcomes: os, votes: os.reduce((s, o) => s + o.yes_votes + o.no_votes, 0) };
  });
}

export async function listMarkets(opts: { search?: string } = {}) {
  const params: unknown[] = [];
  const where: string[] = [];
  if (opts.search) { params.push(`%${opts.search}%`); where.push(`title ILIKE $${params.length}`); }
  const ms = await q(`SELECT * FROM prov_markets ${where.length ? 'WHERE ' + where.join(' AND ') : ''}`, params);
  if (!ms.length) return [];
  const os = await q<Outcome>(`${OUTCOME_SQL} WHERE o.market_id = ANY($1)`, [ms.map((m) => m.id)]);
  return attach(ms, os).sort((a, b) => b.votes - a.votes || +new Date(b.created_at) - +new Date(a.created_at));
}

export async function getMarket(id: number): Promise<Market | null> {
  const [m] = await q('SELECT * FROM prov_markets WHERE id=$1', [id]);
  if (!m) return null;
  const os = await q<Outcome>(`${OUTCOME_SQL} WHERE o.market_id = $1`, [id]);
  return attach([m], os)[0];
}

export const isMulti = (m: Market) => m.outcomes.length > 1;
export const isResolved = (m: Market) => m.outcomes.some((o) => o.resolution);
export const isNew = (m: Market) => Date.now() - new Date(m.created_at).getTime() < 7 * 86400000;

export async function setPrice(c: PoolClient, outcomeId: number, price: number) {
  await c.query('UPDATE prov_outcomes SET price=$1 WHERE id=$2', [price, outcomeId]);
  await c.query('INSERT INTO prov_price_history (outcome_id, price) VALUES ($1,$2)', [outcomeId, price]);
}

/**
 * Recompute vote-share percentages for every unresolved outcome of a market.
 * Multi-option: share of all votes in the market. Single question: share of Yes votes.
 */
export async function recomputeShares(c: PoolClient, marketId: number) {
  const { rows } = await c.query(
    `SELECT o.id, o.price, o.resolution,
       (SELECT COUNT(*) FROM prov_votes v WHERE v.outcome_id = o.id AND v.side = 'yes')::int AS yes,
       (SELECT COUNT(*) FROM prov_votes v WHERE v.outcome_id = o.id AND v.side = 'no')::int AS no
     FROM prov_outcomes o WHERE o.market_id = $1`, [marketId]);
  const multi = rows.length > 1;
  const total = rows.reduce((s, r) => s + r.yes + r.no, 0);
  for (const r of rows) {
    if (r.resolution) continue;
    const p = multi
      ? (total ? r.yes / total : 1 / rows.length)
      : (r.yes + r.no ? r.yes / (r.yes + r.no) : 0.5);
    if (Math.abs(p - r.price) > 0.00001) await setPrice(c, r.id, p);
  }
}

/** Cast the user's single vote in a market. Costs VOTE_COST tokens. */
export async function castVote(c: PoolClient, userId: number, outcomeId: number, side: 'yes' | 'no') {
  const { rows: [o] } = await c.query('SELECT * FROM prov_outcomes WHERE id=$1', [outcomeId]);
  if (!o) throw new Error('Option not found');
  const { rows: siblings } = await c.query(
    'SELECT id, resolution FROM prov_outcomes WHERE market_id=$1 FOR UPDATE', [o.market_id]);
  if (siblings.some((s) => s.resolution)) throw new Error('Voting for this market is closed');
  const multi = siblings.length > 1;
  if (multi) side = 'yes';

  const { rows: [u] } = await c.query('SELECT tokens FROM prov_users WHERE id=$1 FOR UPDATE', [userId]);
  const { rows: existing } = await c.query('SELECT 1 FROM prov_votes WHERE user_id=$1 AND market_id=$2', [userId, o.market_id]);
  if (existing.length) throw new Error('You have already voted in this market');
  if (u.tokens < VOTE_COST) throw new Error(`Not enough tokens. A vote costs ${VOTE_COST} tokens.`);

  await c.query('UPDATE prov_users SET tokens = tokens - $1 WHERE id=$2', [VOTE_COST, userId]);
  await c.query(
    'INSERT INTO prov_votes (user_id, market_id, outcome_id, side, tokens) VALUES ($1,$2,$3,$4,$5)',
    [userId, o.market_id, outcomeId, side, VOTE_COST]);
  await recomputeShares(c, o.market_id);
  return multi ? `Vote recorded: ${o.label}` : `Vote recorded: ${side.toUpperCase()}`;
}

/** Resolve one outcome (single-question market) yes/no. */
export async function resolveOutcome(c: PoolClient, outcomeId: number, result: 'yes' | 'no') {
  const { rows: [o] } = await c.query('SELECT * FROM prov_outcomes WHERE id=$1 FOR UPDATE', [outcomeId]);
  if (!o) throw new Error('Option not found');
  if (o.resolution) throw new Error('Already resolved');
  await c.query('UPDATE prov_outcomes SET resolution=$1, resolved_at=now() WHERE id=$2', [result, outcomeId]);
  await setPrice(c, outcomeId, result === 'yes' ? 1 : 0);
}

/** Resolve a multi-option market: the chosen option wins, all others lose. */
export async function resolveWinner(c: PoolClient, marketId: number, winnerId: number) {
  const { rows } = await c.query('SELECT id, resolution FROM prov_outcomes WHERE market_id=$1 FOR UPDATE', [marketId]);
  if (rows.some((r) => r.resolution)) throw new Error('Already resolved');
  for (const r of rows) {
    const res = r.id === winnerId ? 'yes' : 'no';
    await c.query('UPDATE prov_outcomes SET resolution=$1, resolved_at=now() WHERE id=$2', [res, r.id]);
    await setPrice(c, r.id, res === 'yes' ? 1 : 0);
  }
}

/** Leaderboard: ranked by number of correct votes. */
export async function leaderboard(sort: 'correct' | 'votes', search?: string) {
  return q<{ id: number; username: string; correct: number; votes: number; decided: number }>(`
    SELECT u.id, u.username,
      COUNT(*) FILTER (WHERE o.resolution IS NOT NULL AND o.resolution = v.side)::int AS correct,
      COUNT(*) FILTER (WHERE o.resolution IS NOT NULL)::int AS decided,
      COUNT(*)::int AS votes
    FROM prov_votes v
    JOIN prov_users u ON u.id = v.user_id
    JOIN prov_outcomes o ON o.id = v.outcome_id
    WHERE ($1::text IS NULL OR u.username ILIKE $1)
    GROUP BY u.id
    ORDER BY ${sort === 'votes' ? 'votes DESC, correct DESC' : 'correct DESC, votes DESC'}, u.username
    LIMIT 100`, [search ? `%${search}%` : null]);
}

/** Correct votes on resolved markets = winners. */
export async function winners(limit = 500) {
  return q<{
    id: number; username: string; market_id: number; title: string; label: string; side: string;
    created_at: string; resolved_at: string; outcome_count: number;
  }>(`
    SELECT v.id, u.username, m.id AS market_id, m.title, o.label, v.side, v.created_at, o.resolved_at,
      (SELECT COUNT(*) FROM prov_outcomes x WHERE x.market_id = m.id)::int AS outcome_count
    FROM prov_votes v
    JOIN prov_users u ON u.id = v.user_id
    JOIN prov_outcomes o ON o.id = v.outcome_id
    JOIN prov_markets m ON m.id = v.market_id
    WHERE o.resolution IS NOT NULL AND o.resolution = v.side
    ORDER BY o.resolved_at DESC, v.created_at
    LIMIT $1`, [limit]);
}
