export const SITE_ORIGIN = 'https://www.gbmmenuiserie.com';

export const SITE_NAME = 'GBM Menuiserie';

export const BUSINESS_ADDRESS = '10 voie de la Peyre, 24240 Sigoulès';

export const DEFAULT_OG_IMAGE = `${SITE_ORIGIN}/logo.png`;

export const LOCAL_BUSINESS_JSONLD = {
  '@context': 'https://schema.org',
  '@type': 'HomeAndConstructionBusiness',
  name: 'GBM MENUISERIE',
  url: 'https://www.gbmmenuiserie.com/',
  telephone: '+33631050485',
  email: 'gbmmenuiserie@outlook.fr',
  address: {
    '@type': 'PostalAddress',
    streetAddress: '10 voie de la Peyre',
    postalCode: '24240',
    addressLocality: 'Sigoulès',
    addressCountry: 'FR',
  },
  areaServed: ['Bergerac', 'Sarlat-la-Canéda', 'Bordeaux', 'Arcachon', 'Cap Ferret'],
  sameAs: ['https://www.facebook.com/people/SARL-GBM-Menuiserie/100064392150025/'],
} as const;

export const CATEGORIES = [
  { id: 'a8863264-327f-414d-86ed-586bca12fdc3', name: 'Menuiserie', slug: 'menuiserie' },
  { id: '51560d32-76d2-4215-94ac-e8da1f919f0b', name: 'Agencement', slug: 'agencement' },
  { id: '8d91be24-826b-4c9b-a2a3-46a90117d0ad', name: 'Agencement de magasins', slug: 'agencement-magasins' },
  { id: '9eb82e1c-d5af-4ab6-be98-f609aed51242', name: 'Laquage', slug: 'laquage' },
] as const;

export type CategorySlug = (typeof CATEGORIES)[number]['slug'];

export function categoryBySlug(slug: string | undefined) {
  if (!slug) return undefined;
  const normalized = slug.toLowerCase();
  return CATEGORIES.find((category) => category.slug === normalized);
}

export function categoryById(id: string | undefined) {
  if (!id) return undefined;
  return CATEGORIES.find((category) => category.id === id);
}

export function normalizePath(path: string): string {
  if (!path || path === '/') return '/';
  const withoutQuery = path.split('?')[0].split('#')[0];
  const withSlash = withoutQuery.startsWith('/') ? withoutQuery : `/${withoutQuery}`;
  const trimmed = withSlash.replace(/\/+$/, '');
  return trimmed || '/';
}

export function canonicalUrl(path: string): string {
  const normalized = normalizePath(path);
  if (normalized === '/') return `${SITE_ORIGIN}/`;
  return `${SITE_ORIGIN}${normalized}/`;
}

export function absoluteUrl(pathOrUrl: string): string {
  if (/^https?:\/\//i.test(pathOrUrl)) return pathOrUrl;
  if (pathOrUrl.startsWith('/')) return `${SITE_ORIGIN}${pathOrUrl}`;
  return `${SITE_ORIGIN}/${pathOrUrl}`;
}

export function slugify(value: string): string {
  return value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/['’]/g, '-')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/-{2,}/g, '-')
    .replace(/^-+|-+$/g, '');
}

export function subcategorySlugMap(items: { id: string; subcategory: string }[]): Map<string, string> {
  const bases = items.map((item) => ({ id: item.id, base: slugify(item.subcategory) || 'sous-categorie' }));
  const counts = new Map<string, number>();
  for (const item of bases) {
    counts.set(item.base, (counts.get(item.base) || 0) + 1);
  }

  const map = new Map<string, string>();
  for (const item of bases) {
    const duplicated = (counts.get(item.base) || 0) > 1;
    map.set(item.id, duplicated ? `${item.base}-${item.id.slice(0, 8)}` : item.base);
  }
  return map;
}

export function projectSlugMap(items: { id: string; title: string }[]): Map<string, string> {
  const bases = items.map((item) => ({ id: item.id, base: slugify(item.title) || 'realisation' }));
  const counts = new Map<string, number>();
  for (const item of bases) {
    counts.set(item.base, (counts.get(item.base) || 0) + 1);
  }

  const map = new Map<string, string>();
  for (const item of bases) {
    const duplicated = (counts.get(item.base) || 0) > 1;
    map.set(item.id, duplicated ? `${item.base}-${item.id.slice(0, 8)}` : item.base);
  }
  return map;
}

export function projectPath(slug: string): string {
  return `/realisations/${slug}/`;
}

export function projectIdBySlug(slug: string | undefined, slugMap: Map<string, string>): string | undefined {
  if (!slug) return undefined;
  const normalized = slug.replace(/\/+$/, '').toLowerCase();
  for (const [id, value] of slugMap) {
    if (value === normalized) return id;
  }
  return undefined;
}

export const CITY_PAGE_PATHS = [
  '/menuisier-sarlat',
  '/menuisier-bordeaux',
  '/menuisier-arcachon',
  '/menuisier-cap-ferret',
  '/menuisier-bergerac',
] as const;

export const LEGACY_REDIRECTS = [
  {
    from: '/renovation-menuiserie-bergerac',
    to: '/menuisier-bergerac/',
    label: 'Menuisier à Bergerac',
  },
  {
    from: '/creation-pose-dressing-bergerac',
    to: '/realisations/creation-et-pose-de-dressing-a-bergerac/',
    label: 'Création et pose de dressing à Bergerac',
  },
  {
    from: '/menuisier-sarlat-la-caneda',
    to: '/menuisier-sarlat/',
    label: 'Menuisier à Sarlat-la-Canéda',
  },
  {
    from: '/mobilier-professionnel-menuisier-bergerac',
    to: '/category/agencement-magasins/',
    label: 'Agencement de magasins',
  },
  {
    from: '/pose-solivage-sarlat-la-caneda',
    to: '/category/menuiserie/',
    label: 'Menuiserie sur mesure',
  },
  {
    from: '/category/Laquage',
    to: '/category/laquage/',
    label: 'Laquage sur mesure',
  },
  {
    from: '/bergerac',
    to: '/menuisier-bergerac/',
    label: 'Menuisier à Bergerac',
  },
  {
    from: '/entreprise-menuiserie-traditionnelle-bergerac',
    to: '/menuisier-bergerac/',
    label: 'Menuisier à Bergerac',
  },
  {
    from: '/mes-realisations',
    to: '/projects/',
    label: 'Nos créations',
  },
  {
    from: '/contact-menuisier-charpentier-sigoules',
    to: '/contact/',
    label: 'Contact',
  },
  {
    from: '/charte-d-utilisation-des-donnees-personnelles',
    to: '/politique-confidentialite/',
    label: 'Politique de confidentialité',
  },
  {
    from: '/plan-du-site',
    to: '/',
    label: 'Accueil',
  },
  {
    from: '/cuisines-sur-mesure-menuisier-sarlat-la-caneda',
    to: '/menuisier-sarlat/',
    label: 'Menuisier à Sarlat-la-Canéda',
  },
  {
    from: '/fabrication-pose-de-menuiseries-red-cedar-bordeaux',
    to: '/menuisier-bordeaux/',
    label: 'Menuisier à Bordeaux',
  },
  {
    from: '/pose-porte-interieure-stratifiee-bergerac',
    to: '/menuisier-bergerac/',
    label: 'Menuisier à Bergerac',
  },
  {
    from: '/volets-menuiseries-sur-mesure-bergerac',
    to: '/menuisier-bergerac/',
    label: 'Menuisier à Bergerac',
  },
  {
    from: '/porte-interieure-sur-mesure',
    to: '/category/menuiserie/',
    label: 'Menuiserie sur mesure',
  },
  {
    from: '/porte-interieure-sur-mesure-toulouse',
    to: '/category/menuiserie/',
    label: 'Menuiserie sur mesure',
  },
  {
    from: '/fabrication-pose-porte-d-entree-libourne',
    to: '/category/menuiserie/',
    label: 'Menuiserie sur mesure',
  },
  {
    from: '/pose-porte-en-chene-pomport',
    to: '/category/menuiserie/',
    label: 'Menuiserie sur mesure',
  },
  {
    from: '/fabrication-et-pose-fenetres-campsegret',
    to: '/category/menuiserie/',
    label: 'Menuiserie sur mesure',
  },
  {
    from: '/pose-de-volets-a-velines-dordogne',
    to: '/category/menuiserie/',
    label: 'Menuiserie sur mesure',
  },
  {
    from: '/fabrication-pose-de-planchers-velines',
    to: '/category/menuiserie/',
    label: 'Menuiserie sur mesure',
  },
  {
    from: '/pose-de-parquet-stratifie-sigoules',
    to: '/category/menuiserie/',
    label: 'Menuiserie sur mesure',
  },
] as const;

export function toMetaDescription(text: string, fallback: string): string {
  const clean = text.replace(/\s+/g, ' ').trim();
  const source = clean || fallback;
  if (source.length <= 158) return source;
  const cut = source.slice(0, 157);
  const lastSpace = cut.lastIndexOf(' ');
  const base = lastSpace > 80 ? cut.slice(0, lastSpace) : cut;
  return `${base}…`;
}

export const CATEGORY_DESCRIPTIONS: Record<string, string> = {
  menuiserie:
    "Menuiserie traditionnelle sur mesure à Sigoulès : portes, fenêtres, volets et bois massif, de Bordeaux à Sarlat.",
  agencement:
    "Agencement sur mesure : dressings, cuisines, bibliothèques et rangements, près de Bordeaux, Bergerac et Sarlat.",
  'agencement-magasins':
    "Agencement de magasins, bars et restaurants sur mesure en Nouvelle-Aquitaine, par GBM Menuiserie.",
  laquage:
    "Laquage professionnel à Bergerac, Bordeaux et Sarlat : finitions mates, satinées ou brillantes sur menuiseries et meubles.",
};

export interface StaticPageMeta {
  title: string;
  description: string;
}

export const STATIC_PAGES: Record<string, StaticPageMeta> = {
  '/': {
    title: 'GBM Menuiserie | Artisan menuisier à Sigoulès',
    description:
      "Menuiserie et agencement sur mesure à Sigoulès. Portes, fenêtres, cuisines, dressings et laquage, de Bordeaux à Sarlat.",
  },
  '/contact': {
    title: 'Contact | GBM Menuiserie',
    description:
      "Contactez GBM Menuiserie à Sigoulès. 10 voie de la Peyre, 24240 Sigoulès — 06 31 05 04 85.",
  },
  '/menuisier-sarlat': {
    title: 'Menuisier à Sarlat-la-Canéda | GBM Menuiserie',
    description:
      "Menuisier à Sarlat-la-Canéda : menuiserie sur mesure, agencement et laquage en Dordogne, par GBM Menuiserie.",
  },
  '/menuisier-bordeaux': {
    title: 'Menuisier à Bordeaux | GBM Menuiserie',
    description:
      "Menuisier à Bordeaux et dans la métropole : menuiserie sur mesure, agencement et laquage, par GBM Menuiserie.",
  },
  '/menuisier-arcachon': {
    title: 'Menuisier à Arcachon | GBM Menuiserie',
    description:
      "Menuisier à Arcachon et sur le Bassin : menuiserie sur mesure, agencement et laquage, par GBM Menuiserie.",
  },
  '/menuisier-cap-ferret': {
    title: 'Menuisier au Cap Ferret | GBM Menuiserie',
    description:
      "Menuisier au Cap Ferret : menuiserie sur mesure, agencement et laquage sur la presqu'île, par GBM Menuiserie.",
  },
  '/menuisier-bergerac': {
    title: 'Menuisier à Bergerac | GBM Menuiserie',
    description:
      "Menuisier à Bergerac et en Dordogne : menuiserie sur mesure, agencement et laquage, par GBM Menuiserie.",
  },
  '/mentions-legales': {
    title: 'Mentions légales | GBM Menuiserie',
    description:
      "Mentions légales de GBM Menuiserie, SARL à Sigoulès. Éditeur, directeur de publication et hébergement.",
  },
  '/politique-confidentialite': {
    title: 'Politique de confidentialité | GBM Menuiserie',
    description:
      "Politique de confidentialité de GBM Menuiserie : données collectées, cookies et vos droits.",
  },
};

export const PROJECTS_PAGE = {
  title: 'Nos créations | GBM Menuiserie',
  description:
    "Réalisations de menuiserie, agencement, agencement de magasins et laquage par GBM Menuiserie à Sigoulès.",
};

export const NOT_FOUND_PAGE = {
  title: 'Page introuvable | GBM Menuiserie',
  description: "Cette page n'existe pas. Découvrez les réalisations de GBM Menuiserie, artisan menuisier à Sigoulès.",
};
