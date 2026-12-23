'use client';
import { useActionState } from 'react';
import { adminLogin } from './actions';
import Logo from '@/components/Logo';

export default function AdminLogin() {
  const [state, action, pending] = useActionState(adminLogin, undefined);
  return (
    <main className="auth-page single">
      <div className="card auth-card">
        <Logo />
        <h2>Admin panel</h2>
        <form action={action} className="form">
          <label>Username<input name="username" required autoFocus /></label>
          <label>Password<input name="password" type="password" required /></label>
          {state?.error && <p className="error">{state.error}</p>}
          <button className="btn btn-primary" disabled={pending}>{pending ? 'Checking…' : 'Enter admin'}</button>
        </form>
      </div>
    </main>
  );
}
