import { Link } from 'react-router-dom';

export default function NotFoundPage() {
  return (
    <div className="max-w-md mx-auto px-4 py-20 text-center">
      <h1 className="text-4xl font-bold">404</h1>
      <p className="text-slate-600 mt-2">That page doesn't exist.</p>
      <Link to="/" className="btn-primary mt-6 inline-block">Back home</Link>
    </div>
  );
}
