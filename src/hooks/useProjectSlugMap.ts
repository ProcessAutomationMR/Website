import { useEffect, useState } from 'react';
import { supabase } from '../lib/supabase';
import { projectSlugMap } from '../seo/site';

export function useProjectSlugMap() {
  const [slugMap, setSlugMap] = useState<Map<string, string>>(new Map());
  const [ready, setReady] = useState(false);

  useEffect(() => {
    let cancelled = false;

    const load = async () => {
      const { data, error } = await supabase.from('projects').select('id, title');
      if (cancelled) return;
      if (!error && data) {
        setSlugMap(projectSlugMap(data));
      }
      setReady(true);
    };

    void load();
    return () => {
      cancelled = true;
    };
  }, []);

  return { slugMap, ready };
}
