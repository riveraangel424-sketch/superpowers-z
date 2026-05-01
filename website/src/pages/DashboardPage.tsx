import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '@/lib/auth';
import { supabase, isSupabaseConfigured } from '@/lib/supabase';
import type { Instructor, Review, ReviewerBadge } from '@/lib/types';
import { Stars } from '@/components/Stars';

const BADGE_LABELS: Record<string, string> = {
  prolific_10: 'Prolific Reviewer (10)',
  prolific_25: 'Prolific Reviewer (25)',
  prolific_50: 'Prolific Reviewer (50)',
  verified_purchaser: 'Verified Purchaser',
  helpful_reviewer: 'Helpful Reviewer',
};

export default function DashboardPage() {
  const { user, profile } = useAuth();
  const [myInstructors, setMyInstructors] = useState<Instructor[]>([]);
  const [myReviews, setMyReviews] = useState<(Review & { instructor: Pick<Instructor, 'name' | 'slug'> | null })[]>([]);
  const [badges, setBadges] = useState<ReviewerBadge[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!isSupabaseConfigured || !user) {
      setLoading(false);
      return;
    }
    (async () => {
      const [{ data: ins }, { data: revs }, { data: bs }] = await Promise.all([
        supabase.from('instructors').select('*').eq('created_by', user.id),
        supabase
          .from('reviews')
          .select('*, instructor:instructors!reviews_instructor_id_fkey(name, slug)')
          .eq('reviewer_id', user.id)
          .order('created_at', { ascending: false }),
        supabase.from('reviewer_badges').select('*').eq('reviewer_id', user.id),
      ]);
      setMyInstructors((ins as Instructor[]) ?? []);
      setMyReviews((revs as (Review & { instructor: Pick<Instructor, 'name' | 'slug'> | null })[]) ?? []);
      setBadges((bs as ReviewerBadge[]) ?? []);
      setLoading(false);
    })();
  }, [user]);

  if (loading) return <div className="p-8 text-slate-500">Loading…</div>;

  return (
    <div className="max-w-4xl mx-auto px-4 py-8 space-y-8">
      <header>
        <h1 className="text-2xl font-semibold">
          Welcome back{profile?.full_name ? `, ${profile.full_name}` : ''}
        </h1>
        <p className="text-slate-600 text-sm">
          Logged in as @{profile?.username} · {profile?.account_type}
        </p>
      </header>

      {myInstructors.length > 0 && (
        <section>
          <h2 className="font-semibold mb-3">Instructor profiles you manage</h2>
          <div className="space-y-3">
            {myInstructors.map((i) => (
              <InstructorManagePanel key={i.id} instructor={i} onChange={() => {
                supabase.from('instructors').select('*').eq('created_by', user!.id)
                  .then(({ data }) => setMyInstructors((data as Instructor[]) ?? []));
              }} />
            ))}
          </div>
        </section>
      )}

      {badges.length > 0 && (
        <section>
          <h2 className="font-semibold mb-3">Your badges</h2>
          <div className="flex flex-wrap gap-2">
            {badges.map((b) => (
              <span key={b.id} className="badge bg-amber-100 text-amber-800 px-3 py-1.5">
                {BADGE_LABELS[b.badge_type] ?? b.badge_type}
              </span>
            ))}
          </div>
        </section>
      )}

      <section>
        <h2 className="font-semibold mb-3">Your reviews</h2>
        {myReviews.length === 0 ? (
          <p className="text-slate-500 text-sm">
            You haven't written any reviews yet.{' '}
            <Link to="/browse" className="text-brand-700 hover:underline">Find an instructor →</Link>
          </p>
        ) : (
          <div className="space-y-3">
            {myReviews.map((r) => (
              <article key={r.id} className="card p-4">
                <div className="flex items-center justify-between">
                  <Link to={`/i/${r.instructor?.slug}`} className="font-semibold hover:underline">
                    {r.instructor?.name ?? 'Instructor'}
                  </Link>
                  <Stars value={r.rating} size="sm" />
                </div>
                <p className="text-sm text-slate-700 mt-1 whitespace-pre-wrap">{r.content}</p>
                <div className="text-xs text-slate-400 mt-2">
                  {new Date(r.created_at).toLocaleDateString()}
                </div>
              </article>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}

function InstructorManagePanel({
  instructor,
  onChange,
}: {
  instructor: Instructor;
  onChange: () => void;
}) {
  const isPremium = instructor.subscription_tier === 'premium';
  const isBasicOrUp = instructor.subscription_tier !== 'free';
  const [bio, setBio] = useState(instructor.bio ?? '');
  const [imageUrl, setImageUrl] = useState(instructor.profile_image_url ?? '');
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);

  async function save() {
    setSaving(true);
    setMsg(null);
    const { error } = await supabase
      .from('instructors')
      .update({ bio, profile_image_url: imageUrl || null })
      .eq('id', instructor.id);
    setSaving(false);
    if (error) setMsg(error.message);
    else {
      setMsg('Saved.');
      onChange();
    }
  }

  return (
    <div className="card p-5">
      <div className="flex items-center justify-between flex-wrap gap-2">
        <div>
          <h3 className="font-semibold">{instructor.name}</h3>
          <p className="text-sm text-slate-500">
            {instructor.category} · Tier:{' '}
            <span className="font-medium">{instructor.subscription_tier}</span>
          </p>
        </div>
        <div className="flex gap-2">
          <Link to={`/i/${instructor.slug}`} className="btn-ghost text-sm">View public</Link>
          {isPremium && (
            <Link to={`/premium/${instructor.slug}`} className="btn-ghost text-sm">Premium page</Link>
          )}
          <Link to="/pricing" className="btn-secondary text-sm">
            {instructor.subscription_tier === 'free' ? 'Upgrade' : 'Manage subscription'}
          </Link>
        </div>
      </div>

      <div className="mt-4 grid md:grid-cols-2 gap-4">
        <div>
          <label className="label">Bio</label>
          <textarea rows={4} className="input" value={bio} onChange={(e) => setBio(e.target.value)} />
        </div>
        <div>
          <label className="label">Profile image URL</label>
          <input className="input" value={imageUrl} onChange={(e) => setImageUrl(e.target.value)}
            placeholder="https://" />
          <p className="text-xs text-slate-500 mt-1">
            v2: direct upload via Supabase Storage. For now, paste a URL.
          </p>
        </div>
      </div>

      <div className="mt-4 flex items-center gap-3">
        <button onClick={save} disabled={saving} className="btn-primary text-sm">
          {saving ? 'Saving…' : 'Save changes'}
        </button>
        {msg && <span className="text-sm text-slate-600">{msg}</span>}
      </div>

      {!isBasicOrUp && (
        <p className="mt-3 text-sm text-amber-700">
          Free tier — your changes save, but you can't respond to reviews until you upgrade to Basic.{' '}
          <Link to="/pricing" className="underline">See plans</Link>
        </p>
      )}

      {isBasicOrUp && (
        <RespondSection instructorId={instructor.id} />
      )}
    </div>
  );
}

function RespondSection({ instructorId }: { instructorId: string }) {
  type R = Review & {
    reviewer: { username: string; full_name: string | null } | null;
    response_text: string | null;
  };
  const [reviews, setReviews] = useState<R[]>([]);
  const [drafts, setDrafts] = useState<Record<string, string>>({});
  const [savingId, setSavingId] = useState<string | null>(null);

  async function load() {
    const { data: revs } = await supabase
      .from('reviews')
      .select('*, reviewer:profiles!reviews_reviewer_id_fkey(username, full_name)')
      .eq('instructor_id', instructorId)
      .order('created_at', { ascending: false });
    const baseRows = (revs as (Review & { reviewer: { username: string; full_name: string | null } | null })[]) ?? [];
    if (baseRows.length === 0) {
      setReviews([]);
      return;
    }
    const ids = baseRows.map((r) => r.id);
    const { data: resp } = await supabase
      .from('review_responses')
      .select('review_id, response_text')
      .in('review_id', ids);
    const map = new Map(((resp as { review_id: string; response_text: string }[]) ?? []).map((r) => [r.review_id, r.response_text]));
    setReviews(baseRows.map((r) => ({ ...r, response_text: map.get(r.id) ?? null })));
  }

  useEffect(() => {
    load();
  }, [instructorId]);

  async function respond(reviewId: string) {
    const text = drafts[reviewId]?.trim();
    if (!text) return;
    setSavingId(reviewId);
    await supabase.from('review_responses').upsert(
      {
        review_id: reviewId,
        instructor_id: instructorId,
        response_text: text,
      },
      { onConflict: 'review_id' },
    );
    setSavingId(null);
    setDrafts((d) => ({ ...d, [reviewId]: '' }));
    load();
  }

  if (reviews.length === 0) return null;
  return (
    <details className="mt-4">
      <summary className="cursor-pointer text-sm font-medium text-slate-700">
        Respond to reviews ({reviews.length})
      </summary>
      <div className="mt-3 space-y-3">
        {reviews.map((r) => (
          <div key={r.id} className="rounded border border-slate-200 p-3 text-sm">
            <div className="flex items-center justify-between">
              <span className="font-medium">{r.reviewer?.full_name || r.reviewer?.username}</span>
              <Stars value={r.rating} size="sm" />
            </div>
            <p className="mt-1 text-slate-700 whitespace-pre-wrap">{r.content}</p>
            {r.response_text ? (
              <div className="mt-2 text-slate-600 italic border-l-2 border-brand-200 pl-2">
                Your response: {r.response_text}
              </div>
            ) : (
              <div className="mt-2 flex gap-2">
                <input
                  className="input text-sm"
                  placeholder="Write a response…"
                  value={drafts[r.id] ?? ''}
                  onChange={(e) => setDrafts((d) => ({ ...d, [r.id]: e.target.value }))}
                />
                <button
                  onClick={() => respond(r.id)}
                  disabled={savingId === r.id || !(drafts[r.id] ?? '').trim()}
                  className="btn-primary text-sm"
                >
                  {savingId === r.id ? 'Posting…' : 'Post'}
                </button>
              </div>
            )}
          </div>
        ))}
      </div>
    </details>
  );
}
