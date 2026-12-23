import Link from 'next/link';
import { requireUser } from '@/lib/auth';
import { logout } from '../actions';
import Logo from '@/components/Logo';
import Avatar from '@/components/Avatar';

export const dynamic = 'force-dynamic';

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const user = await requireUser();
  return (
    <>
      <header className="topbar">
        <div className="container topbar-inner">
          <Link href="/markets"><Logo /></Link>
          <nav className="nav">
            <Link href="/markets">Markets</Link>
            <Link href="/casino" className="nav-casino">
              🎰 Casino{!user.rolled_at && <span className="nav-dot" aria-label="roll available" />}
            </Link>
            <Link href="/leaderboard">Leaderboard</Link>
          </nav>
          <div className="topbar-right">
            <div className="cash"><span className="muted">Tokens</span><strong>🪙 {user.tokens}</strong></div>
            <span className="user-chip"><Avatar name={user.username} size={26} /><span className="uname">{user.username}</span></span>
            <form action={logout}><button className="btn btn-ghost sm">Log out</button></form>
          </div>
        </div>
      </header>
      <main className="container page">{children}</main>
      <nav className="bottom-nav" aria-label="Main">
        <Link href="/markets"><span>📊</span>Markets</Link>
        <Link href="/casino" className="bn-casino"><span>🎰</span>Casino{!user.rolled_at && <i className="nav-dot" />}</Link>
        <Link href="/leaderboard"><span>🏆</span>Leaderboard</Link>
      </nav>
    </>
  );
}
