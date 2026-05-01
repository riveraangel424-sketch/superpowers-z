import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { supabase, isSupabaseConfigured } from '@/lib/supabase';
import type { Instructor, Review, ReviewResponse } from '@/lib/types';
import { Stars } from '@/components/Stars';
import { useAuth } from '@/lib/auth';
import { ReviewForm } from '@/components/ReviewForm';

interface ReviewWithReviewer extends Review {
  reviewer: { username: string; full_name: string | null; avatar_url: string | null } | null;
  response: ReviewResponse | null;
}

export default function InstructorPage() {
  const { slug } = useParams();
  const { user } = useAuth();
  const [instructor, setInstructor] = useState<Instructor | null>(null);
  const [reviews, setReviews] = useState<ReviewWithReviewer[]>([]);
  const [loading, setLoading] = useState(true);

  async function load() {
    if (!isSupabaseConfigured || !slug) {
      setLoading(false);
      return;
    }
    setLoading(true);
    const { data: ins } = await supabase
      .from('instructors')
      .select('*')
      .eq('slug', slug)
      .single();
    setInstructor((ins as Instructor) ?? null);
    if (ins) {
      const { data: revs } = await supabase
        .from('reviews')
        .select('*, reviewer:profiles!reviews_reviewer_id_fkey(username, full_name, avatar_url)')
        .eq('instructor_id', (ins as Instructor).id)
        .order('is_featured', { ascending: false })
        .order('created_at', { ascending: false });
      const rows = (revs as ReviewWithReviewer[] | null) ?? [];
      const ids = rows.map((r) => r.id);
      let responses: ReviewResponse[] = [];
      if (ids.length) {
        const { data: resp } = await supabase
          .from('review_responses')
          .select('*')
          .in('review_id', ids);
        responses = (resp as ReviewResponse[] | null) ?? [];
      }
      const respByReview = new Map(responses.map((r) => [r.review_id, r]));
      setReviews(rows.map((r) => ({ ...r, response: respByReview.get(r.id) ?? null })));
    }
    setLoading(false);
  }

  useEffect(() => {
    load();
  }, [slug]);

  const ratingAvg = reviews.length
    ? reviews.reduce((s, r) => s + r.rating, 0) / reviews.length
    : 0;

  const distribution = [5, 4, 3, 2, 1].map((stars) => ({
    stars,
    count: reviews.filter((r) => r.rating === stars).length,
  }));

  const userReview = user ? reviews.find((r) => r.reviewer_id === user.id) : null;

  if (loading) return <div className="max-w-4xl mx-auto px-4 py-8 text-slate-500">Loading…</div>;
  if (!instructor) return <div className="max-w-4xl mx-auto px-4 py-8">Instructor not found.</div>;

  return (
    <div className="max-w-4xl mx-auto px-4 py-8">
      <header className="card p-6 flex flex-col md:flex-row gap-6 items-start">
        <div className="w-24 h-24 rounded-full bg-slate-200 grid place-items-center overflow-hidden flex-shrink-0">
          {instructor.profile_image_url ? (
            <img src={instructor.profile_image_url} alt="" className="w-full h-full object-cover" />
          ) : (
            <span className="text-3xl text-slate-500 font-semibold">{instructor.name.charAt(0)}</span>
          )}
        </div>
        <div className="flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="text-2xl font-bold">{instructor.name}</h1>
            {instructor.is_claimed && <span className="badge bg-emerald-100 text-emerald-800">Verified</span>}
            {instructor.subscription_tier === 'premium' && (
              <Link to={`/premium/${instructor.slug}`} className="badge bg-brand-100 text-brand-800 hover:bg-brand-200">
                Premium page →
              </Link>
            )}
          </div>
          <p className="text-slate-500 mt-1">{instructor.category}</p>
          <div className="mt-2 flex items-center gap-2">
            <Stars value={ratingAvg} />
            <span className="text-slate-600 text-sm">
              {ratingAvg ? ratingAvg.toFixed(1) : '—'} · {reviews.length} review{reviews.length === 1 ? '' : 's'}
            </span>
          </div>
          {instructor.bio && <p className="mt-3 text-slate-700">{instructor.bio}</p>}
          {instructor.website && (
            <a href={instructor.website} target="_blank" rel="noreferrer noopener"
               className="mt-2 inline-block text-sm text-brand-700 hover:underline">
              {instructor.website} ↗
            </a>
          )}
          {!instructor.is_claimed && (
            <p className="mt-4 text-sm">
              <Link to={`/claim/${instructor.slug}`} className="text-brand-700 hover:underline">
                Are you {instructor.name}? Claim this profile →
              </Link>
            </p>
          )}
        </div>
      </header>

      {reviews.length > 0 && (
        <section className="card p-6 mt-6">
          <h2 className="font-semibold mb-3">Rating distribution</h2>
          <div className="space-y-1">
            {distribution.map((d) => (
              <div key={d.stars} className="flex items-center gap-3 text-sm">
                <span className="w-12 text-slate-600">{d.stars} star</span>
                <div className="flex-1 h-2 bg-slate-100 rounded">
                  <div
                    className="h-2 bg-amber-500 rounded"
                    style={{ width: reviews.length ? `${(d.count / reviews.length) * 100}%` : '0%' }}
                  />
                </div>
                <span className="w-8 text-right text-slate-500">{d.count}</span>
              </div>
            ))}
          </div>
        </section>
      )}

      <section className="mt-6">
        <h2 className="text-lg font-semibold mb-3">Reviews</h2>
        {user ? (
          userReview ? (
            <p className="text-sm text-slate-500 mb-4">You've already reviewed this instructor.</p>
          ) : (
            <ReviewForm instructorId={instructor.id} onSubmitted={load} />
          )
        ) : (
          <p className="text-sm text-slate-500 mb-4">
            <Link to="/login" className="text-brand-700 hover:underline">Log in</Link>{' '}
            to write a review.
          </p>
        )}

        <div className="space-y-4 mt-4">
          {reviews.length === 0 ? (
            <p className="text-slate-500 text-sm">No reviews yet. Be the first.</p>
          ) : (
            reviews.map((r) => (
              <article key={r.id} className="card p-5">
                <div className="flex items-center gap-2 text-sm">
                  <span className="font-medium text-slate-900">
                    {r.reviewer?.full_name || r.reviewer?.username || 'Reviewer'}
                  </span>
                  {r.is_verified_purchase && (
                    <span className="badge bg-emerald-50 text-emerald-700">Verified purchase</span>
                  )}
                  {r.is_featured && (
                    <span className="badge bg-amber-100 text-amber-800">Featured</span>
                  )}
                  <span className="text-slate-400">·</span>
                  <span className="text-slate-500">{new Date(r.created_at).toLocaleDateString()}</span>
                </div>
                <div className="mt-1"><Stars value={r.rating} size="sm" /></div>
                <p className="mt-2 text-slate-800 whitespace-pre-wrap">{r.content}</p>
                {r.response && (
                  <div className="mt-4 ml-4 pl-4 border-l-2 border-brand-200">
                    <p className="text-xs uppercase tracking-wide text-brand-700 font-semibold">
                      Response from {instructor.name}
                    </p>
                    <p className="mt-1 text-slate-700 whitespace-pre-wrap">{r.response.response_text}</p>
                  </div>
                )}
              </article>
            ))
          )}
        </div>
      </section>
    </div>
  );
}
