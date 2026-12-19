import { useEffect } from 'react';
import { Link } from 'react-router-dom';
import { DocumentMeta } from '../components/DocumentMeta';
import { PageReady } from '../components/PageReady';
import { canonicalUrl } from '../seo/site';

interface LegacyRedirectPageProps {
  to: string;
  label: string;
}

export function LegacyRedirectPage({ to, label }: LegacyRedirectPageProps) {
  useEffect(() => {
    window.location.replace(to);
  }, [to]);

  return (
    <div className="min-h-screen bg-black text-white">
      <DocumentMeta
        title={`Redirection | GBM Menuiserie`}
        description={`Cette ancienne adresse redirige vers ${label}.`}
        path={to}
        robots="noindex, follow"
      />
      <PageReady />
      <div className="container mx-auto px-6 pt-44 pb-24 text-center max-w-2xl">
        <h1 className="text-4xl font-light mb-6 tracking-wide">Page déplacée</h1>
        <p className="text-xl text-neutral-300 font-light leading-relaxed mb-10">
          Cette ancienne adresse redirige vers {label}.
        </p>
        <Link
          to={to}
          className="inline-block bg-white text-neutral-900 px-8 py-3 font-medium hover:bg-neutral-100 transition-colors"
        >
          Continuer vers {label}
        </Link>
        <p className="sr-only">{canonicalUrl(to)}</p>
      </div>
    </div>
  );
}
