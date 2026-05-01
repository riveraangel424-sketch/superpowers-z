import { useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { supabase } from '@/lib/supabase';
import type { AccountType } from '@/lib/types';

export default function SignupPage() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [username, setUsername] = useState('');
  const [fullName, setFullName] = useState('');
  const [accountType, setAccountType] = useState<AccountType>('reviewer');
  const [err, setErr] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    setErr(null);
    setInfo(null);
    setLoading(true);
    const { data, error } = await supabase.auth.signUp({
      email,
      password,
      options: { data: { username, full_name: fullName, account_type: accountType } },
    });
    setLoading(false);
    if (error) {
      setErr(error.message);
      return;
    }
    if (data.session) {
      navigate('/dashboard', { replace: true });
    } else {
      setInfo('Check your inbox for a confirmation email, then log in.');
    }
  }

  return (
    <div className="max-w-md mx-auto px-4 py-12">
      <h1 className="text-2xl font-semibold mb-6">Create account</h1>
      <form onSubmit={onSubmit} className="card p-6 space-y-4">
        <div>
          <label className="label" htmlFor="email">Email</label>
          <input id="email" type="email" required value={email}
            onChange={(e) => setEmail(e.target.value)} className="input" autoComplete="email" />
        </div>
        <div>
          <label className="label" htmlFor="password">Password</label>
          <input id="password" type="password" required minLength={8} value={password}
            onChange={(e) => setPassword(e.target.value)} className="input" autoComplete="new-password" />
          <p className="text-xs text-slate-500 mt-1">At least 8 characters.</p>
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="label" htmlFor="username">Username</label>
            <input id="username" type="text" required value={username}
              onChange={(e) => setUsername(e.target.value)} className="input" />
          </div>
          <div>
            <label className="label" htmlFor="fullname">Full name</label>
            <input id="fullname" type="text" value={fullName}
              onChange={(e) => setFullName(e.target.value)} className="input" />
          </div>
        </div>
        <div>
          <label className="label" htmlFor="account-type">I'm signing up as</label>
          <select id="account-type" className="input" value={accountType}
            onChange={(e) => setAccountType(e.target.value as AccountType)}>
            <option value="reviewer">A student writing reviews</option>
            <option value="instructor">An instructor (will need approval)</option>
            <option value="both">Both</option>
          </select>
        </div>
        {err && <p className="text-sm text-red-600">{err}</p>}
        {info && <p className="text-sm text-emerald-700">{info}</p>}
        <button className="btn-primary w-full" disabled={loading}>
          {loading ? 'Creating account…' : 'Sign up'}
        </button>
        <p className="text-sm text-slate-600 text-center">
          Already have an account? <Link to="/login" className="hover:underline">Log in</Link>
        </p>
      </form>
    </div>
  );
}
