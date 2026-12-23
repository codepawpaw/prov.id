import { redirect } from 'next/navigation';
import { getUser } from '@/lib/auth';
import AuthForm from './AuthForm';
import Logo from "@/components/Logo";
import { INITIAL_TOKENS, VOTE_COST } from "@/lib/market";
import PrizeBanner from "@/components/PrizeBanner";
import SideBanners from "@/components/SideBanners";

export const dynamic = 'force-dynamic';

export default async function Home() {
  if (await getUser()) redirect('/markets');
  return (
    <main className="auth-page">
      <PrizeBanner cta={false} />
      <SideBanners />
      <div className="auth-hero">
        <Logo />
        <h1>Predict the future.<br />Vote on what happens next.</h1>
        <p className="muted">Vote on real-world events. Every new account gets 🪙 {INITIAL_TOKENS} tokens. 1 vote = {VOTE_COST} tokens. Roll the casino once for up to 12 extra tokens!</p>
      </div>
      <AuthForm />
    </main>
  );
}
