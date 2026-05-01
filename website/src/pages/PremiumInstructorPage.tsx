import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { supabase, isSupabaseConfigured } from '@/lib/supabase';
import type { Instructor, InstructorPage, InstructorSocialLink, InstructorLink } from '@/lib/types';
import { Stars } from '@/components/Stars';

export default function PremiumInstructorPageView() {
  const { slug } = useParams();
  const [instructor, setInstructor] = useState<Instructor | null>(null);
  const [page, setPage] = useState<InstructorPage | null>(null);
  const [socials, setSocials] = useState<InstructorSocialLink[]>([]);
  const [links, setLinks] = useState<InstructorLink[]>([]);
  const [rating, setRating] = useState({ avg: 0, count: 0 });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!isSupabaseConfigured || !slug) {
      setLoading(false);
      return;
    }
    (async () => {
      const { data: ins } = await supabase
        .from('instructors')
        .select('*')
        .eq('slug', slug)
        .single();
      const i = ins as Instructor | null;
      setInstructor(i);
      if (i) {
        const [{ data: pg }, { data: sl }, { data: lk }, { data: revs }] = await Promise.all([
          supabase.from('instructor_pages').select('*').eq('instructor_id', i.id).maybeSingle(),
          supabase.from('instructor_social_links').select('*').eq('instructor_id', i.id),
          supabase.from('instructor_links').select('*').eq('instructor_id', i.id),
          supabase.from('reviews').select('rating').eq('instructor_id', i.id),
        ]);
        setPage((pg as InstructorPage) ?? null);
        setSocials((sl as InstructorSocialLink[]) ?? []);
        setLinks((lk as InstructorLink[]) ?? []);
        const list = (revs as { rating: number }[] | null) ?? [];
        const avg = list.length ? list.reduce((s, r) => s + r.rating, 0) / list.length : 0;
        setRating({ avg, count: list.length });
      }
      setLoading(false);
    })();
  }, [slug]);

  async function trackClick(linkId: string, url: string) {
    if (isSupabaseConfigured) {
      const { data } = await supabase
        .from('instructor_links')
        .select('click_count')
        .eq('id', linkId)
        .single();
      const cur = (data as { click_count: number } | null)?.click_count ?? 0;
      await supabase.from('instructor_links').update({ click_count: cur + 1 }).eq('id', linkId);
    }
    window.open(url, '_blank', 'noopener,noreferrer');
  }

  if (loading) return <div className="p-8 text-slate-500">Loading…</div>;
  if (!instructor) return <div className="p-8">Not found.</div>;
  if (instructor.subscription_tier !== 'premium') {
    return (
      <div className="max-w-2xl mx-auto p-8">
        <p>This instructor doesn't have a Premium page.</p>
        <Link to={`/i/${instructor.slug}`} className="text-brand-700 hover:underline">
          See their standard profile →
        </Link>
      </div>
    );
  }

  const bg = page?.background_color || '#1f1f74';
  const bgImage = page?.background_image_url
    ? `linear-gradient(rgba(0,0,0,0.45), rgba(0,0,0,0.45)), url(${page.background_image_url})`
    : undefined;

  return (
    <div
      className="min-h-[calc(100vh-3.5rem)] text-white"
      style={{
        background: bgImage ?? bg,
        backgroundSize: 'cover',
        backgroundPosition: 'center',
      }}
    >
      <div className="max-w-2xl mx-auto px-4 py-12 text-center">
        <div className="w-28 h-28 mx-auto rounded-full bg-white/10 grid place-items-center overflow-hidden">
          {instructor.profile_image_url ? (
            <img src={instructor.profile_image_url} alt="" className="w-full h-full object-cover" />
          ) : (
            <span className="text-4xl">{instructor.name.charAt(0)}</span>
          )}
        </div>
        <h1 className="mt-4 text-3xl font-bold">{instructor.name}</h1>
        <p className="text-white/80">{instructor.category}</p>
        <div className="mt-2 flex items-center justify-center gap-2">
          <Stars value={rating.avg} />
          <span className="text-white/80 text-sm">
            {rating.avg ? rating.avg.toFixed(1) : '—'} · {rating.count} review{rating.count === 1 ? '' : 's'}
          </span>
        </div>
        <p className="mt-4 text-white/90 max-w-xl mx-auto">{page?.custom_bio ?? instructor.bio}</p>

        {page?.cta_url && (
          <a
            href={page.cta_url}
            target="_blank"
            rel="noreferrer noopener"
            className="mt-6 inline-block bg-white text-slate-900 font-semibold px-6 py-3 rounded-md hover:bg-white/90"
          >
            {page.cta_label || 'Learn more'}
          </a>
        )}

        {links.length > 0 && (
          <div className="mt-8 space-y-2 max-w-md mx-auto">
            {links.map((l) => (
              <button
                key={l.id}
                onClick={() => trackClick(l.id, l.link_url)}
                className="block w-full bg-white/10 hover:bg-white/20 backdrop-blur px-4 py-3 rounded-md text-left"
              >
                <span className="font-medium">{l.link_title}</span>
                {l.link_type && <span className="ml-2 text-xs text-white/60">{l.link_type}</span>}
              </button>
            ))}
          </div>
        )}

        {socials.length > 0 && (
          <div className="mt-8 flex justify-center gap-3 flex-wrap">
            {socials.map((s) => (
              <a
                key={s.id}
                href={s.profile_url}
                target="_blank"
                rel="noreferrer noopener"
                className="text-sm bg-white/10 hover:bg-white/20 px-3 py-1.5 rounded-full"
              >
                {s.platform}
              </a>
            ))}
          </div>
        )}

        <div className="mt-10">
          <Link to={`/i/${instructor.slug}`} className="text-white/70 hover:text-white text-sm underline">
            View all reviews →
          </Link>
        </div>
      </div>
    </div>
  );
}
