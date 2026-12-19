import { useLocation } from 'react-router-dom';
import { STATIC_PAGES, normalizePath } from '../seo/site';
import { DocumentMeta } from './DocumentMeta';
import { PageReady } from './PageReady';

export function SeoManager() {
  const { pathname } = useLocation();
  const meta = STATIC_PAGES[normalizePath(pathname)];
  if (!meta) return null;

  return (
    <>
      <DocumentMeta title={meta.title} description={meta.description} path={pathname} />
      <PageReady />
    </>
  );
}
