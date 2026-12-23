'use client';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';

export default function HolderSelect({ outcomes, value }: { outcomes: { id: number; label: string }[]; value?: number }) {
  const router = useRouter();
  const pathname = usePathname();
  const sp = useSearchParams();
  return (
    <select
      className="select"
      value={value}
      onChange={(e) => {
        const p = new URLSearchParams(sp.toString());
        p.set('h', e.target.value);
        p.set('tab', 'holders');
        router.push(`${pathname}?${p.toString()}`, { scroll: false });
      }}
    >
      {outcomes.map((o) => <option key={o.id} value={o.id}>{o.label}</option>)}
    </select>
  );
}
