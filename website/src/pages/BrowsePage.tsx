import { useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { supabase, isSupabaseConfigured } from '@/lib/supabase';
import { CATEGORIES, type Instructor } from '@/lib/types';
import { InstructorCard } from '@/components/InstructorCard';

export default function BrowsePage() {
  const [params, setParams] = useSearchParams();
  const category = params.get('category') ?? '';
  const q = params.get('q') ?? '';
  const verifiedOnly = params.get('verified') === '1';
  const sort = params.get('sort') ?? 'top';

  const [instructors, setInstructors] = useState<Instructor[]>([]);
  const [stats, setStats] = useState<Record<string, { rating: number; count: number }>>({});
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!isSupabaseConfigured) {
      setLoading(false);
      return;
    }
    setLoading(true);
    (async () => {
      let query = supabase.from('instructors').select('*').eq('account_status', 'approved');
      if (category) query = query.eq('category', category);
      if (verifiedOnly) query = query.eq('is_claimed', true);
      if (q) query = query.ilike('name', `%${q}%`);
      const { data } = await query.limit(100);
      const list = (data as Instructor[] | null) ?? [];
      setInstructors(list);

      if (list.length) {
        const ids = list.map((i) => i.id);
        const { data: revs } = await supabase
          .from('reviews')
          .select('instructor_id, rating')
          .in('instructor_id', ids);
        const map: Record<string, { rating: number; count: number }> = {};
        for (const id of ids) map[id] = { rating: 0, count: 0 };
        for (const r of (revs as { instructor_id: string; rating: number }[] | null) ?? []) {
          map[r.instructor_id].rating += r.rating;
          map[r.instructor_id].count += 1;
        }
        for (const id of ids) {
          if (map[id].count) map[id].rating = map[id].rating / map[id].count;
        }
        setStats(map);
      } else {
        setStats({});
      }
      setLoading(false);
    })();
  }, [category, q, verifiedOnly]);

  const sorted = useMemo(() => {
    const arr = [...instructors];
    if (sort === 'top') {
      arr.sort((a, b) => (stats[b.id]?.rating ?? 0) - (stats[a.id]?.rating ?? 0));
    } else if (sort === 'reviews') {
      arr.sort((a, b) => (stats[b.id]?.count ?? 0) - (stats[a.id]?.count ?? 0));
    } else if (sort === 'newest') {
      arr.sort((a, b) => +new Date(b.created_at) - +new Date(a.created_at));
    }
    return arr;
  }, [instructors, stats, sort]);

  function update(k: string, v: string | null) {
    const next = new URLSearchParams(params);
    if (v) next.set(k, v);
    else next.delete(k);
    setParams(next, { replace: true });
  }

  return (
    <div className="max-w-6xl mx-auto px-4 py-8">
      <h1 className="text-2xl font-semibold">Browse instructors</h1>
      <div className="mt-4 grid md:grid-cols-[260px_1fr] gap-6">
        <aside className="card p-4 h-fit space-y-4">
          <div>
            <label className="label" htmlFor="search">Search</label>
            <input
              id="search"
              type="text"
              defaultValue={q}
              onBlur={(e) => update('q', e.target.value || null)}
              className="input"
              placeholder="Name…"
            />
          </div>
          <div>
            <label className="label">Category</label>
            <div className="flex flex-wrap gap-1">
              <button
                onClick={() => update('category', null)}
                className={chip(category === '')}
              >
                All
              </button>
              {CATEGORIES.map((c) => (
                <button key={c} onClick={() => update('category', c)} className={chip(category === c)}>
                  {c}
                </button>
              ))}
            </div>
          </div>
          <div>
            <label className="label" htmlFor="sort">Sort by</label>
            <select id="sort" className="input" value={sort} onChange={(e) => update('sort', e.target.value)}>
              <option value="top">Top rated</option>
              <option value="reviews">Most reviewed</option>
              <option value="newest">Newest</option>
            </select>
          </div>
          <label className="flex items-center gap-2 text-sm">
            <input
              type="checkbox"
              checked={verifiedOnly}
              onChange={(e) => update('verified', e.target.checked ? '1' : null)}
            />
            Verified only
          </label>
        </aside>

        <section>
          {loading ? (
            <p className="text-slate-500">Loading…</p>
          ) : sorted.length === 0 ? (
            <p className="text-slate-500">No instructors match those filters.</p>
          ) : (
            <div className="grid gap-4 md:grid-cols-2">
              {sorted.map((i) => (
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
      </div>
    </div>
  );
}

function chip(active: boolean) {
  return [
    'badge px-2.5 py-1 cursor-pointer',
    active ? 'bg-brand-600 text-white' : 'bg-slate-100 text-slate-700 hover:bg-slate-200',
  ].join(' ');
}
