import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { supabase } from '../lib/supabase';
import { PageReady } from './PageReady';
import { projectPath } from '../seo/site';
import { CITY_MATCH, selectCityProjects, type CityKey, type CityProjectRecord } from '../seo/cityProjects';
import { useProjectSlugMap } from '../hooks/useProjectSlugMap';

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;

function getStorageUrl(path: string) {
  const encodedPath = path.split('/').map((segment) => encodeURIComponent(segment)).join('/');
  return `${supabaseUrl}/storage/v1/object/public/Photos/${encodedPath}`;
}

interface CityLocalProjectsProps {
  city: CityKey;
}

export function CityLocalProjects({ city }: CityLocalProjectsProps) {
  const config = CITY_MATCH[city];
  const { slugMap, ready: slugsReady } = useProjectSlugMap();
  const [projects, setProjects] = useState<CityProjectRecord[]>([]);
  const [thumbnails, setThumbnails] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;

    const load = async () => {
      setLoading(true);
      const { data, error } = await supabase
        .from('projects')
        .select('id, title, titre_court, location, ranking, featured, image_url')
        .order('ranking', { ascending: false });

      if (cancelled) return;

      if (error || !data) {
        setProjects([]);
        setLoading(false);
        return;
      }

      setProjects(data);
      const selection = selectCityProjects(city, data);
      const visible = [...selection.local, ...selection.featuredFallback];
      const imageMap: Record<string, string> = {};

      for (const project of visible) {
        const { data: files } = await supabase.storage.from('Photos').list(project.image_url);
        if (files && files.length > 0) {
          const imageFiles = files
            .filter((file) => /\.(jpg|jpeg|png|webp)$/i.test(file.name))
            .sort((a, b) => {
              const numA = parseInt(a.name.match(/\d+/)?.[0] || '0', 10);
              const numB = parseInt(b.name.match(/\d+/)?.[0] || '0', 10);
              return numA - numB;
            });
          if (imageFiles.length > 0) {
            imageMap[project.id] = `${project.image_url}/${imageFiles[0].name}`;
          }
        }
      }

      if (!cancelled) {
        setThumbnails(imageMap);
        setLoading(false);
      }
    };

    void load();
    return () => {
      cancelled = true;
    };
  }, [city]);

  const selection = selectCityProjects(city, projects);
  const heading = selection.usedNearby
    ? `${config.heading} et alentours`
    : config.heading;
  const ready = !loading && slugsReady;

  const renderCard = (project: CityProjectRecord) => {
    const slug = slugMap.get(project.id);
    const href = slug ? projectPath(slug) : `/product/${project.id}`;
    return (
      <Link
        key={project.id}
        to={href}
        className="group block bg-neutral-900 border border-neutral-800 rounded-lg overflow-hidden hover:border-neutral-700 transition-colors"
      >
        <div className="relative aspect-[4/5] overflow-hidden bg-neutral-800">
          {thumbnails[project.id] && (
            <img
              src={getStorageUrl(thumbnails[project.id])}
              alt={project.title}
              loading="lazy"
              width={640}
              height={800}
              className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
            />
          )}
        </div>
        <div className="p-4">
          <h3 className="text-white font-medium leading-snug">{project.titre_court || project.title}</h3>
          {project.location && (
            <p className="text-neutral-400 text-sm mt-2">{project.location}</p>
          )}
        </div>
      </Link>
    );
  };

  return (
    <section>
      <PageReady ready={ready} />
      <h2 className="text-3xl font-light text-white mb-6">{heading}</h2>
      {selection.local.length > 0 ? (
        <p className="text-neutral-300 leading-relaxed mb-8">
          Découvrez des ouvrages réellement réalisés par GBM Menuiserie
          {selection.usedNearby ? ` à ${config.label} et dans les communes voisines` : ` à ${config.label}`}.
        </p>
      ) : (
        <p className="text-neutral-300 leading-relaxed mb-8">
          Aucune réalisation n'est actuellement géolocalisée à {config.label} dans notre catalogue.
          Voici des projets mis en avant de l'atelier.
        </p>
      )}

      {selection.local.length > 0 && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 mb-10">
          {selection.local.map(renderCard)}
        </div>
      )}

      {selection.featuredFallback.length > 0 && (
        <div>
          <h3 className="text-2xl font-light text-white mb-3">Réalisations mises en avant</h3>
          <p className="text-neutral-400 text-sm leading-relaxed mb-6">
            Ces projets de l'atelier complètent les réalisations locales disponibles pour {config.label}.
          </p>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {selection.featuredFallback.map(renderCard)}
          </div>
        </div>
      )}

      {ready && selection.local.length === 0 && selection.featuredFallback.length === 0 && (
        <p className="text-neutral-400">Les réalisations seront bientôt disponibles.</p>
      )}

      <div className="mt-8">
        <Link to="/projects/" className="text-white underline underline-offset-4 hover:text-neutral-300">
          Voir toutes nos créations
        </Link>
      </div>
    </section>
  );
}
