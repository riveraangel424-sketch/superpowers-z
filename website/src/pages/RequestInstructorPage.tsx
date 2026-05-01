import { useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { supabase, isSupabaseConfigured } from '@/lib/supabase';
import { useAuth } from '@/lib/auth';
import { CATEGORIES, type Category } from '@/lib/types';

export default function RequestInstructorPage() {
  const { user } = useAuth();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [category, setCategory] = useState<Category>('Coding');
  const [website, setWebsite] = useState('');
  const [bio, setBio] = useState('');
  const [profileImageUrl, setProfileImageUrl] = useState('');
  const [err, setErr] = useState<string | null>(null);
  const [done, setDone] = useState(false);
  const [loading, setLoading] = useState(false);

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    if (!isSupabaseConfigured) {
      setErr('Supabase is not configured.');
      return;
    }
    setErr(null);
    setLoading(true);
    const { error } = await supabase.from('pending_instructors').insert({
      name,
      email,
      bio: bio || null,
      category,
      website: website || null,
      profile_image_url: profileImageUrl || null,
      submitted_by: user?.id ?? null,
    });
    setLoading(false);
    if (error) {
      setErr(error.message);
      return;
    }
    setDone(true);
  }

  if (done) {
    return (
      <div className="max-w-md mx-auto px-4 py-12 text-center">
        <div className="card p-8">
          <h1 className="text-xl font-semibold">Thanks — submission received</h1>
          <p className="text-slate-600 mt-2">
            An admin will review this and approve or reject within a few days.
          </p>
          <Link to="/browse" className="btn-primary mt-4 inline-block">Browse instructors</Link>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-2xl mx-auto px-4 py-12">
      <h1 className="text-2xl font-semibold">Add an instructor</h1>
      <p className="text-slate-600 mt-1">
        Submit a public-facing profile. An admin reviews every submission before it goes live.
      </p>
      {!user && (
        <p className="text-sm text-amber-700 bg-amber-50 border border-amber-200 rounded-md p-3 mt-4">
          You can submit without an account, but{' '}
          <Link to="/signup" className="underline">signing up</Link>{' '}
          lets you track your submissions and claim profiles later.
        </p>
      )}
      <form onSubmit={onSubmit} className="card p-6 mt-6 space-y-4">
        <div className="grid md:grid-cols-2 gap-4">
          <div>
            <label className="label" htmlFor="name">Instructor name</label>
            <input id="name" required value={name} onChange={(e) => setName(e.target.value)} className="input" />
          </div>
          <div>
            <label className="label" htmlFor="email">Their email (for claim invite)</label>
            <input id="email" type="email" required value={email}
              onChange={(e) => setEmail(e.target.value)} className="input" />
          </div>
        </div>
        <div>
          <label className="label" htmlFor="category">Category</label>
          <select id="category" className="input" value={category}
            onChange={(e) => setCategory(e.target.value as Category)}>
            {CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
          </select>
        </div>
        <div>
          <label className="label" htmlFor="website">Website (optional)</label>
          <input id="website" type="url" value={website}
            onChange={(e) => setWebsite(e.target.value)} className="input" placeholder="https://" />
        </div>
        <div>
          <label className="label" htmlFor="image">Profile image URL (optional)</label>
          <input id="image" type="url" value={profileImageUrl}
            onChange={(e) => setProfileImageUrl(e.target.value)} className="input" placeholder="https://" />
        </div>
        <div>
          <label className="label" htmlFor="bio">Bio</label>
          <textarea id="bio" rows={4} value={bio} onChange={(e) => setBio(e.target.value)} className="input" />
        </div>
        {err && <p className="text-sm text-red-600">{err}</p>}
        <button className="btn-primary" disabled={loading}>
          {loading ? 'Submitting…' : 'Submit for review'}
        </button>
      </form>
    </div>
  );
}
