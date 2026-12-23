import { useEffect, useState } from 'react';
import { Navigate, useParams } from 'react-router-dom';
import { supabase } from '../lib/supabase';
import { projectPath, projectSlugMap } from '../seo/site';
import { NotFoundPage } from './NotFoundPage';

export function ProductLegacyRedirect() {
  const { projectId } = useParams<{ projectId: string }>();
  const [target, setTarget] = useState<string | null>(null);
  const [missing, setMissing] = useState(false);

  useEffect(() => {
    let cancelled = false;

    const resolve = async () => {
      if (!projectId) {
        setMissing(true);
        return;
      }

      const { data, error } = await supabase.from('projects').select('id, title');
      if (cancelled) return;
      // Keep waiting on a transient catalog failure so a valid /product/:id
      // URL is not rewritten as a noindex 404.
      if (error || !data || data.length === 0) {
        return;
      }

      const slug = projectSlugMap(data).get(projectId);
      if (!slug) {
        setMissing(true);
        return;
      }
      setTarget(projectPath(slug));
    };

    void resolve();
    return () => {
      cancelled = true;
    };
  }, [projectId]);

  if (missing) return <NotFoundPage />;
  if (!target) {
    return (
      <div className="min-h-screen bg-black flex items-center justify-center">
        <div className="w-12 h-12 border-4 border-neutral-800 border-t-white rounded-full animate-spin"></div>
      </div>
    );
  }

  return <Navigate to={target} replace />;
}
