import { q } from '@/lib/db';
import type { Outcome } from '@/lib/market';

export const COLORS = ['#4c8dff', '#f2c94c', '#7ec4ff', '#3fb950', '#c084fc', '#f97316', '#f85149', '#22d3ee'];
export const RANGES: Record<string, number> = { '1H': 1, '6H': 6, '1D': 24, '1W': 168, '1M': 720, ALL: 0 };

type Pt = { t: number; p: number };

export default async function Chart({ outcomes, range, createdAt }: { outcomes: Outcome[]; range: string; createdAt: string }) {
  const hours = RANGES[range] ?? 0;
  const now = Date.now();
  const start = hours ? now - hours * 3600_000 : new Date(createdAt).getTime();
  const ids = outcomes.map((o) => o.id);
  if (!ids.length) return null;

  const rows = await q<{ outcome_id: number; price: number; recorded_at: string }>(
    `SELECT outcome_id, price, recorded_at FROM prov_price_history
     WHERE outcome_id = ANY($1) AND recorded_at >= $2 ORDER BY recorded_at`, [ids, new Date(start)]);
  const before = await q<{ outcome_id: number; price: number }>(
    `SELECT DISTINCT ON (outcome_id) outcome_id, price FROM prov_price_history
     WHERE outcome_id = ANY($1) AND recorded_at < $2 ORDER BY outcome_id, recorded_at DESC`, [ids, new Date(start)]);

  const series = outcomes.map((o) => {
    const pts: Pt[] = [];
    const b = before.find((x) => x.outcome_id === o.id);
    if (b) pts.push({ t: start, p: b.price });
    for (const r of rows) if (r.outcome_id === o.id) pts.push({ t: new Date(r.recorded_at).getTime(), p: r.price });
    pts.push({ t: now, p: o.price });
    return pts;
  });
  const t0 = Math.min(start, ...series.map((s) => s[0]?.t ?? now));

  const W = 800, H = 300, PL = 0, PR = 64, PT = 12, PB = 28;
  const maxP = Math.max(...series.flat().map((x) => x.p), 0.1);
  const yMax = Math.min(1, Math.max(0.2, Math.ceil((maxP + 0.03) / 0.2) * 0.2)); // ticks on 5% steps
  const ticks = [0, 1, 2, 3, 4].map((i) => (yMax * i) / 4);
  const x = (t: number) => PL + ((t - t0) / Math.max(1, now - t0)) * (W - PL - PR);
  const y = (p: number) => PT + (1 - p / yMax) * (H - PT - PB);

  const path = (pts: Pt[]) => pts.map((pt, i) => {
    const X = x(pt.t).toFixed(1), Y = y(pt.p).toFixed(1);
    if (i === 0) return `M${X},${Y}`;
    return `H${X}V${Y}`; // step line
  }).join('');

  const span = now - t0;
  const xLabels = [0.1, 0.35, 0.6, 0.85].map((f) => {
    const t = t0 + span * f;
    const d = new Date(t);
    const label = span <= 2 * 86400_000
      ? d.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' })
      : d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
    return { X: x(t), label };
  });

  return (
    <svg className="chart" viewBox={`0 0 ${W} ${H}`} role="img" aria-label="Price history">
      {ticks.map((tk) => (
        <g key={tk}>
          <line x1={PL} x2={W - PR} y1={y(tk)} y2={y(tk)} className="grid" />
          <text x={W - 2} y={y(tk) + 4} className="axis" textAnchor="end">{Math.round(tk * 100)}%</text>
        </g>
      ))}
      {xLabels.map((l) => <text key={l.label + l.X} x={l.X} y={H - 6} className="axis" textAnchor="middle">{l.label}</text>)}
      {series.map((pts, i) => (
        <g key={i}>
          <path d={path(pts)} fill="none" stroke={COLORS[i % COLORS.length]} strokeWidth="2" />
          <circle cx={x(now)} cy={y(pts[pts.length - 1].p)} r="5" fill={COLORS[i % COLORS.length]} stroke="#0f1216" strokeWidth="2" />
        </g>
      ))}
    </svg>
  );
}
