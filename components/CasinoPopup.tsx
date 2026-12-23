'use client';
import { useEffect, useRef, useState } from 'react';
import Wheel from '@/app/(app)/casino/Wheel';
import { markCasinoPopupShown } from '@/app/actions';

/**
 * Casino popup on the home page. Shown while the user has not rolled yet,
 * at most CASINO_POPUP_LIMIT times (counted on the server).
 * `eligible` is only read on first mount, so the popup stays open (showing the
 * roll result) when the page refreshes after the spin.
 */
export default function CasinoPopup({ eligible, prizes, tokens }: { eligible: boolean; prizes: number[]; tokens: number }) {
  const [open, setOpen] = useState(eligible);
  const counted = useRef(false);

  useEffect(() => {
    if (!open || counted.current) return;
    counted.current = true;
    markCasinoPopupShown();
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') setOpen(false); };
    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', onKey);
    return () => { document.body.style.overflow = ''; window.removeEventListener('keydown', onKey); };
  }, [open]);

  if (!open) return null;
  return (
    <div className="casino-modal" role="dialog" aria-modal="true" aria-label="Casino" onClick={() => setOpen(false)}>
      <div className="casino-modal-panel" onClick={(e) => e.stopPropagation()}>
        <button className="casino-modal-close" onClick={() => setOpen(false)} aria-label="Close">✕</button>
        <div className="casino-head">
          <div className="pb-tag">🎰 BONUS TOKEN GRATIS 🎰</div>
          <h2 className="casino-title">PUTAR &amp; MENANGKAN TOKEN!</h2>
          <p className="casino-sub">Kamu punya <b>1x kesempatan roll</b>: menangkan sampai <b>12 token</b>. 1 vote = 2 token.</p>
        </div>
        <Wheel prizes={prizes} alreadyRolled={false} previous={null} tokens={tokens} onDone={() => setOpen(false)} />
        <button className="casino-modal-later" onClick={() => setOpen(false)}>Nanti saja</button>
      </div>
    </div>
  );
}
