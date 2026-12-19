import { useLayoutEffect } from 'react';
import { DEFAULT_OG_IMAGE, SITE_NAME, absoluteUrl, canonicalUrl } from '../seo/site';

interface DocumentMetaProps {
  title: string;
  description: string;
  path: string;
  image?: string;
  type?: string;
  noindex?: boolean;
  robots?: string;
  canonical?: boolean;
}

function upsertMeta(attr: 'name' | 'property', key: string, content: string) {
  let element = document.querySelector(`meta[${attr}="${key}"]`);
  if (!element) {
    element = document.createElement('meta');
    element.setAttribute(attr, key);
    document.head.appendChild(element);
  }
  element.setAttribute('content', content);
}

export function DocumentMeta({
  title,
  description,
  path,
  image,
  type = 'website',
  noindex = false,
  robots,
  canonical = true,
}: DocumentMetaProps) {
  useLayoutEffect(() => {
    const pageUrl = canonicalUrl(path);
    const imageUrl = absoluteUrl(image || DEFAULT_OG_IMAGE);

    document.title = title;
    document.documentElement.lang = 'fr';
    upsertMeta('name', 'description', description);
    upsertMeta('name', 'robots', robots || (noindex ? 'noindex, nofollow' : 'index, follow'));

    upsertMeta('property', 'og:title', title);
    upsertMeta('property', 'og:description', description);
    upsertMeta('property', 'og:url', pageUrl);
    upsertMeta('property', 'og:type', type);
    upsertMeta('property', 'og:image', imageUrl);
    upsertMeta('property', 'og:locale', 'fr_FR');
    upsertMeta('property', 'og:site_name', SITE_NAME);

    upsertMeta('name', 'twitter:card', 'summary_large_image');
    upsertMeta('name', 'twitter:title', title);
    upsertMeta('name', 'twitter:description', description);
    upsertMeta('name', 'twitter:image', imageUrl);

    let link = document.querySelector('link[rel="canonical"]') as HTMLLinkElement | null;
    if (canonical) {
      if (!link) {
        link = document.createElement('link');
        link.rel = 'canonical';
        document.head.appendChild(link);
      }
      link.href = pageUrl;
    } else if (link) {
      link.remove();
    }
  }, [title, description, path, image, type, noindex, robots, canonical]);

  return null;
}
