import { useState, type FormEvent } from 'react';
import { supabase } from '@/lib/supabase';
import { useAuth } from '@/lib/auth';
import { Stars } from './Stars';

interface Props {
  instructorId: string;
  onSubmitted?: () => void;
}

export function ReviewForm({ instructorId, onSubmitted }: Props) {
  const { user } = useAuth();
  const [rating, setRating] = useState(5);
  const [content, setContent] = useState('');
  const [verified, setVerified] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    if (!user) return;
    setErr(null);
    if (content.trim().length < 20) {
      setErr('Reviews need to be at least 20 characters.');
      return;
    }
    setLoading(true);
    const { error } = await supabase.from('reviews').insert({
      instructor_id: instructorId,
      reviewer_id: user.id,
      rating,
      content: content.trim(),
      is_verified_purchase: verified,
    });
    setLoading(false);
    if (error) {
      setErr(error.code === '23505' ? "You've already reviewed this instructor." : error.message);
      return;
    }
    setContent('');
    setRating(5);
    setVerified(false);
    onSubmitted?.();
  }

  return (
    <form onSubmit={onSubmit} className="card p-5 space-y-3">
      <h3 className="font-semibold">Write a review</h3>
      <div>
        <span className="label">Your rating</span>
        <Stars value={rating} size="lg" onChange={setRating} />
      </div>
      <div>
        <label className="label" htmlFor="content">Review</label>
        <textarea
          id="content"
          rows={5}
          value={content}
          onChange={(e) => setContent(e.target.value)}
          className="input"
          placeholder="What was the course like? What went well or didn't?"
        />
      </div>
      <label className="flex items-center gap-2 text-sm">
        <input type="checkbox" checked={verified} onChange={(e) => setVerified(e.target.checked)} />
        I purchased this course
      </label>
      {err && <p className="text-sm text-red-600">{err}</p>}
      <button className="btn-primary" disabled={loading}>
        {loading ? 'Posting…' : 'Post review'}
      </button>
    </form>
  );
}
