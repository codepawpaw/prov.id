import Link from 'next/link';

export default function PrizeBanner({ cta = true }: { cta?: boolean }) {
  return (
    <div className="prize-banner" role="note">
      <span className="pb-sparkle s1">✦</span>
      <span className="pb-sparkle s2">✦</span>
      <span className="pb-sparkle s3">✦</span>
      <span className="pb-sparkle s4">✦</span>
      <div className="pb-trophy">🏆</div>
      <div className="pb-body">
        <div className="pb-tag">🔥 PROMO SPESIAL 🔥</div>
        <div className="pb-title">Pemenang mendapatkan hadiah dari admin!</div>
        <div className="pb-ticker">
          <div className="pb-ticker-track">
            {Array.from({ length: 2 }).map((_, i) => (
              <span key={i}>
                💰 Tebak dengan tepat &nbsp;•&nbsp; 🎁 Hadiah langsung dari admin &nbsp;•&nbsp; 🏅 Naik ke puncak leaderboard &nbsp;•&nbsp; 💎 Makin banyak menang, makin besar hadiahnya &nbsp;•&nbsp;&nbsp;
              </span>
            ))}
          </div>
        </div>
      </div>
      {cta && <Link href="/leaderboard" className="pb-cta">LIHAT PEMENANG</Link>}
      <div className="pb-coins">💰</div>
    </div>
  );
}
