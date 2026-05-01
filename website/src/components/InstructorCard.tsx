import { Link } from 'react-router-dom';
import type { Instructor } from '@/lib/types';
import { Stars } from './Stars';

interface Props {
  instructor: Instructor;
  rating?: number;
  reviewCount?: number;
}

export function InstructorCard({ instructor, rating = 0, reviewCount = 0 }: Props) {
  const isPremium = instructor.subscription_tier === 'premium';
  const link = isPremium ? `/premium/${instructor.slug}` : `/i/${instructor.slug}`;
  return (
    <Link
      to={link}
      className="card p-4 hover:shadow-md transition-shadow flex gap-4 items-start"
    >
      <div className="w-14 h-14 rounded-full bg-slate-200 grid place-items-center overflow-hidden flex-shrink-0">
        {instructor.profile_image_url ? (
          <img src={instructor.profile_image_url} alt="" className="w-full h-full object-cover" />
        ) : (
          <span className="text-slate-500 text-lg font-semibold">{instructor.name.charAt(0)}</span>
        )}
      </div>
      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-2 flex-wrap">
          <h3 className="font-semibold text-slate-900 truncate">{instructor.name}</h3>
          {instructor.is_claimed && (
            <span className="badge bg-emerald-100 text-emerald-800">Verified</span>
          )}
          {isPremium && (
            <span className="badge bg-brand-100 text-brand-800">Premium</span>
          )}
        </div>
        <p className="text-sm text-slate-500">{instructor.category}</p>
        <div className="mt-1 flex items-center gap-2 text-sm">
          <Stars value={rating} size="sm" />
          <span className="text-slate-500">
            {rating ? rating.toFixed(1) : '—'} ({reviewCount})
          </span>
        </div>
        {instructor.bio && (
          <p className="mt-2 text-sm text-slate-600 line-clamp-2">{instructor.bio}</p>
        )}
      </div>
    </Link>
  );
}
