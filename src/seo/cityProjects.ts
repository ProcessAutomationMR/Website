import { slugify } from './site';

export type CityKey = 'bordeaux' | 'sarlat' | 'arcachon' | 'cap-ferret' | 'bergerac';

export interface CityMatchConfig {
  key: CityKey;
  label: string;
  heading: string;
  exact: string[];
  nearby: string[];
}

export const CITY_MATCH: Record<CityKey, CityMatchConfig> = {
  bordeaux: {
    key: 'bordeaux',
    label: 'Bordeaux',
    heading: 'Réalisations à Bordeaux',
    exact: ['bordeaux'],
    nearby: ['libourne'],
  },
  sarlat: {
    key: 'sarlat',
    label: 'Sarlat-la-Canéda',
    heading: 'Réalisations à Sarlat',
    exact: ['sarlat', 'sarlat-la-caneda'],
    nearby: [],
  },
  arcachon: {
    key: 'arcachon',
    label: 'Arcachon',
    heading: 'Réalisations à Arcachon',
    exact: ['arcachon'],
    nearby: [],
  },
  'cap-ferret': {
    key: 'cap-ferret',
    label: 'Cap Ferret',
    heading: 'Réalisations au Cap Ferret',
    exact: ['cap-ferret', 'lege-cap-ferret', 'lege'],
    nearby: ['arcachon'],
  },
  bergerac: {
    key: 'bergerac',
    label: 'Bergerac',
    heading: 'Réalisations à Bergerac',
    exact: ['bergerac'],
    nearby: [
      'sigoules',
      'gardonne',
      'eymet',
      'flaugeac',
      'mescoules',
      'velines',
      'mussidan',
      'dordogne',
      'castillones',
      'pardaillan',
    ],
  },
};

export interface CityProjectRecord {
  id: string;
  title: string;
  titre_court?: string | null;
  location?: string | null;
  ranking?: number | null;
  featured?: boolean | null;
  image_url: string;
}

export interface CityProjectSelection {
  local: CityProjectRecord[];
  featuredFallback: CityProjectRecord[];
  usedNearby: boolean;
}

function locationKey(location: string | null | undefined): string {
  return slugify(location || '');
}

function matchesAny(location: string, needles: string[]): boolean {
  if (!location) return false;
  return needles.some((needle) => location === needle || location.includes(needle));
}

export function selectCityProjects(
  city: CityKey,
  projects: CityProjectRecord[],
  limit = 6
): CityProjectSelection {
  const config = CITY_MATCH[city];
  const ranked = [...projects].sort((a, b) => (b.ranking || 0) - (a.ranking || 0));

  const exact = ranked.filter((project) => matchesAny(locationKey(project.location), config.exact));
  const nearby = ranked.filter((project) => {
    const key = locationKey(project.location);
    return !matchesAny(key, config.exact) && matchesAny(key, config.nearby);
  });

  const local = [...exact, ...nearby].slice(0, limit);
  const usedNearby = local.some((project) => matchesAny(locationKey(project.location), config.nearby));

  const featuredFallback: CityProjectRecord[] = [];
  if (local.length < 3) {
    const used = new Set(local.map((project) => project.id));
    for (const project of ranked.filter((item) => item.featured)) {
      if (used.has(project.id)) continue;
      featuredFallback.push(project);
      used.add(project.id);
      if (local.length + featuredFallback.length >= 3) break;
    }
    if (local.length + featuredFallback.length < 3) {
      for (const project of ranked) {
        if (used.has(project.id)) continue;
        featuredFallback.push(project);
        used.add(project.id);
        if (local.length + featuredFallback.length >= 3) break;
      }
    }
  }

  return { local, featuredFallback, usedNearby };
}
