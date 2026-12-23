function Side({ pos }: { pos: 'left' | 'right' }) {
  return (
    <aside className={`side-banner ${pos}`} role="note">
      <span className="sb-sparkle a">✦</span>
      <span className="sb-sparkle b">✦</span>
      <span className="sb-sparkle c">✦</span>
      <div className="sb-hot">🔥 HOT 🔥</div>
      <div className="sb-icon">🏆</div>
      <div className="sb-winner">WINNER</div>
      <div className="sb-small">mendapatkan<br />minimal</div>
      <div className="sb-amount">
        <span>Rp</span>100<span className="sb-k">RIBU</span>
      </div>
      <div className="sb-cash">💰CASH💰</div>
      <div className="sb-money">💸</div>
      <div className="sb-foot">Hadiah langsung<br />dari admin!</div>
    </aside>
  );
}

/** Vertical promo banners pinned to the left of the page (wide screens),
 *  shown as a horizontal strip on smaller screens. */
export default function SideBanners() {
  return (
    <>
      <Side pos="left" />
      <div className="side-strip" role="note">
        🏆 <b>WINNER</b> mendapatkan minimal <b className="ss-amount">Rp100.000</b> <b>CASH</b> 💰
      </div>
    </>
  );
}
