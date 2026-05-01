import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { supabase, isSupabaseConfigured } from '@/lib/supabase';
import type { Instructor } from '@/lib/types';
import { CATEGORIES } from '@/lib/types';
import { InstructorCard } from '@/components/InstructorCard';

interface Stats {
  rating: number;
  count: number;
}

export default function HomePage() {
  const [featured, setFeatured] = useState<Instructor[]>([]);
  const [stats, setStats] = useState<Record<string, Stats>>({});

  useEffect(() => {
    if (!isSupabaseConfigured) return;
    (async () => {
      const { data: instructors } = await supabase
        .from('instructors')
        .select('*')
        .eq('account_status', 'approved')
        .order('subscription_tier', { ascending: false })
        .limit(6);
      const list = (instructors as Instructor[] | null) ?? [];
      setFeatured(list);
      if (list.length) {
        const ids = list.map((i) => i.id);
        const { data: revs } = await supabase
          .from('reviews')
          .select('instructor_id, rating')
          .in('instructor_id', ids);
        const map: Record<string, Stats> = {};
        for (const id of ids) map[id] = { rating: 0, count: 0 };
        for (const r of (revs as { instructor_id: string; rating: number }[] | null) ?? []) {
          map[r.instructor_id].rating += r.rating;
          map[r.instructor_id].count += 1;
        }
        for (const id of ids) {
          if (map[id].count) map[id].rating = map[id].rating / map[id].count;
        }
        setStats(map);
      }
    })();
  }, []);

  return (
    <div>
      <section className="bg-gradient-to-b from-brand-50 to-white">
        <div className="max-w-6xl mx-auto px-4 py-16 md:py-24">
          <h1 className="text-4xl md:text-5xl font-bold tracking-tight text-slate-900 max-w-3xl">
            Honest reviews of online instructors. From real students.
          </h1>
          <p className="mt-4 text-lg text-slate-600 max-w-2xl">
            Find out who's worth the money before you buy the course. Verified instructors, claimed
            profiles, no paid placement at the top.
          </p>
          <div className="mt-6 flex flex-wrap gap-3">
            <Link to="/browse" className="btn-primary">Browse instructors</Link>
            <Link to="/request-instructor" className="btn-secondary">Add an instructor</Link>
          </div>
        </div>
      </section>

      <section className="max-w-6xl mx-auto px-4 py-10">
        <div className="flex items-end justify-between mb-4">
          <h2 className="text-xl font-semibold">Browse by category</h2>
          <Link to="/browse" className="text-sm text-brand-700 hover:underline">All instructors →</Link>
        </div>
        <div className="flex flex-wrap gap-2">
          {CATEGORIES.map((c) => (
            <Link
              key={c}
              to={`/browse?category=${encodeURIComponent(c)}`}
              className="badge bg-slate-100 text-slate-700 hover:bg-slate-200 px-3 py-1.5"
            >
              {c}
            </Link>
          ))}
        </div>
      </section>

      <section className="max-w-6xl mx-auto px-4 py-10">
        <h2 className="text-xl font-semibold mb-4">Featured instructors</h2>
        {!isSupabaseConfigured ? (
          <p className="text-slate-500 text-sm">Configure Supabase to load instructors.</p>
        ) : featured.length === 0 ? (
          <p className="text-slate-500 text-sm">
            No instructors yet.{' '}
            <Link to="/request-instructor" className="text-brand-700 hover:underline">
              Add the first one
            </Link>
            .
          </p>
        ) : (
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {featured.map((i) => (
              <InstructorCard
                key={i.id}
                instructor={i}
                rating={stats[i.id]?.rating ?? 0}
                reviewCount={stats[i.id]?.count ?? 0}
              />
            ))}
          </div>
        )}
      </section>

      <section className="bg-slate-50 border-t border-slate-200">
        <div className="max-w-6xl mx-auto px-4 py-12 grid md:grid-cols-3 gap-8">
          <div>
            <h3 className="font-semibold mb-2">For students</h3>
            <p className="text-sm text-slate-600">
              Find honest reviews. Earn badges for writing helpful ones.
            </p>
          </div>
          <div>
            <h3 className="font-semibold mb-2">For instructors</h3>
            <p className="text-sm text-slate-600">
              Claim your profile, respond to reviews, customize your premium page.
            </p>
            <Link to="/pricing" className="text-sm text-brand-700 hover:underline mt-2 inline-block">
              See pricing →
            </Link>
          </div>
          <div>
            <h3 className="font-semibold mb-2">How it works</h3>
            <ol className="text-sm text-slate-600 space-y-1 list-decimal list-inside">
              <li>Browse or search instructors</li>
              <li>Read verified reviews</li>
              <li>Sign up to write your own</li>
            </ol>
          </div>
        </div>
      </section>
    </div>
  );
}
