import Link from 'next/link';
import { isAdmin } from '@/lib/auth';
import { q } from '@/lib/db';
import { isResolved, listMarkets, winners } from '@/lib/market';
import { fmtDate, pct } from '@/lib/format';
import AdminLogin from './AdminLogin';
import { adminLogout, createMarket, deleteMarket, deleteUser, deleteVote, resetRoll, updateUser } from './actions';
import Logo from '@/components/Logo';

export const dynamic = 'force-dynamic';

export default async function AdminPage() {
  if (!(await isAdmin())) return <AdminLogin />;
  const [markets, wins, users] = await Promise.all([
    listMarkets(),
    winners(500),
    q<{ id: number; username: string; tokens: number; created_at: string; rolled_at: string | null; roll_result: number | null; votes: number; correct: number }>(
      `SELECT u.id, u.username, u.tokens, u.created_at, u.rolled_at, u.roll_result,
         COUNT(v.id)::int AS votes,
         COUNT(v.id) FILTER (WHERE o.resolution IS NOT NULL AND o.resolution = v.side)::int AS correct
       FROM prov_users u
       LEFT JOIN prov_votes v ON v.user_id = u.id
       LEFT JOIN prov_outcomes o ON o.id = v.outcome_id
       GROUP BY u.id ORDER BY u.created_at DESC`),
  ]);

  return (
    <>
      <header className="topbar">
        <div className="container topbar-inner">
          <span><Logo /> <span className="badge-admin">ADMIN</span></span>
          <nav className="nav">
            <a href="#winners">Winners</a><a href="#markets">Markets</a><a href="#new">New market</a><a href="#users">Users</a>
          </nav>
          <form action={adminLogout}><button className="btn btn-ghost sm">Log out</button></form>
        </div>
      </header>
      <main className="container page admin">
        <section id="winners">
          <h2>Winners <span className="muted small">({wins.length} correct votes)</span></h2>
          <p className="muted small">Users who voted correctly on resolved markets. Hand out prizes from this list.</p>
          <table className="table">
            <thead><tr><th>User</th><th>Market</th><th>Vote</th><th>Voted at</th><th>Resolved</th><th /></tr></thead>
            <tbody>
              {wins.length === 0 && <tr><td colSpan={6} className="muted">No winners yet. Resolve a market to see who voted correctly.</td></tr>}
              {wins.map((w) => (
                <tr key={w.id}>
                  <td><b>{w.username}</b></td>
                  <td><Link href={`/admin/markets/${w.market_id}`}>{w.title}</Link></td>
                  <td><span className="pill yes">{w.outcome_count > 1 ? w.label : w.side.toUpperCase()}</span></td>
                  <td className="muted">{fmtDate(w.created_at)}</td>
                  <td className="muted">{fmtDate(w.resolved_at)}</td>
                  <td>
                    <form action={deleteVote}>
                      <input type="hidden" name="id" value={w.id} />
                      <button className="btn btn-danger xs" title="Delete this vote">Delete</button>
                    </form>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>

        <section id="markets">
          <h2>Markets <span className="muted small">({markets.length})</span></h2>
          <table className="table">
            <thead><tr><th>#</th><th>Title</th><th>Options</th><th>Votes</th><th>Ends</th><th>Status</th><th /></tr></thead>
            <tbody>
              {markets.length === 0 && <tr><td colSpan={7} className="muted">No markets yet.</td></tr>}
              {markets.map((m) => (
                <tr key={m.id}>
                  <td className="muted">{m.id}</td>
                  <td><Link href={`/admin/markets/${m.id}`}>{m.icon} {m.title}</Link></td>
                  <td className="small">{m.outcomes.length > 1
                    ? m.outcomes.map((o) => `${o.label} ${o.resolution === 'yes' ? '🏆' : o.resolution ? '✗' : pct(o.price)}`).join(', ')
                    : `Yes/No · Yes ${m.outcomes[0]?.resolution ? '→ ' + m.outcomes[0].resolution.toUpperCase() : pct(m.outcomes[0]?.price ?? 0.5)}`}</td>
                  <td>{m.votes}</td>
                  <td className="muted">{fmtDate(m.end_date)}</td>
                  <td>{isResolved(m) ? <span className="pill no">Resolved</span> : <span className="pill yes">Open</span>}</td>
                  <td>
                    <div className="actions">
                      <Link href={`/admin/markets/${m.id}`} className="btn btn-ghost xs">Edit</Link>
                      <form action={deleteMarket}>
                        <input type="hidden" name="id" value={m.id} />
                        <button className="btn btn-danger xs">Delete</button>
                      </form>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>

        <section id="new" className="card pad-lg">
          <h2>Insert new market</h2>
          <form action={createMarket} className="form grid-form">
            <label className="span2">Title<input name="title" required placeholder="Will X happen by...?" /></label>
            <label>Icon (emoji)<input name="icon" placeholder="🤖" /></label>
            <label>Image URL<input name="image_url" placeholder="https://…" /></label>
            <label>End date<input name="end_date" type="date" /></label>
            <label className="span2">Description / rules<textarea name="description" rows={2} /></label>
            <label className="span2">Options (one per line). Leave empty for a single Yes/No question; users then vote Yes or No.<textarea name="outcomes" rows={4} placeholder={'Tommy\nHendy\nJonathan'} /></label>
            <div className="span2"><button className="btn btn-primary">Create market</button></div>
          </form>
        </section>

        <section id="users">
          <h2>Users <span className="muted small">({users.length})</span></h2>
          <table className="table">
            <thead><tr><th>#</th><th>Username</th><th>Votes</th><th>Correct</th><th>Casino roll</th><th>Joined</th><th>Tokens</th><th /></tr></thead>
            <tbody>
              {users.map((u) => (
                <tr key={u.id}>
                  <td className="muted">{u.id}</td>
                  <td><b>{u.username}</b></td>
                  <td>{u.votes}</td>
                  <td>{u.correct}</td>
                  <td>
                    {u.rolled_at ? (
                      <form action={resetRoll} className="inline">
                        <input type="hidden" name="id" value={u.id} />
                        <span>+{u.roll_result} 🪙</span>
                        <button className="btn btn-ghost xs" title="Allow this user to roll again">Reset</button>
                      </form>
                    ) : <span className="muted">not used</span>}
                  </td>
                  <td className="muted">{fmtDate(u.created_at)}</td>
                  <td>
                    <form action={updateUser} className="inline">
                      <input type="hidden" name="id" value={u.id} />
                      <input name="tokens" type="number" min={0} step={1} defaultValue={u.tokens} className="input-xs" />
                      <button className="btn btn-ghost xs">Save</button>
                    </form>
                  </td>
                  <td>
                    <form action={deleteUser}>
                      <input type="hidden" name="id" value={u.id} />
                      <button className="btn btn-danger xs">Delete</button>
                    </form>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>
      </main>
    </>
  );
}
