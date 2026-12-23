'use client';
import { useActionState, useState } from 'react';
import { login, register } from './actions';

export default function AuthForm() {
  const [tab, setTab] = useState<'login' | 'register'>('login');
  const [loginState, loginAction, loginPending] = useActionState(login, undefined);
  const [regState, regAction, regPending] = useActionState(register, undefined);
  const isLogin = tab === 'login';
  const state = isLogin ? loginState : regState;
  const pending = isLogin ? loginPending : regPending;

  return (
    <div className="card auth-card">
      <div className="tabs">
        <button className={isLogin ? 'active' : ''} onClick={() => setTab('login')} type="button">Log in</button>
        <button className={!isLogin ? 'active' : ''} onClick={() => setTab('register')} type="button">Sign up</button>
      </div>
      <form action={isLogin ? loginAction : regAction} className="form" key={tab}>
        <label>
          Username
          <input name="username" autoComplete="username" required autoFocus />
        </label>
        <label>
          Password
          <input name="password" type="password" autoComplete={isLogin ? 'current-password' : 'new-password'} required />
        </label>
        {state?.error && <p className="error">{state.error}</p>}
        <button className="btn btn-primary" disabled={pending}>
          {pending ? 'Please wait…' : isLogin ? 'Log in' : 'Create account'}
        </button>
      </form>
    </div>
  );
}
