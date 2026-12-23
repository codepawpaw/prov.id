import Link from 'next/link';
import { notFound } from 'next/navigation';
import { requireAdmin } from '@/lib/auth';
import { getMarket, isResolved } from '@/lib/market';
import { pct } from '@/lib/format';
import Logo from '@/components/Logo';
import { addOutcome, deleteMarket, deleteOutcome, resolve, unresolve, updateMarket, updateOutcome } from '../../actions';

export const dynamic = 'force-dynamic';

export default async function EditMarket({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ saved?: string }> }) {
  await requireAdmin();
  const { id } = await params;
  const { saved } = await searchParams;
  const m = await getMarket(Number(id));
  if (!m) notFound();
  const multi = m.outcomes.length > 1;
  const resolved = isResolved(m);

  return (
    <>
      <header className="topbar">
        <div className="container topbar-inner">
          <Link href="/admin"><Logo /> <span className="badge-admin">ADMIN</span></Link>
          <Link href="/admin" className="btn btn-ghost sm">← Back to dashboard</Link>
        </div>
      </header>
      <main className="container page admin">
        <section className="card pad-lg">
          <h2>Edit market #{m.id} {saved && <span className="success small">Saved ✓</span>}</h2>
          <form action={updateMarket} className="form grid-form">
            <input type="hidden" name="id" value={m.id} />
            <label className="span2">Title<input name="title" defaultValue={m.title} required /></label>
            <label>Icon (emoji)<input name="icon" defaultValue={m.icon ?? ''} /></label>
            <label>Image URL<input name="image_url" defaultValue={m.image_url ?? ''} /></label>
            <label>End date<input name="end_date" type="date" defaultValue={m.end_date ? new Date(m.end_date).toISOString().slice(0, 10) : ''} /></label>
            <label className="span2">Description / rules<textarea name="description" rows={3} defaultValue={m.description ?? ''} /></label>
            <div className="span2 row-gap">
              <button className="btn btn-primary">Save market</button>
              <Link href={`/market/${m.id}`} className="btn btn-ghost">View public page</Link>
            </div>
          </form>
        </section>

        <section>
          <h2>{multi ? 'Options' : 'Question'}</h2>
          <p className="muted small">
            {multi
              ? 'Users pick one option (2 tokens). Resolve by choosing the winning option; everyone who voted for it is a winner.'
              : 'Users vote Yes or No (2 tokens). Resolve with the real result; everyone who voted for it is a winner.'}
            {' '}Percentages are vote shares and update automatically.
          </p>
          <table className="table">
            <thead><tr><th>Label · order</th><th>Votes</th><th>Share</th><th>Resolve</th><th /></tr></thead>
            <tbody>
              {m.outcomes.map((o) => (
                <tr key={o.id}>
                  <td>
                    <form action={updateOutcome} className="inline">
                      <input type="hidden" name="id" value={o.id} />
                      <input type="hidden" name="market_id" value={m.id} />
                      <input name="label" defaultValue={o.label} />
                      <input name="sort_order" type="number" defaultValue={o.sort_order} className="input-xs" />
                      <button className="btn btn-ghost xs">Save</button>
                    </form>
                  </td>
                  <td>{multi ? o.yes_votes : `${o.yes_votes} yes · ${o.no_votes} no`}</td>
                  <td>{pct(o.price)}</td>
                  <td>
                    {o.resolution ? (
                      <span className={`pill ${o.resolution}`}>{multi ? (o.resolution === 'yes' ? '🏆 Winner' : 'Lost') : `Result: ${o.resolution.toUpperCase()}`}</span>
                    ) : resolved ? null : multi ? (
                      <form action={resolve}>
                        <input type="hidden" name="market_id" value={m.id} />
                        <input type="hidden" name="winner" value={o.id} />
                        <button className="btn btn-yes xs">🏆 Set as winner</button>
                      </form>
                    ) : (
                      <div className="actions">
                        {(['yes', 'no'] as const).map((r) => (
                          <form action={resolve} key={r}>
                            <input type="hidden" name="id" value={o.id} />
                            <input type="hidden" name="market_id" value={m.id} />
                            <input type="hidden" name="result" value={r} />
                            <button className={`btn xs ${r === 'yes' ? 'btn-yes' : 'btn-no'}`}>{r.toUpperCase()} wins</button>
                          </form>
                        ))}
                      </div>
                    )}
                  </td>
                  <td>
                    <form action={deleteOutcome}>
                      <input type="hidden" name="id" value={o.id} />
                      <input type="hidden" name="market_id" value={m.id} />
                      <button className="btn btn-danger xs">Delete</button>
                    </form>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          <div className="row-gap">
            {!resolved && (
              <form action={addOutcome} className="inline add-outcome">
                <input type="hidden" name="market_id" value={m.id} />
                <input name="label" placeholder="New option label" required />
                <button className="btn btn-primary xs">Insert option</button>
              </form>
            )}
            {resolved && (
              <form action={unresolve} className="add-outcome">
                <input type="hidden" name="market_id" value={m.id} />
                <button className="btn btn-ghost xs">↺ Undo resolution</button>
              </form>
            )}
          </div>
          {!multi && !resolved && <p className="muted small">Adding a second option turns this into a multi-option market (users pick one option).</p>}
        </section>

        <section>
          <form action={deleteMarket}>
            <input type="hidden" name="id" value={m.id} />
            <button className="btn btn-danger">Delete this market</button>
          </form>
        </section>
      </main>
    </>
  );
}
