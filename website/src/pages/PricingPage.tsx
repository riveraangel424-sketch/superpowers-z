import { Link } from 'react-router-dom';

interface Tier {
  name: string;
  price: string;
  cadence: string;
  audience: string;
  features: string[];
  cta: string;
  highlight?: boolean;
}

const TIERS: Tier[] = [
  {
    name: 'Reviewer',
    price: 'Free',
    cadence: 'forever',
    audience: 'Students',
    features: [
      'Write unlimited reviews',
      'Earn badges (Prolific Reviewer, Verified Purchaser)',
      'Track your review history',
      'Access to all instructor profiles',
    ],
    cta: 'Sign up',
  },
  {
    name: 'Instructor Basic',
    price: '$9',
    cadence: 'per month',
    audience: 'Claimed instructors',
    features: [
      'Verified badge on your profile',
      'Edit bio and profile image',
      'Respond to reviews',
      'Basic analytics (views, review counts)',
    ],
    cta: 'Upgrade to Basic',
  },
  {
    name: 'Instructor Premium',
    price: '$29',
    cadence: 'per month',
    audience: 'Claimed instructors',
    features: [
      'Everything in Basic',
      'Customizable Premium page (background, layout, CTA)',
      'Social media links',
      'Monetization links with click tracking',
      'Advanced analytics',
    ],
    cta: 'Go Premium',
    highlight: true,
  },
];

export default function PricingPage() {
  function onCheckout(tier: string) {
    // v1 stub. Real flow:
    //   1. Server-side endpoint creates a Stripe Checkout Session with the right price ID.
    //   2. Redirect to session.url.
    //   3. Stripe webhook updates instructor_subscriptions on `checkout.session.completed`.
    // See README → "Wiring Stripe (v2)".
    alert(
      `Stripe checkout for ${tier} is not wired in v1.\n\n` +
        'See website/README.md → "Wiring Stripe (v2)" for the steps.',
    );
  }

  return (
    <div className="max-w-6xl mx-auto px-4 py-12">
      <header className="text-center max-w-2xl mx-auto">
        <h1 className="text-3xl font-bold">Pricing</h1>
        <p className="text-slate-600 mt-2">
          Free for students. Instructors choose Basic or Premium when they're ready to claim and customize.
        </p>
      </header>

      <div className="mt-10 grid md:grid-cols-3 gap-6">
        {TIERS.map((t) => (
          <div
            key={t.name}
            className={[
              'card p-6 flex flex-col',
              t.highlight ? 'border-brand-500 border-2 shadow-md' : '',
            ].join(' ')}
          >
            {t.highlight && (
              <span className="badge bg-brand-100 text-brand-800 self-start mb-2">Most popular</span>
            )}
            <h2 className="text-lg font-semibold">{t.name}</h2>
            <p className="text-xs uppercase tracking-wide text-slate-500">{t.audience}</p>
            <div className="mt-4 flex items-baseline gap-1">
              <span className="text-3xl font-bold">{t.price}</span>
              <span className="text-slate-500">/{t.cadence === 'forever' ? '' : t.cadence}</span>
            </div>
            <ul className="mt-4 space-y-2 text-sm text-slate-700 flex-1">
              {t.features.map((f) => (
                <li key={f} className="flex gap-2">
                  <span className="text-brand-600">✓</span>
                  <span>{f}</span>
                </li>
              ))}
            </ul>
            <div className="mt-6">
              {t.name === 'Reviewer' ? (
                <Link to="/signup" className="btn-secondary w-full">{t.cta}</Link>
              ) : (
                <button onClick={() => onCheckout(t.name)}
                  className={t.highlight ? 'btn-primary w-full' : 'btn-secondary w-full'}>
                  {t.cta}
                </button>
              )}
            </div>
          </div>
        ))}
      </div>

      <p className="text-center text-xs text-slate-500 mt-8">
        Stripe checkout is not wired in v1. See <code className="font-mono">website/README.md</code>.
      </p>
    </div>
  );
}
