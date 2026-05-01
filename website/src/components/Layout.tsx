import { Link, NavLink, Outlet, useNavigate } from 'react-router-dom';
import { useAuth } from '@/lib/auth';

export default function Layout() {
  const { user, profile, signOut, configured } = useAuth();
  const navigate = useNavigate();

  const handleSignOut = async () => {
    await signOut();
    navigate('/');
  };

  return (
    <div className="min-h-screen flex flex-col">
      {!configured && (
        <div className="bg-amber-100 text-amber-900 text-sm px-4 py-2 text-center border-b border-amber-200">
          Supabase isn't configured. Copy <code className="font-mono">.env.example</code> to{' '}
          <code className="font-mono">.env.local</code> and set your project URL + anon key.
        </div>
      )}
      <header className="bg-white border-b border-slate-200 sticky top-0 z-30">
        <div className="max-w-6xl mx-auto px-4 h-14 flex items-center justify-between">
          <Link to="/" className="flex items-center gap-2 font-semibold text-slate-900">
            <span className="inline-block w-7 h-7 rounded bg-brand-600 text-white grid place-items-center text-sm">
              CR
            </span>
            CourseReviewer
          </Link>
          <nav className="hidden md:flex items-center gap-1 text-sm">
            <NavLink to="/browse" className={navClass}>Browse</NavLink>
            <NavLink to="/pricing" className={navClass}>Pricing</NavLink>
            <NavLink to="/request-instructor" className={navClass}>Add an instructor</NavLink>
          </nav>
          <div className="flex items-center gap-2">
            {user ? (
              <>
                {profile?.is_admin && (
                  <NavLink to="/admin" className="btn-ghost text-sm">Admin</NavLink>
                )}
                <NavLink to="/dashboard" className="btn-ghost text-sm">Dashboard</NavLink>
                <button onClick={handleSignOut} className="btn-secondary text-sm">Sign out</button>
              </>
            ) : (
              <>
                <Link to="/login" className="btn-ghost text-sm">Log in</Link>
                <Link to="/signup" className="btn-primary text-sm">Sign up</Link>
              </>
            )}
          </div>
        </div>
      </header>
      <main className="flex-1">
        <Outlet />
      </main>
      <footer className="border-t border-slate-200 bg-white">
        <div className="max-w-6xl mx-auto px-4 py-6 text-sm text-slate-500 flex flex-col md:flex-row gap-2 md:items-center md:justify-between">
          <p>&copy; {new Date().getFullYear()} CourseReviewer. Honest reviews, claimed profiles.</p>
          <div className="flex gap-4">
            <Link to="/browse" className="hover:text-slate-900">Browse</Link>
            <Link to="/pricing" className="hover:text-slate-900">Pricing</Link>
            <Link to="/request-instructor" className="hover:text-slate-900">Add instructor</Link>
          </div>
        </div>
      </footer>
    </div>
  );
}

function navClass({ isActive }: { isActive: boolean }) {
  return [
    'px-3 py-1.5 rounded-md',
    isActive ? 'bg-slate-100 text-slate-900' : 'text-slate-600 hover:text-slate-900 hover:bg-slate-50',
  ].join(' ');
}
