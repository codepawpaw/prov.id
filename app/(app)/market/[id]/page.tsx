import Link from 'next/link';
import { notFound } from 'next/navigation';
import { requireUser } from '@/lib/auth';
import { q } from '@/lib/db';
import { getMarket, isMulti, isNew, isResolved, listMarkets, VOTE_COST } from '@/lib/market';
import { fmtDate, pct, timeAgo } from '@/lib/format';
import Chart, { COLORS, RANGES } from '@/components/Chart';
import Thumb from '@/components/Thumb';
import Avatar from '@/components/Avatar';
import VotePanel from './VotePanel';
import HolderSelect from './HolderSelect';

type SP = { o?: string; side?: string; range?: string; tab?: string; h?: string };
type VoteRow = { username: string; outcome_id: number; side: 'yes' | 'no'; label: string; created_at: string };

export default async function MarketPage({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<SP> }) {
  const user = await requireUser();
  const { id } = await params;
  const sp = await searchParams;
  const m = await getMarket(Number(id));
  if (!m) notFound();

  const multi = isMulti(m);
  const resolved = isResolved(m);
  const range = sp.range && sp.range in RANGES ? sp.range : 'ALL';
  const tab = sp.tab === 'activity' ? 'activity' : 'voters';
  const selected = m.outcomes.find((o) => o.id === Number(sp.o)) ?? m.outcomes[0];
  const side = multi ? 'yes' : sp.side === 'no' ? 'no' : 'yes';

  const link = (patch: Partial<SP>) => {
    const p = new URLSearchParams();
    for (const [k, v] of Object.entries({ ...sp, ...patch })) if (v) p.set(k, v);
    return `/market/${m.id}?${p.toString()}`;
  };

  const [votes, related] = await Promise.all([
    q<VoteRow>(
      `SELECT u.username, v.outcome_id, v.side, o.label, v.created_at
       FROM prov_votes v JOIN prov_users u ON u.id = v.user_id JOIN prov_outcomes o ON o.id = v.outcome_id
       WHERE v.market_id = $1 ORDER BY v.created_at DESC`, [m.id]),
    listMarkets(),
  ]);
  const myVote = votes.find((v) => v.username === user.username) ?? null;
  const correct = (v: VoteRow) => {
    const o = m.outcomes.find((x) => x.id === v.outcome_id);
    return o?.resolution ? o.resolution === v.side : null;
  };

  // Voter columns: per option (multi) or Yes / No (single question)
  const columns = multi
    ? m.outcomes.map((o) => ({ key: String(o.id), title: o.label, list: votes.filter((v) => v.outcome_id === o.id), cls: o.resolution === 'yes' ? 'yes' : '' }))
    : [
        { key: 'yes', title: 'Yes voters', list: votes.filter((v) => v.side === 'yes'), cls: 'yes' },
        { key: 'no', title: 'No voters', list: votes.filter((v) => v.side === 'no'), cls: 'no' },
      ];
  const holderSel = multi ? (m.outcomes.find((o) => o.id === Number(sp.h)) ?? null) : null;
  const shownColumns = multi && holderSel ? columns.filter((c) => c.key === String(holderSel.id)) : columns;

  return (
    <div className="detail">
      <section className="detail-main">
        <div className="detail-head">
          <Thumb src={m.image_url} icon={m.icon} size={64} />
          <div><h1>{m.title}</h1></div>
        </div>

        <div className="legend">
          {m.outcomes.map((o, i) => (
            <span key={o.id}><i style={{ background: COLORS[i % COLORS.length] }} />{multi ? o.label : 'Yes'} <b>{pct(o.price)}</b></span>
          ))}
        </div>

        <Chart outcomes={m.outcomes} range={range} createdAt={m.created_at} />

        <div className="meta-row">
          <div className="meta">
            {resolved ? <span className="badge-resolved">Resolved</span> : isNew(m) && <span className="badge-new">✦ NEW</span>}
            <span>{m.votes} {m.votes === 1 ? 'vote' : 'votes'}</span>
            {m.end_date && <span>⏱ {fmtDate(m.end_date)}</span>}
          </div>
          <div className="ranges">
            {Object.keys(RANGES).map((r) => (
              <Link key={r} href={link({ range: r })} className={r === range ? 'active' : ''} scroll={false}>{r}</Link>
            ))}
          </div>
        </div>

        <div className="outcomes">
          {multi ? m.outcomes.map((o) => {
            const mine = myVote?.outcome_id === o.id;
            return (
              <div className="outcome-row" key={o.id}>
                <div>
                  <div className="o-label">{o.label} {mine && <span className="pill yes">YOUR VOTE</span>}</div>
                  <div className="muted small">{o.yes_votes} {o.yes_votes === 1 ? 'vote' : 'votes'}</div>
                </div>
                <div className="o-pct">{pct(o.price)}</div>
                {o.resolution ? (
                  <div className={`resolved-tag ${o.resolution}`}>{o.resolution === 'yes' ? '🏆 Winner' : 'Lost'}</div>
                ) : resolved || myVote ? <div /> : (
                  <div className="o-btns">
                    <Link scroll={false} href={link({ o: String(o.id), side: 'yes' })}
                      className={`btn btn-yes md ${selected?.id === o.id ? 'solid' : ''}`}>Vote · {VOTE_COST} 🪙</Link>
                  </div>
                )}
              </div>
            );
          }) : selected && (
            <div className="outcome-row">
              <div>
                <div className="o-label">Yes {myVote && <span className={`pill ${myVote.side}`}>YOUR VOTE: {myVote.side.toUpperCase()}</span>}</div>
                <div className="muted small">{selected.yes_votes} yes · {selected.no_votes} no</div>
              </div>
              <div className="o-pct">{pct(selected.price)}</div>
              {selected.resolution ? (
                <div className={`resolved-tag ${selected.resolution}`}>Result: {selected.resolution.toUpperCase()}</div>
              ) : myVote ? <div /> : (
                <div className="o-btns">
                  <Link scroll={false} href={link({ side: 'yes' })} className={`btn btn-yes md ${side === 'yes' ? 'solid' : ''}`}>Vote Yes · {VOTE_COST} 🪙</Link>
                  <Link scroll={false} href={link({ side: 'no' })} className={`btn btn-no md ${side === 'no' ? 'solid' : ''}`}>Vote No · {VOTE_COST} 🪙</Link>
                </div>
              )}
            </div>
          )}
        </div>

        {m.description && (
          <div className="rules"><h3>Rules</h3><p className="muted">{m.description}</p></div>
        )}

        <div className="tabs-line" id="tabs">
          <Link scroll={false} href={link({ tab: 'voters' }) + '#tabs'} className={tab === 'voters' ? 'active' : ''}>Voters</Link>
          <Link scroll={false} href={link({ tab: 'activity' }) + '#tabs'} className={tab === 'activity' ? 'active' : ''}>Activity</Link>
        </div>

        {tab === 'voters' && (
          <>
            {multi && m.outcomes.length > 2 && (
              <HolderSelect outcomes={[{ id: 0, label: 'All options' }, ...m.outcomes.map((o) => ({ id: o.id, label: o.label }))]} value={holderSel?.id ?? 0} />
            )}
            <div className="holders" style={{ gridTemplateColumns: `repeat(${Math.min(shownColumns.length, 3)}, 1fr)` }}>
              {shownColumns.map((col) => (
                <div key={col.key}>
                  <div className="holders-head"><h3>{col.title}</h3><span>{col.list.length} VOTES</span></div>
                  {col.list.length === 0 && <p className="muted small pad">No votes yet.</p>}
                  {col.list.map((v) => (
                    <div className={`holder ${v.username === user.username ? 'me' : ''}`} key={v.username}>
                      <Avatar name={v.username} size={36} />
                      <span>{v.username}{v.username === user.username && <em> (you)</em>}</span>
                      <b className={col.cls}>{correct(v) === true ? '🏆' : correct(v) === false ? '✗' : `${VOTE_COST} 🪙`}</b>
                    </div>
                  ))}
                </div>
              ))}
            </div>
          </>
        )}

        {tab === 'activity' && (
          <div className="activity">
            {votes.length === 0 && <p className="muted">No activity yet.</p>}
            {votes.slice(0, 50).map((v) => (
              <div className="act" key={v.username}>
                <Avatar name={v.username} size={28} />
                <span>
                  <b>{v.username}</b> voted{' '}
                  <span className={multi ? 'yes' : v.side}>{multi ? v.label : v.side.toUpperCase()}</span>
                </span>
                <span className="muted small">{timeAgo(v.created_at)}</span>
              </div>
            ))}
          </div>
        )}
      </section>

      <aside className="detail-side">
        {selected && (
          <VotePanel
            key={`${selected.id}-${side}`}
            marketId={m.id}
            title={m.title}
            image={m.image_url}
            icon={m.icon}
            multi={multi}
            options={m.outcomes.map((o) => ({ id: o.id, label: o.label, price: o.price }))}
            initialOutcomeId={selected.id}
            initialSide={side}
            tokens={user.tokens}
            canRoll={!user.rolled_at}
            resolved={resolved}
            myVote={myVote ? { label: multi ? myVote.label : myVote.side.toUpperCase(), correct: correct(myVote) } : null}
          />
        )}
        <div className="related">
          {related.filter((r) => r.id !== m.id).slice(0, 5).map((r) => (
            <Link key={r.id} href={`/market/${r.id}`} className="related-item">
              <Thumb src={r.image_url} icon={r.icon} size={40} />
              <span>{r.title}</span>
              <b>{r.outcomes[0] ? pct(r.outcomes[0].price) : ''}</b>
            </Link>
          ))}
        </div>
      </aside>
    </div>
  );
}
