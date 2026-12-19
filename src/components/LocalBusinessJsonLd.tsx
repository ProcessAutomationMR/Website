import { useLayoutEffect } from 'react';
import { LOCAL_BUSINESS_JSONLD } from '../seo/site';

const SCRIPT_ID = 'local-business-jsonld';

export function LocalBusinessJsonLd() {
  useLayoutEffect(() => {
    let script = document.getElementById(SCRIPT_ID) as HTMLScriptElement | null;
    if (!script) {
      script = document.createElement('script');
      script.id = SCRIPT_ID;
      script.type = 'application/ld+json';
      document.head.appendChild(script);
    }
    script.textContent = JSON.stringify(LOCAL_BUSINESS_JSONLD);
  }, []);

  return null;
}
