export interface CORSConfig {
  allowedMethods: string;
  allowedHeaders: string;
  maxAge?: string;
}

/**
 * Origins allowed to call the edge functions from a browser.
 * The current public site is gbmmenuiserie.com. The previous
 * gbm-menuiserie.fr hosts stay allowed so an old bookmark still works.
 */
export const PRODUCTION_ORIGINS = [
  "https://www.gbmmenuiserie.com",
  "https://gbmmenuiserie.com",
  "https://www.gbm-menuiserie.fr",
  "https://gbm-menuiserie.fr",
];

const DEV_ORIGINS = [
  "http://localhost:5173",
  "http://localhost:4173",
];

export function isOriginAllowed(origin: string, isDev = false): boolean {
  if (!origin) return false;
  if (PRODUCTION_ORIGINS.includes(origin)) return true;
  if (!isDev) return false;
  if (DEV_ORIGINS.includes(origin)) return true;
  return (
    origin.endsWith(".webcontainer-api.io") ||
    origin.endsWith(".local-credentialless.webcontainer-api.io")
  );
}

/**
 * Reflect the request Origin only when it is on the allowlist.
 * Unknown origins get no Access-Control-Allow-Origin header, so the
 * browser blocks them instead of seeing some other site's origin.
 */
export function createCORSHeaders(
  origin: string,
  config: CORSConfig,
  isDev = false,
): Record<string, string> {
  const headers: Record<string, string> = {
    "Access-Control-Allow-Methods": config.allowedMethods,
    "Access-Control-Allow-Headers": config.allowedHeaders,
    "Vary": "Origin",
  };

  if (config.maxAge) {
    headers["Access-Control-Max-Age"] = config.maxAge;
  }

  if (isOriginAllowed(origin, isDev)) {
    headers["Access-Control-Allow-Origin"] = origin;
  }

  return headers;
}
