export default function Gauge({ p, label = 'chance' }: { p: number; label?: string }) {
  const r = 30, cx = 36, cy = 36;
  const start = Math.PI * 1.15, end = -Math.PI * 0.15; // arc from lower-left over the top to lower-right
  const pt = (a: number) => `${(cx + r * Math.cos(a)).toFixed(2)} ${(cy - r * Math.sin(a)).toFixed(2)}`;
  const angle = start - (start - end) * Math.max(0.02, Math.min(1, p));
  const color = p >= 0.5 ? '#3fb950' : p >= 0.2 ? '#e3b341' : '#f85149';
  return (
    <div className="gauge">
      <svg width="72" height="52" viewBox="0 0 72 52">
        <path d={`M ${pt(start)} A ${r} ${r} 0 1 1 ${pt(end)}`} stroke="#343a42" strokeWidth="5" fill="none" strokeLinecap="round" />
        <path d={`M ${pt(start)} A ${r} ${r} 0 ${start - angle > Math.PI ? 1 : 0} 1 ${pt(angle)}`}
          stroke={color} strokeWidth="5" fill="none" strokeLinecap="round" />
      </svg>
      <div className="gauge-text">
        <strong>{Math.round(p * 100)}%</strong>
        <span>{label}</span>
      </div>
    </div>
  );
}
