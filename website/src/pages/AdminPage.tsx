import { useEffect, useState } from 'react';
import { supabase, isSupabaseConfigured } from '@/lib/supabase';
import type { PendingInstructor } from '@/lib/types';

function slugify(s: string) {
  return s
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '')
    .slice(0, 60);
}

export default function AdminPage() {
  const [pending, setPending] = useState<PendingInstructor[]>([]);
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [err, setErr] = useState<string | null>(null);

  async function load() {
    if (!isSupabaseConfigured) {
      setLoading(false);
      return;
    }
    setLoading(true);
    const { data } = await supabase
      .from('pending_instructors')
      .select('*')
      .eq('status', 'pending')
      .order('submission_date', { ascending: true });
    setPending((data as PendingInstructor[]) ?? []);
    setLoading(false);
  }

  useEffect(() => {
    load();
  }, []);

  async function approve(p: PendingInstructor) {
    setBusyId(p.id);
    setErr(null);
    let slug = slugify(p.name);
    const { data: existing } = await supabase
      .from('instructors')
      .select('id')
      .eq('slug', slug)
      .maybeSingle();
    if (existing) slug = `${slug}-${Math.random().toString(36).slice(2, 6)}`;

    const { error: insErr } = await supabase.from('instructors').insert({
      name: p.name,
      slug,
      bio: p.bio,
      category: p.category,
      profile_image_url: p.profile_image_url,
      website: p.website,
      account_status: 'approved',
    });
    if (insErr) {
      setErr(insErr.message);
      setBusyId(null);
      return;
    }
    await supabase.from('pending_instructors').update({ status: 'approved' }).eq('id', p.id);
    setBusyId(null);
    load();
  }

  async function reject(p: PendingInstructor) {
    setBusyId(p.id);
    const note = window.prompt('Reason for rejection (optional):') ?? null;
    await supabase
      .from('pending_instructors')
      .update({ status: 'rejected', admin_notes: note })
      .eq('id', p.id);
    setBusyId(null);
    load();
  }

  return (
    <div className="max-w-4xl mx-auto px-4 py-8">
      <h1 className="text-2xl font-semibold">Admin queue</h1>
      <p className="text-slate-600 mt-1">Pending instructor submissions.</p>
      {err && <p className="text-red-600 text-sm mt-3">{err}</p>}
      <div className="mt-6 space-y-4">
        {loading ? (
          <p className="text-slate-500">Loading…</p>
        ) : pending.length === 0 ? (
          <p className="text-slate-500">Queue is empty. Nice.</p>
        ) : (
          pending.map((p) => (
            <article key={p.id} className="card p-5">
              <div className="flex items-start justify-between gap-4">
                <div>
                  <h3 className="font-semibold">{p.name}</h3>
                  <p className="text-sm text-slate-500">{p.category} · {p.email}</p>
                  {p.website && (
                    <a href={p.website} target="_blank" rel="noreferrer noopener"
                       className="text-sm text-brand-700 hover:underline">{p.website} ↗</a>
                  )}
                  {p.bio && <p className="mt-2 text-sm text-slate-700 whitespace-pre-wrap">{p.bio}</p>}
                  <p className="mt-2 text-xs text-slate-400">
                    Submitted {new Date(p.submission_date).toLocaleString()}
                  </p>
                </div>
                <div className="flex flex-col gap-2 flex-shrink-0">
                  <button
                    className="btn-primary text-sm"
                    disabled={busyId === p.id}
                    onClick={() => approve(p)}
                  >
                    Approve
                  </button>
                  <button
                    className="btn-secondary text-sm"
                    disabled={busyId === p.id}
                    onClick={() => reject(p)}
                  >
                    Reject
                  </button>
                </div>
              </div>
            </article>
          ))
        )}
      </div>
    </div>
  );
}
