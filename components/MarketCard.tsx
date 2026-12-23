import Link from 'next/link';
import type { Market } from '@/lib/market';
import { isNew, isResolved } from '@/lib/market';
import { pct } from '@/lib/format';
import Thumb from './Thumb';
import Gauge from './Gauge';

export default function MarketCard({ m }: { m: Market }) {
  const href = `/market/${m.id}`;
  const binary = m.outcomes.length === 1;
  const o0 = m.outcomes[0];
  const resolved = isResolved(m);

  return (
    <article className="card market-card">
      <header className="mc-head">
        <Thumb src={m.image_url} icon={m.icon} size={40} />
        <Link href={href} className="mc-title stretched">{m.title}</Link>
        {binary && o0 && <Gauge p={o0.price} label="votes yes" />}
      </header>

      {binary && o0 ? (
        <div className="mc-binary">
          <Link className="btn btn-yes lg" href={`${href}?o=${o0.id}&side=yes`}>Yes</Link>
          <Link className="btn btn-no lg" href={`${href}?o=${o0.id}&side=no`}>No</Link>
        </div>
      ) : (
        <div className="mc-list">
          {m.outcomes.slice(0, 3).map((o) => (
            <div className="mc-row mc-row-vote" key={o.id}>
              <span className="mc-label">{o.label}</span>
              <span className="mc-pct">{o.resolution ? (o.resolution === 'yes' ? '🏆' : '✗') : pct(o.price)}</span>
              <Link className="btn btn-yes sm" href={`${href}?o=${o.id}&side=yes`}>Vote</Link>
            </div>
          ))}
          {m.outcomes.length > 3 && <span className="muted small">+{m.outcomes.length - 3} more</span>}
        </div>
      )}

      <footer className="mc-foot">
        {resolved ? <span className="badge-resolved">Resolved</span>
          : isNew(m) ? <span className="badge-new">✦ NEW</span> : null}
        <span>{m.votes} {m.votes === 1 ? 'vote' : 'votes'}</span>
      </footer>
    </article>
  );
}
