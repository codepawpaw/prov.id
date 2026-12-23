import { CASINO_POPUP_LIMIT, listMarkets, ROLL_PRIZES } from '@/lib/market';
import { requireUser } from '@/lib/auth';
import CasinoPopup from '@/components/CasinoPopup';
import MarketCard from '@/components/MarketCard';
import PrizeBanner from '@/components/PrizeBanner';
import SideBanners from '@/components/SideBanners';

export default async function MarketsPage({ searchParams }: { searchParams: Promise<{ q?: string }> }) {
  const { q } = await searchParams;
  const [user, markets] = await Promise.all([requireUser(), listMarkets({ search: q })]);
  const showCasino = !user.rolled_at && user.casino_popups < CASINO_POPUP_LIMIT;

  return (
    <>
      <CasinoPopup eligible={showCasino} prizes={ROLL_PRIZES.map((p) => p.tokens)} tokens={user.tokens} />
      <PrizeBanner />
      <SideBanners />
      <div className="page-head">
        <h1>All markets</h1>
        <form className="search" action="/markets">
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="11" cy="11" r="7" /><path d="m20 20-3.5-3.5" /></svg>
          <input name="q" defaultValue={q} placeholder="Search markets" />
        </form>
      </div>
      {markets.length === 0 ? (
        <p className="muted empty">No markets found.</p>
      ) : (
        <div className="grid">{markets.map((m) => <MarketCard key={m.id} m={m} />)}</div>
      )}
    </>
  );
}
