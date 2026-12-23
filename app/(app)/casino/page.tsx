import Link from 'next/link';
import { requireUser } from '@/lib/auth';
import { ROLL_PRIZES, VOTE_COST } from '@/lib/market';
import Wheel from './Wheel';

export default async function CasinoPage() {
  const user = await requireUser();
  return (
    <div className="casino">
      <div className="casino-head">
        <div className="pb-tag">🎰 PROV.ID CASINO 🎰</div>
        <h1 className="casino-title">PUTAR &amp; MENANGKAN TOKEN!</h1>
        <p className="casino-sub">
          Setiap akun punya <b>1x kesempatan roll</b>. Token hasil roll dipakai untuk vote: <b>1 vote = {VOTE_COST} token</b>.
        </p>
      </div>

      <div className="casino-body">
        <Wheel
          prizes={ROLL_PRIZES.map((p) => p.tokens)}
          alreadyRolled={!!user.rolled_at}
          previous={user.roll_result}
          tokens={user.tokens}
        />

        <aside className="card casino-side">
          <h3>Hadiah &amp; peluang</h3>
          <table className="odds">
            <tbody>
              {ROLL_PRIZES.map((p) => (
                <tr key={p.tokens}>
                  <td>🪙 <b>{p.tokens}</b> token</td>
                  <td className="odds-bar"><span style={{ width: `${p.weight * 2.5}%` }} /></td>
                  <td className="muted">{p.weight}%</td>
                </tr>
              ))}
            </tbody>
          </table>
          <div className="casino-rules">
            <h3>Aturan</h3>
            <ul>
              <li>Akun baru mendapat <b>10 token</b>.</li>
              <li>Roll casino hanya <b>1x per akun</b>.</li>
              <li>1 vote menghabiskan <b>{VOTE_COST} token</b>.</li>
              <li>Di setiap market kamu hanya bisa vote <b>1 pilihan</b>, dan vote tidak bisa diubah.</li>
              <li>Vote yang benar masuk <Link href="/leaderboard">leaderboard</Link>. Pemenang mendapat hadiah dari admin!</li>
            </ul>
          </div>
        </aside>
      </div>
    </div>
  );
}
