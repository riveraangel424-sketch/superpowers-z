import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { supabase, isSupabaseConfigured } from '@/lib/supabase';
import { useAuth } from '@/lib/auth';
import type { Instructor } from '@/lib/types';

export default function ClaimPage() {
  const { slug } = useParams();
  const { user } = useAuth();
  const navigate = useNavigate();
  const [instructor, setInstructor] = useState<Instructor | null>(null);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  useEffect(() => {
    if (!isSupabaseConfigured || !slug) {
      setLoading(false);
      return;
    }
    (async () => {
      const { data } = await supabase.from('instructors').select('*').eq('slug', slug).single();
      setInstructor((data as Instructor) ?? null);
      setLoading(false);
    })();
  }, [slug]);

  async function claim() {
    if (!user || !instructor) return;
    setBusy(true);
    setErr(null);
    const { error } = await supabase
      .from('instructors')
      .update({
        is_claimed: true,
        verified_at: new Date().toISOString(),
        created_by: user.id,
      })
      .eq('id', instructor.id);
    setBusy(false);
    if (error) {
      setErr(error.message);
      return;
    }
    navigate('/dashboard');
  }

  if (loading) return <div className="p-8 text-slate-500">Loading…</div>;
  if (!instructor) return <div className="p-8">Not found.</div>;

  return (
    <div className="max-w-md mx-auto px-4 py-12">
      <h1 className="text-2xl font-semibold">Claim profile</h1>
      <div className="card p-6 mt-4 space-y-3">
        <p className="text-slate-700">
          You're claiming the profile for <strong>{instructor.name}</strong>.
        </p>
        {instructor.is_claimed ? (
          <p className="text-amber-700 bg-amber-50 border border-amber-200 rounded p-3 text-sm">
            This profile has already been claimed. Contact{' '}
            <a href="mailto:support@example.com" className="underline">support</a> if this is a mistake.
          </p>
        ) : (
          <>
            <p className="text-sm text-slate-600">
              By claiming, you confirm you are this instructor or are authorized to manage their profile.
              An admin may follow up to verify.
            </p>
            <p className="text-xs text-slate-500 italic">
              Production note: this should require email verification against the instructor's email
              of record. v1 trusts the logged-in user; harden in v2 with a token-based verification flow.
            </p>
            {err && <p className="text-sm text-red-600">{err}</p>}
            <button onClick={claim} disabled={busy} className="btn-primary w-full">
              {busy ? 'Claiming…' : 'Claim this profile'}
            </button>
            <Link to={`/i/${instructor.slug}`} className="btn-ghost w-full">Cancel</Link>
          </>
        )}
      </div>
    </div>
  );
}
