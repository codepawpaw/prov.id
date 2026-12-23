'use client';
import { useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { roll } from '@/app/actions';

const COLORS = ['#b3141b', '#e0a400', '#7a0d0d', '#ff8a00', '#5b0f7a'];
const SPIN_MS = 5500;

export default function Wheel({ prizes, alreadyRolled, previous, tokens, onDone }: {
  prizes: number[]; alreadyRolled: boolean; previous: number | null; tokens: number;
  /** When set (popup), the result CTA closes the popup instead of navigating. */
  onDone?: () => void;
}) {
  const router = useRouter();
  const n = prizes.length;
  const seg = 360 / n;
  const angleFor = (prize: number, turns: number) => {
    const i = Math.max(0, prizes.indexOf(prize));
    return turns * 360 + (360 - (i * seg + seg / 2));
  };

  const [rotation, setRotation] = useState(alreadyRolled && previous ? angleFor(previous, 0) : 0);
  const [spinning, setSpinning] = useState(false);
  const [result, setResult] = useState<{ prize: number; tokens: number } | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [, startTransition] = useTransition();
  const used = alreadyRolled || !!result || spinning;

  async function onRoll() {
    if (used) return;
    setError(null);
    setSpinning(true);
    const res = await roll();
    if (!res.prize) {
      setSpinning(false);
      setError(res.error ?? 'Something went wrong');
      return;
    }
    const jitter = (Math.random() - 0.5) * seg * 0.6;
    setRotation(angleFor(res.prize, 8) + jitter);
    setTimeout(() => {
      setSpinning(false);
      setResult({ prize: res.prize!, tokens: res.tokens! });
      startTransition(() => router.refresh());
    }, SPIN_MS);
  }

  const r = 150, cx = 160, cy = 160;
  const pt = (deg: number, rad = r) => {
    const a = ((deg - 90) * Math.PI) / 180;
    return [cx + rad * Math.cos(a), cy + rad * Math.sin(a)];
  };

  return (
    <div className="wheel-wrap">
      <div className="wheel-stage">
        <div className="wheel-pointer" />
        <div className="wheel-lights">
          {Array.from({ length: 20 }).map((_, i) => (
            <span key={i} style={{ transform: `rotate(${i * 18}deg) translateY(calc(-1 * var(--lr, 178px)))` }} className={i % 2 ? 'odd' : ''} />
          ))}
        </div>
        <svg
          className="wheel"
          viewBox="0 0 320 320"
          style={{ transform: `rotate(${rotation}deg)`, transition: spinning ? `transform ${SPIN_MS}ms cubic-bezier(.12,.67,.1,1)` : 'none' }}
        >
          {prizes.map((p, i) => {
            const [x1, y1] = pt(i * seg);
            const [x2, y2] = pt((i + 1) * seg);
            const [tx, ty] = pt(i * seg + seg / 2, r * 0.64);
            return (
              <g key={p}>
                <path d={`M${cx},${cy} L${x1},${y1} A${r},${r} 0 0 1 ${x2},${y2} Z`} fill={COLORS[i % COLORS.length]} stroke="#ffd54a" strokeWidth="3" />
                <g transform={`translate(${tx} ${ty}) rotate(${i * seg + seg / 2})`}>
                  <text textAnchor="middle" className="wheel-num" y="4">{p}</text>
                  <text textAnchor="middle" className="wheel-lbl" y="24">TOKEN</text>
                </g>
              </g>
            );
          })}
          <circle cx={cx} cy={cy} r="34" fill="url(#hub)" stroke="#fff3b0" strokeWidth="4" />
          <text x={cx} y={cy + 8} textAnchor="middle" className="wheel-hub">🪙</text>
          <defs>
            <radialGradient id="hub"><stop offset="0" stopColor="#fff3b0" /><stop offset="1" stopColor="#e08e00" /></radialGradient>
          </defs>
        </svg>
      </div>

      <button className="roll-btn" onClick={onRoll} disabled={used}>
        {spinning ? 'MEMUTAR…' : used ? 'ROLL SUDAH DIPAKAI' : '🎰 ROLL SEKARANG!'}
      </button>
      {error && <p className="error center">{error}</p>}

      {!result && alreadyRolled && previous != null && (
        <p className="roll-note">Kamu sudah roll dan mendapat <b>{previous} token</b>. Saldo sekarang: <b>🪙 {tokens}</b></p>
      )}

      {result && (
        <div className="roll-result" role="dialog" aria-live="polite">
          <div className="confetti">{Array.from({ length: 24 }).map((_, i) => <i key={i} style={{ left: `${(i * 37) % 100}%`, animationDelay: `${(i % 6) * 0.15}s` }} />)}</div>
          <div className="rr-title">🎉 SELAMAT! 🎉</div>
          <div className="rr-prize">+{result.prize} TOKEN</div>
          <div className="rr-sub">Saldo kamu sekarang <b>🪙 {result.tokens}</b> token: cukup untuk <b>{Math.floor(result.tokens / 2)} vote</b>.</div>
          {onDone
            ? <button type="button" className="pb-cta" onClick={onDone}>VOTE SEKARANG</button>
            : <Link href="/markets" className="pb-cta">VOTE SEKARANG</Link>}
        </div>
      )}
    </div>
  );
}
