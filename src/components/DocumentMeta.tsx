import { useLayoutEffect } from 'react';
import { canonicalUrl } from '../seo/site';

interface DocumentMetaProps {
  title: string;
  description: string;
  path: string;
  noindex?: boolean;
  canonical?: boolean;
}

function upsertMeta(name: string, content: string) {
  let element = document.querySelector(`meta[name="${name}"]`);
  if (!element) {
    element = document.createElement('meta');
    element.setAttribute('name', name);
    document.head.appendChild(element);
  }
  element.setAttribute('content', content);
}

export function DocumentMeta({ title, description, path, noindex = false, canonical = true }: DocumentMetaProps) {
  useLayoutEffect(() => {
    document.title = title;
    document.documentElement.lang = 'fr';
    upsertMeta('description', description);
    upsertMeta('robots', noindex ? 'noindex, nofollow' : 'index, follow');

    let link = document.querySelector('link[rel="canonical"]') as HTMLLinkElement | null;
    if (canonical) {
      if (!link) {
        link = document.createElement('link');
        link.rel = 'canonical';
        document.head.appendChild(link);
      }
      link.href = canonicalUrl(path);
    } else if (link) {
      link.remove();
    }
  }, [title, description, path, noindex, canonical]);

  return null;
}
