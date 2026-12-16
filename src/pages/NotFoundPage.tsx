import { Link } from 'react-router-dom';
import { DocumentMeta } from '../components/DocumentMeta';
import { PageReady } from '../components/PageReady';
import { NOT_FOUND_PAGE } from '../seo/site';

export function NotFoundPage() {
  return (
    <div className="min-h-screen bg-black text-white">
      <DocumentMeta
        title={NOT_FOUND_PAGE.title}
        description={NOT_FOUND_PAGE.description}
        path="/"
        noindex
        canonical={false}
      />
      <PageReady />
      <div className="container mx-auto px-6 pt-44 pb-24 text-center max-w-2xl">
        <h1 className="text-5xl font-light mb-6 tracking-wide">Page introuvable</h1>
        <p className="text-xl text-neutral-300 font-light leading-relaxed mb-10">
          Cette page n'existe pas ou a été déplacée. Le lien est peut-être ancien, ou l'adresse a été saisie de façon incomplète.
        </p>
        <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
          <Link
            to="/"
            className="inline-block bg-white text-neutral-900 px-8 py-3 font-medium hover:bg-neutral-100 transition-colors"
          >
            Retour à l'accueil
          </Link>
          <Link
            to="/projects"
            className="inline-block border border-neutral-700 text-white px-8 py-3 font-medium hover:bg-neutral-900 transition-colors"
          >
            Voir nos créations
          </Link>
        </div>
      </div>
    </div>
  );
}
