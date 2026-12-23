'use client';
import { useActionState, useState } from 'react';
import Link from 'next/link';
import { vote } from '@/app/actions';
import Thumb from '@/components/Thumb';

const COST = 2;

type Props = {
  marketId: number; title: string; image: string | null; icon: string | null; multi: boolean;
  options: { id: number; label: string; price: number }[];
  initialOutcomeId: number; initialSide: 'yes' | 'no';
  tokens: number; canRoll: boolean; resolved: boolean;
  myVote: { label: string; correct: boolean | null } | null;
};

export default function VotePanel(p: Props) {
  const [outcomeId, setOutcomeId] = useState(p.initialOutcomeId);
  const [side, setSide] = useState<'yes' | 'no'>(p.initialSide);
  const [state, action, pending] = useActionState(vote, undefined);
  const pctOf = (x: number) => `${Math.round(x * 100)}%`;
  const single = p.options[0];
  const chosen = p.options.find((o) => o.id === outcomeId) ?? single;
  const done = !!p.myVote || !!state?.ok;

  return (
    <div className="card trade">
      <div className="trade-head">
        <Thumb src={p.image} icon={p.icon} size={44} />
        <div>
          <div className="muted small ellipsis">{p.title}</div>
          <div className="trade-sel">
            {p.multi ? chosen.label : <>Vote · <span className={side}>{side === 'yes' ? 'Yes' : 'No'}</span></>}
          </div>
        </div>
      </div>

      <div className="token-line">
        <span>Your tokens</span><b>🪙 {p.tokens}</b>
      </div>

      {p.myVote ? (
        <div className="voted">
          <div className="voted-title">✅ You voted</div>
          <div className="voted-choice">{p.myVote.label}</div>
          {p.myVote.correct === true && <div className="pos">🏆 Correct! You are a winner.</div>}
          {p.myVote.correct === false && <div className="neg">Not correct this time.</div>}
          {p.myVote.correct === null && <p className="muted small">One vote per market. Votes cannot be changed.</p>}
        </div>
      ) : p.resolved ? (
        <p className="muted pad">This market is resolved. Voting is closed.</p>
      ) : (
        <form action={action}>
          <input type="hidden" name="market_id" value={p.marketId} />
          <input type="hidden" name="outcome_id" value={p.multi ? chosen.id : single.id} />
          <input type="hidden" name="side" value={p.multi ? 'yes' : side} />

          {p.multi ? (
            <div className="vote-options">
              {p.options.map((o) => (
                <button type="button" key={o.id} disabled={done}
                  className={`vote-opt ${o.id === chosen.id ? 'on' : ''}`} onClick={() => setOutcomeId(o.id)}>
                  <span>{o.label}</span><b>{pctOf(o.price)}</b>
                </button>
              ))}
            </div>
          ) : (
            <div className="yn">
              <button type="button" disabled={done} className={`yn-yes ${side === 'yes' ? 'on' : ''}`} onClick={() => setSide('yes')}>Yes {pctOf(single.price)}</button>
              <button type="button" disabled={done} className={`yn-no ${side === 'no' ? 'on' : ''}`} onClick={() => setSide('no')}>No {pctOf(1 - single.price)}</button>
            </div>
          )}

          <div className="vote-cost">
            <span>Cost</span><b>{COST} 🪙</b>
          </div>
          <p className="muted small">You can vote for only <b>1 option</b> in this market. Votes are final.</p>

          {p.tokens < COST && !state?.ok ? (
            <div className="no-tokens">
              <p>Not enough tokens to vote.</p>
              {p.canRoll
                ? <Link href="/casino" className="pb-cta">🎰 ROLL CASINO FOR TOKENS</Link>
                : <p className="muted small">You have already used your casino roll.</p>}
            </div>
          ) : (
            <button className="btn btn-primary block" disabled={pending || done}>
              {pending ? 'Submitting…' : done ? 'Voted ✓' : `Vote (${COST} tokens)`}
            </button>
          )}
          {state?.error && <p className="error">{state.error}</p>}
          {state?.ok && <p className="success">{state.ok}</p>}
        </form>
      )}
    </div>
  );
}
