import { useLocation } from 'react-router-dom';
import { CITY_PAGE_PATHS, STATIC_PAGES, normalizePath } from '../seo/site';
import { DocumentMeta } from './DocumentMeta';
import { PageReady } from './PageReady';

export function SeoManager() {
  const { pathname } = useLocation();
  const normalized = normalizePath(pathname);
  const meta = STATIC_PAGES[normalized];
  if (!meta) return null;
  const deferReady = (CITY_PAGE_PATHS as readonly string[]).includes(normalized);

  return (
    <>
      <DocumentMeta title={meta.title} description={meta.description} path={pathname} />
      {!deferReady && <PageReady />}
    </>
  );
}
