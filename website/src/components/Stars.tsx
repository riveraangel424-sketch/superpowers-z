interface StarsProps {
  value: number;
  size?: 'sm' | 'md' | 'lg';
  onChange?: (v: number) => void;
}

export function Stars({ value, size = 'md', onChange }: StarsProps) {
  const px = size === 'sm' ? 'text-sm' : size === 'lg' ? 'text-2xl' : 'text-base';
  const interactive = Boolean(onChange);
  return (
    <div className={`inline-flex items-center gap-0.5 ${px}`} role={interactive ? 'radiogroup' : 'img'} aria-label={`${value} of 5 stars`}>
      {[1, 2, 3, 4, 5].map((n) => {
        const filled = n <= Math.round(value);
        const star = (
          <span aria-hidden className={filled ? 'text-amber-500' : 'text-slate-300'}>★</span>
        );
        if (interactive) {
          return (
            <button
              key={n}
              type="button"
              onClick={() => onChange!(n)}
              className="hover:scale-110 transition-transform"
              aria-label={`${n} star${n > 1 ? 's' : ''}`}
            >
              {star}
            </button>
          );
        }
        return <span key={n}>{star}</span>;
      })}
    </div>
  );
}
