export function fmtVol(n: number) {
  if (n >= 1e6) return `$${(n / 1e6).toFixed(n >= 1e7 ? 0 : 1).replace(/\.0$/, '')}M`;
  if (n >= 1e3) return `$${Math.round(n / 1e3)}K`;
  return `$${Math.round(n)}`;
}
export function fmtMoney(n: number, sign = false) {
  const s = Math.abs(n).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  if (!sign) return `${n < 0 ? '-' : ''}$${s}`;
  return `${n < 0 ? '-' : '+'}$${s}`;
}
export function fmtInt(n: number) {
  return Math.round(n).toLocaleString('en-US');
}
export const pct = (p: number) => `${p < 0.01 && p > 0 ? '<1' : Math.round(p * 100)}%`;
export const cents = (p: number) => `${Math.round(p * 1000) / 10}¢`;
export function fmtDate(d: string | Date | null) {
  if (!d) return '';
  return new Date(d).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric', timeZone: 'UTC' });
}
export function timeAgo(d: string | Date) {
  const s = (Date.now() - new Date(d).getTime()) / 1000;
  if (s < 60) return 'just now';
  if (s < 3600) return `${Math.floor(s / 60)}m ago`;
  if (s < 86400) return `${Math.floor(s / 3600)}h ago`;
  return `${Math.floor(s / 86400)}d ago`;
}
