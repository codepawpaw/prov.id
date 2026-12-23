import Link from 'next/link';
import { leaderboard, winners } from '@/lib/market';
import Avatar from '@/components/Avatar';
import { requireUser } from '@/lib/auth';

export default async function LeaderboardPage({ searchParams }: { searchParams: Promise<{ s?: string; q?: string }> }) {
  const me = await requireUser();
  const sp = await searchParams;
  const sort = sp.s === 'votes' ? 'votes' : 'correct';
  const [rows, wins] = await Promise.all([leaderboard(sort, sp.q), winners(10)]);
  const href = (patch: Record<string, string>) => {
    const p = new URLSearchParams({ s: sort, ...(sp.q ? { q: sp.q } : {}), ...patch });
    return `/leaderboard?${p}`;
  };

  return (
    <div className="lb">
      <section>
        <h1 className="lb-title">Leaderboard</h1>
        <div className="lb-table">
          <div className="lb-row lb-header">
            <form action="/leaderboard" className="lb-search">
              <input type="hidden" name="s" value={sort} />
              <input name="q" defaultValue={sp.q} placeholder="🔍  Search by name" />
            </form>
            <Link href={href({ s: 'correct' })} className={sort === 'correct' ? 'active' : ''}>Correct votes</Link>
            <Link href={href({ s: 'votes' })} className={sort === 'votes' ? 'active' : ''}>Total votes</Link>
          </div>
          {rows.length === 0 && <p className="muted pad">No votes yet.</p>}
          {rows.map((r, i) => (
            <div className={`lb-row ${r.id === me.id ? 'me' : ''}`} key={r.id}>
              <div className="lb-user">
                <span className="rank">{i + 1}</span>
                <span className="medal-wrap">
                  <Avatar name={r.username} size={52} />
                  {i < 3 && <span className={`medal m${i + 1}`} />}
                </span>
                <span className="lb-name">{r.username}{r.id === me.id && <em className="muted"> (you)</em>}</span>
              </div>
              <span className="pnl">🏆 {r.correct}<span className="muted small"> / {r.decided}</span></span>
              <span className="muted">{r.votes}</span>
            </div>
          ))}
        </div>
      </section>

      <aside className="card wins">
        <h2>Latest winners</h2>
        {wins.length === 0 && <p className="muted">No resolved markets yet.</p>}
        {wins.map((w, i) => (
          <Link href={`/market/${w.market_id}`} className="win" key={w.id}>
            <span className="muted">{i + 1}</span>
            <Avatar name={w.username} size={44} />
            <div className="win-body">
              <div className="ellipsis"><b>{w.username}</b> <span className="muted">| {w.title}</span></div>
              <div className="pos">🏆 {w.outcome_count > 1 ? w.label : w.side.toUpperCase()}</div>
            </div>
          </Link>
        ))}
      </aside>
    </div>
  );
}
