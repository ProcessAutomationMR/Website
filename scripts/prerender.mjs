/**
 * Build-time prerender for GitHub Pages.
 *
 * Vite emits the SPA into dist/. This script visits every public route in
 * headless Chrome, saves the rendered HTML to dist/<route>/index.html, then
 * publishes dist/ to docs/ (the branch GitHub Pages serves).
 *
 * Routes come from the React router plus Supabase (categories, subcategories
 * that have projects, and products). A new project, category or subcategory
 * is not a real file until this script runs again — schedule `npm run build`
 * or run it on demand after content changes.
 */
import fs from 'node:fs';
import path from 'node:path';
import { chromium } from 'playwright-core';
import { startStaticServer } from './serve-pages.mjs';
import {
  CATEGORIES,
  NOT_FOUND_PAGE,
  SITE_ORIGIN,
  canonicalUrl,
  LEGACY_REDIRECTS,
  projectPath,
  projectSlugMap,
  subcategorySlugMap,
} from '../src/seo/site.ts';

const DIST = path.resolve('dist');
const DOCS = path.resolve('docs');
const CHROME = process.env.CHROME_PATH || '/usr/bin/google-chrome';
const CONCURRENCY = 3;

function loadEnvFile(file) {
  if (!fs.existsSync(file)) return;
  for (const line of fs.readFileSync(file, 'utf8').split('\n')) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith('#')) continue;
    const index = trimmed.indexOf('=');
    if (index === -1) continue;
    const key = trimmed.slice(0, index).trim();
    let value = trimmed.slice(index + 1).trim();
    if ((value.startsWith('"') && value.endsWith('"')) || (value.startsWith("'") && value.endsWith("'"))) {
      value = value.slice(1, -1);
    }
    if (!process.env[key]) process.env[key] = value;
  }
}

loadEnvFile('.env.production');
loadEnvFile('.env');
loadEnvFile('.env.local');

const supabaseUrl = process.env.VITE_SUPABASE_URL;
const supabaseKey = process.env.VITE_SUPABASE_ANON_KEY;
if (!supabaseUrl || !supabaseKey) {
  console.error('VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY are required to enumerate routes.');
  process.exit(1);
}

function normalizeHtml(html, port) {
  let output = html;
  if (!output.toLowerCase().startsWith('<!doctype')) {
    output = `<!doctype html>\n${output}`;
  }
  output = output.replaceAll(`http://127.0.0.1:${port}`, '');
  output = output.replaceAll(`http://localhost:${port}`, '');
  return output;
}

function writeAtomic(file, contents) {
  fs.mkdirSync(path.dirname(file), { recursive: true });
  const temporary = `${file}.tmp`;
  fs.writeFileSync(temporary, contents);
  fs.renameSync(temporary, file);
}

function writeRoute(route, html) {
  if (route === '/') {
    writeAtomic(path.join(DIST, 'index.html'), html);
    return;
  }
  const dir = path.join(DIST, route.replace(/^\/+/, ''));
  writeAtomic(path.join(dir, 'index.html'), html);
}

async function supabaseGet(query) {
  const response = await fetch(`${supabaseUrl}/rest/v1/${query}`, {
    headers: {
      apikey: supabaseKey,
      Authorization: `Bearer ${supabaseKey}`,
    },
  });
  if (!response.ok) {
    throw new Error(`Supabase ${response.status} for ${query}`);
  }
  return response.json();
}

async function collectRoutes() {
  const [projects, subcategories] = await Promise.all([
    supabaseGet('projects?select=id,title,category_id,subcategory_id'),
    supabaseGet('subcategory?select=id,subcategory,category_id,sort_order&order=sort_order.asc,subcategory.asc'),
  ]);

  const routes = [
    '/',
    '/projects',
    '/contact',
    '/menuisier-sarlat',
    '/menuisier-bordeaux',
    '/menuisier-arcachon',
    '/menuisier-cap-ferret',
    '/menuisier-bergerac',
    '/mentions-legales',
    '/politique-confidentialite',
  ];

  for (const category of CATEGORIES) {
    routes.push(`/category/${category.slug}`);
    const siblings = subcategories.filter((sub) => sub.category_id === category.id);
    const slugMap = subcategorySlugMap(siblings);
    const used = new Set(
      projects
        .filter((project) => project.category_id === category.id && project.subcategory_id)
        .map((project) => project.subcategory_id)
    );
    for (const sub of siblings) {
      if (!used.has(sub.id)) continue;
      const slug = slugMap.get(sub.id);
      if (!slug) continue;
      routes.push(`/category/${category.slug}/${slug}`);
    }
  }

  const slugMap = projectSlugMap(projects);
  for (const project of projects) {
    const slug = slugMap.get(project.id);
    if (!slug) throw new Error(`Missing slug for project ${project.id}`);
    routes.push(`/realisations/${slug}`);
  }

  if (!routes.includes('/category/laquage')) {
    throw new Error('Refusing to build without lowercase /category/laquage');
  }

  return { routes, projects, slugMap };
}

function escapeXml(value) {
  return value
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&apos;');
}

function escapeHtml(value) {
  return value
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;');
}

function redirectHtml({ targetPath, label }) {
  const targetUrl = canonicalUrl(targetPath);
  const safeLabel = escapeHtml(label);
  const safeUrl = escapeHtml(targetUrl);
  return `<!DOCTYPE html>
<html lang="fr">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Redirection | GBM Menuiserie</title>
  <meta http-equiv="refresh" content="0; url=${safeUrl}">
  <link rel="canonical" href="${safeUrl}">
  <meta name="robots" content="noindex, follow">
  <script>window.location.replace(${JSON.stringify(targetUrl)});</script>
</head>
<body>
  <p>Cette page a été déplacée. <a href="${safeUrl}">Continuer vers ${safeLabel}</a>.</p>
</body>
</html>
`;
}

function writeRedirects(projects, slugMap) {
  for (const project of projects) {
    const slug = slugMap.get(project.id);
    if (!slug) throw new Error(`Missing slug for redirect ${project.id}`);
    writeRoute(`/product/${project.id}`, redirectHtml({
      targetPath: projectPath(slug),
      label: project.title,
    }));
  }

  for (const redirect of LEGACY_REDIRECTS) {
    writeRoute(redirect.from, redirectHtml({
      targetPath: redirect.to,
      label: redirect.label,
    }));
  }
}

function writeSitemap(routes) {
  const body = routes
    .map((route) => `  <url><loc>${escapeXml(canonicalUrl(route))}</loc></url>`)
    .join('\n');
  const xml = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${body}\n</urlset>\n`;
  writeAtomic(path.join(DIST, 'sitemap.xml'), xml);
  writeAtomic(
    path.join(DIST, 'robots.txt'),
    `User-agent: *\nAllow: /\n\nSitemap: ${SITE_ORIGIN}/sitemap.xml\n`
  );
}

async function mapPool(items, limit, worker) {
  const results = new Array(items.length);
  let cursor = 0;
  async function run() {
    while (cursor < items.length) {
      const index = cursor;
      cursor += 1;
      results[index] = await worker(items[index], index);
    }
  }
  await Promise.all(Array.from({ length: Math.min(limit, items.length) }, () => run()));
  return results;
}

async function renderRoute(context, origin, port, route) {
  const page = await context.newPage();
  const pageErrors = [];
  page.on('pageerror', (error) => pageErrors.push(String(error)));
  const started = Date.now();
  try {
    await page.goto(`${origin}${route}`, { waitUntil: 'domcontentloaded', timeout: 60000 });
    const expectedCanonical = canonicalUrl(route);
    const timeout = route === '/projects' || route.startsWith('/category') || route.startsWith('/realisations') || route.startsWith('/menuisier-') ? 180000 : 45000;
    await page.waitForFunction((expected) => {
      const canonical = document.querySelector('link[rel="canonical"]')?.getAttribute('href') || '';
      const ready = document.querySelector('[data-page-ready="true"]');
      const header = document.querySelector('header[data-header-ready="true"]');
      const heading = document.querySelector('h1')?.textContent?.trim() || '';
      const lang = document.documentElement.lang;
      return Boolean(ready && header && heading && lang === 'fr' && canonical === expected);
    }, expectedCanonical, { timeout });

    if (route.startsWith('/category') || route === '/projects' || route.startsWith('/realisations') || route.startsWith('/menuisier-')) {
      await page.waitForFunction(() => {
        const images = [...document.querySelectorAll('main img')];
        if (images.length === 0) return true;
        return images.some((image) => image.getAttribute('src'));
      }, { timeout: 30000 });
    }

    if (route.startsWith('/realisations')) {
      await page.waitForFunction(() => {
        const image = document.querySelector('meta[property="og:image"]')?.getAttribute('content') || '';
        return image.includes('/storage/v1/object/public/Photos/') || image.endsWith('/logo.png');
      }, { timeout: 30000 });
    }

    if (route.startsWith('/menuisier-')) {
      await page.waitForFunction(() => document.querySelectorAll('main a[href^="/realisations/"]').length > 0, { timeout: 60000 });
    }

    if (route === '/') {
      await page.waitForFunction(() => {
        const h1 = document.querySelector('h1')?.textContent || '';
        const cityLink = document.querySelector('main a[href="/menuisier-bordeaux/"]');
        const expertiseImg = document.querySelector('main img[alt*="Menuiserie bois"]');
        return h1.includes('Sigoulès') && Boolean(cityLink) && Boolean(expertiseImg);
      }, { timeout: 30000 });
    }

    const html = normalizeHtml(await page.content(), port);
    if (!html.includes('data-page-ready="true"')) {
      throw new Error('rendered HTML has no page-ready marker');
    }
    if (!html.includes('lang="fr"')) {
      throw new Error('rendered HTML is not lang=fr');
    }
    if (!html.includes(expectedCanonical)) {
      throw new Error(`rendered HTML missing canonical ${expectedCanonical}`);
    }
    if (!html.includes('application/ld+json') || !html.includes('HomeAndConstructionBusiness')) {
      throw new Error('rendered HTML missing LocalBusiness JSON-LD');
    }
    if (!html.includes('property="og:title"') || !html.includes('name="twitter:card"')) {
      throw new Error('rendered HTML missing Open Graph or Twitter tags');
    }
    if (!html.includes(`property="og:url" content="${expectedCanonical}"`) && !html.includes(`property="og:url" content="${expectedCanonical.replace(/&/g, '&amp;')}"`)) {
      throw new Error(`rendered HTML missing og:url ${expectedCanonical}`);
    }
    writeRoute(route, html);
    console.log(`prerendered ${route} (${Math.round((Date.now() - started) / 1000)}s)`);
  } catch (error) {
    const shot = path.join('/tmp', `prerender-fail-${route.replace(/[^a-z0-9]+/gi, '_')}.png`);
    await page.screenshot({ path: shot, fullPage: false }).catch(() => {});
    const detail = pageErrors.length ? `\n${pageErrors.join('\n')}` : '';
    throw new Error(`${route}: ${error instanceof Error ? error.message : String(error)}${detail}\nsee ${shot}`);
  } finally {
    await page.close();
  }
}

async function renderNotFound(context, origin, port) {
  const page = await context.newPage();
  try {
    await page.goto(`${origin}/__prerender-not-found__`, { waitUntil: 'domcontentloaded', timeout: 60000 });
    await page.waitForFunction((title) => {
      const heading = document.querySelector('h1')?.textContent || '';
      const robots = document.querySelector('meta[name="robots"]')?.getAttribute('content') || '';
      const canonical = document.querySelector('link[rel="canonical"]');
      return heading.includes('Page introuvable') && document.title === title && robots.includes('noindex') && !canonical;
    }, NOT_FOUND_PAGE.title, { timeout: 30000 });
    const html = normalizeHtml(await page.content(), port);
    writeAtomic(path.join(DIST, '404.html'), html);
    console.log('prerendered 404.html');
  } finally {
    await page.close();
  }
}

function htmlHas(body, snippet) {
  const escaped = snippet
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;');
  return body.includes(snippet) || body.includes(escaped);
}

async function assertResponse(origin, requestPath, status, snippets) {
  const response = await fetch(`${origin}${requestPath}`, { redirect: 'manual' });
  const body = await response.text();
  if (response.status !== status) {
    throw new Error(`${requestPath} status ${response.status}, expected ${status}`);
  }
  for (const snippet of snippets) {
    if (!htmlHas(body, snippet)) {
      throw new Error(`${requestPath} HTML missing ${JSON.stringify(snippet)}`);
    }
  }
  return body;
}

async function verifyStatic(origin, sampleProject) {
  await assertResponse(origin, '/', 200, [
    '<html lang="fr"',
    'GBM Menuiserie | Artisan menuisier à Sigoulès',
    'Menuisier fabricant sur mesure à Sigoulès, Bergerac et Bordeaux',
    'href="/menuisier-bordeaux/"',
    'alt="GBM Menuiserie"',
    '/images/homepage/Menuiserie.webp',
    'https://www.gbmmenuiserie.com/',
    'href="/category/laquage"',
    'HomeAndConstructionBusiness',
    'property="og:title"',
    'name="twitter:card"',
    '10 voie de la Peyre, 24240 Sigoulès',
  ]);
  await assertResponse(origin, '/category/laquage', 200, [
    '<html lang="fr"',
    'Laquage sur mesure | GBM Menuiserie',
    '>Laquage<',
    'https://www.gbmmenuiserie.com/category/laquage/',
    'Le laquage professionnel',
    'HomeAndConstructionBusiness',
    'property="og:title"',
    'name="twitter:card"',
  ]);
  await assertResponse(origin, '/category/menuiserie', 200, [
    'Menuiserie sur mesure | GBM Menuiserie',
    'Chez GBM MENUISERIE, la menuiserie traditionnelle',
  ]);
  await assertResponse(origin, '/category/agencement', 200, [
    'Agencement sur mesure | GBM Menuiserie',
    "Un bon agencement d'intérieur",
  ]);
  await assertResponse(origin, '/category/agencement-magasins', 200, [
    'Agencement de magasins sur mesure | GBM Menuiserie',
    "Vous êtes propriétaire d'un magasin ou d'un restaurant",
  ]);
  await assertResponse(origin, '/category/Laquage', 200, [
    'http-equiv="refresh"',
    'https://www.gbmmenuiserie.com/category/laquage/',
    'noindex, follow',
    'window.location.replace',
  ]);
  await assertResponse(origin, '/category/Laquage/', 200, [
    'https://www.gbmmenuiserie.com/category/laquage/',
    'noindex, follow',
  ]);
  await assertResponse(origin, '/projects', 200, [
    'Nos créations | GBM Menuiserie',
    'Nos Créations',
    'https://www.gbmmenuiserie.com/projects/',
    'href="/realisations/',
  ]);
  await assertResponse(origin, `/realisations/${sampleProject.slug}/`, 200, [
    `${sampleProject.title} | GBM Menuiserie`,
    sampleProject.title,
    `https://www.gbmmenuiserie.com/realisations/${sampleProject.slug}/`,
    '<img',
    'alt="',
    'property="og:image"',
    'property="og:url"',
    'name="twitter:card"',
    'index, follow',
  ]);
  await assertResponse(origin, '/realisations/banque-d-accueil-pour-une-mairie-en-dordogne/', 200, [
    'https://www.gbmmenuiserie.com/realisations/banque-d-accueil-pour-une-mairie-en-dordogne/',
    'index, follow',
  ]);
  await assertResponse(origin, '/realisations/pose-de-terrasse-bois-amenagement-exterieur-sur-mesure/', 200, [
    'https://www.gbmmenuiserie.com/realisations/pose-de-terrasse-bois-amenagement-exterieur-sur-mesure/',
    'index, follow',
  ]);
  await assertResponse(origin, `/product/${sampleProject.id}/`, 200, [
    'http-equiv="refresh"',
    `https://www.gbmmenuiserie.com/realisations/${sampleProject.slug}/`,
    'noindex, follow',
    'window.location.replace',
  ]);
  await assertResponse(origin, '/menuisier-bordeaux', 200, [
    'Menuisier à Bordeaux | GBM Menuiserie',
    'Menuisier à Bordeaux',
    'href="/realisations/',
  ]);
  await assertResponse(origin, '/menuisier-sarlat', 200, ['href="/realisations/']);
  await assertResponse(origin, '/menuisier-arcachon', 200, ['href="/realisations/']);
  await assertResponse(origin, '/menuisier-cap-ferret', 200, ['href="/realisations/']);
  await assertResponse(origin, '/menuisier-bergerac', 200, ['href="/realisations/']);
  await assertResponse(origin, '/creation-pose-dressing-bergerac/', 200, [
    'https://www.gbmmenuiserie.com/realisations/creation-et-pose-de-dressing-a-bergerac/',
    'noindex, follow',
  ]);
  await assertResponse(origin, '/menuisier-sarlat-la-caneda/', 200, [
    'https://www.gbmmenuiserie.com/menuisier-sarlat/',
  ]);
  for (const redirect of LEGACY_REDIRECTS) {
    await assertResponse(origin, `${redirect.from}/`, 200, [
      canonicalUrl(redirect.to),
      'noindex, follow',
      'window.location.replace',
    ]);
  }
  await assertResponse(origin, '/charpentier-bergerac/', 404, ['Page introuvable']);
  await assertResponse(origin, '/charpentier/20260128000269168180026514661758', 404, ['Page introuvable']);
  await assertResponse(origin, '/bordeaux/20260127000441168180022346138785', 404, ['Page introuvable']);
  await assertResponse(origin, '/tutorials/488.html', 404, ['Page introuvable']);
  await assertResponse(origin, '/politique-confidentialite', 200, [
    '10 voie de la Peyre, 24240 Sigoulès',
  ]);
  const missing = await assertResponse(origin, '/cette-page-n-existe-pas', 404, [
    'Page introuvable',
    'noindex',
  ]);
  await assertResponse(origin, '/pas-une-page', 404, [
    'Page introuvable',
    'noindex',
  ]);
  if (missing.includes('<div id="root"></div>')) {
    throw new Error('unknown URL fell back to an empty SPA shell');
  }
  const sitemap = await assertResponse(origin, '/sitemap.xml', 200, [
    'https://www.gbmmenuiserie.com/category/laquage/',
    `https://www.gbmmenuiserie.com/realisations/${sampleProject.slug}/`,
    'https://www.gbmmenuiserie.com/projects/',
  ]);
  if (sitemap.includes('/product/') || LEGACY_REDIRECTS.some((redirect) => sitemap.includes(canonicalUrl(redirect.from)))) {
    throw new Error('sitemap still lists legacy product or redirect URLs');
  }
  if (sitemap.includes('https://www.gbmmenuiserie.com/projects</loc>') || sitemap.includes('https://www.gbmmenuiserie.com/category/laquage</loc>')) {
    throw new Error('sitemap still lists non-root URLs without a trailing slash');
  }
  const privacy = await fetch(`${origin}/politique-confidentialite`).then((response) => response.text());
  if (privacy.includes('ZAE') || privacy.includes('ROC DE LA PEYRE')) {
    throw new Error('privacy policy still contains the old ZAE address');
  }
  await assertResponse(origin, '/robots.txt', 200, [
    'Sitemap: https://www.gbmmenuiserie.com/sitemap.xml',
  ]);
  await assertResponse(origin, '/CNAME', 200, ['www.gbmmenuiserie.com']);
  console.log('static HTTP checks passed');
}

async function verifyBrowser(browser, origin) {
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  await context.route('**/functions/v1/**', (route) => {
    if (route.request().url().includes('/functions/v1/submit-contact')) {
      return route.fallback();
    }
    return route.abort();
  });
  await context.route('**/rest/v1/rpc/**', (route) => route.abort());
  await context.addInitScript(() => {
    localStorage.setItem('cookieConsent', JSON.stringify({
      necessary: true,
      analytics: false,
      timestamp: '2026-01-01T00:00:00.000Z',
    }));
  });

  const page = await context.newPage();
  page.on('dialog', (dialog) => dialog.accept());
  await page.goto(`${origin}/`, { waitUntil: 'domcontentloaded', timeout: 60000 });
  await page.waitForFunction(() => {
    const root = document.getElementById('root');
    return Boolean(root && !document.getElementById('root-live') && root.querySelector('h1'));
  }, { timeout: 60000 });
  await page.evaluate(() => { window.__spa = 'alive'; });
  await page.locator('main a[href="/category/laquage"]').click();
  await page.waitForFunction(() => (document.querySelector('h1')?.textContent || '').includes('Laquage'), { timeout: 60000 });
  const spa = await page.evaluate(() => window.__spa);
  if (spa !== 'alive') {
    throw new Error('category navigation reloaded the document instead of routing in the app');
  }
  if (!page.url().includes('/category/laquage')) {
    throw new Error(`client navigation landed on ${page.url()}`);
  }
  console.log('client-side navigation ok');

  await page.goto(`${origin}/category/Laquage/`, { waitUntil: 'domcontentloaded', timeout: 60000 });
  await page.waitForFunction(() => location.pathname.replace(/\/+$/, '') === '/category/laquage', { timeout: 15000 });
  console.log('case-sensitive Laquage URL redirects to /category/laquage/');

  const blocked = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  await blocked.route('**/*supabase.co/**', (route) => route.abort());
  await blocked.addInitScript(() => {
    localStorage.setItem('cookieConsent', JSON.stringify({
      necessary: true,
      analytics: false,
      timestamp: '2026-01-01T00:00:00.000Z',
    }));
  });
  const blockedPage = await blocked.newPage();
  await blockedPage.goto(`${origin}/realisations/banque-d-accueil-pour-une-mairie-en-dordogne/`, {
    waitUntil: 'domcontentloaded',
    timeout: 60000,
  });
  await blockedPage.waitForFunction(() => {
    const root = document.getElementById('root');
    return Boolean(root && !document.getElementById('root-live') && root.querySelector('h1'));
  }, { timeout: 60000 });
  const blockedState = await blockedPage.evaluate(() => ({
    robots: document.querySelector('meta[name="robots"]')?.getAttribute('content') || '',
    heading: document.querySelector('h1')?.textContent || '',
    canonical: document.querySelector('link[rel="canonical"]')?.getAttribute('href') || '',
  }));
  if (!blockedState.robots.includes('index') || blockedState.robots.includes('noindex')) {
    throw new Error(`realisation page robots became ${blockedState.robots} when Supabase was unreachable`);
  }
  if (blockedState.heading.includes('Page introuvable')) {
    throw new Error('realisation page rendered NotFound while Supabase was unreachable');
  }
  if (!blockedState.heading.includes('temporairement indisponible')) {
    throw new Error(`realisation page heading was ${JSON.stringify(blockedState.heading)} when Supabase was unreachable`);
  }
  if (blockedState.canonical !== 'https://www.gbmmenuiserie.com/realisations/banque-d-accueil-pour-une-mairie-en-dordogne/') {
    throw new Error(`realisation canonical changed to ${blockedState.canonical} when Supabase was unreachable`);
  }
  console.log('realisation page stays indexable when Supabase is unreachable');
  await blocked.close();

  let contact = null;
  await page.route('**/functions/v1/submit-contact', async (route) => {
    contact = {
      method: route.request().method(),
      url: route.request().url(),
      body: route.request().postData() || '',
    };
    await route.abort();
  });
  await page.goto(`${origin}/contact`, { waitUntil: 'domcontentloaded', timeout: 60000 });
  await page.waitForFunction(() => {
    const root = document.getElementById('root');
    return Boolean(root && !document.getElementById('root-live') && root.querySelector('h1') && root.querySelector('form'));
  }, { timeout: 30000 });
  await page.fill('input[name="firstName"]', 'Ada');
  await page.fill('input[name="lastName"]', 'Lovelace');
  await page.fill('input[name="email"]', 'ada@example.com');
  await page.fill('textarea[name="message"]', 'Message de vérification, ne pas traiter.');
  await page.waitForFunction(() => {
    const submit = document.querySelector('button[type="submit"]');
    return Boolean(submit && !submit.disabled);
  }, { timeout: 10000 });
  await page.click('button[type="submit"]');
  const deadline = Date.now() + 15000;
  while (!contact && Date.now() < deadline) {
    await page.waitForTimeout(100);
  }
  if (!contact) {
    throw new Error('contact form did not post to submit-contact');
  }
  if (contact.method !== 'POST' || !contact.url.includes('/functions/v1/submit-contact')) {
    throw new Error(`contact form posted to ${contact.method} ${contact.url}`);
  }
  if (!contact.body.includes('Ada') || !contact.body.includes('ada@example.com')) {
    throw new Error('contact payload is missing the form fields');
  }
  console.log('contact form still posts to submit-contact');
  await context.close();
}

function publishDocs() {
  const cnamePath = path.join(DOCS, 'CNAME');
  const cname = fs.existsSync(cnamePath) ? fs.readFileSync(cnamePath) : Buffer.from('www.gbmmenuiserie.com');
  writeAtomic(path.join(DIST, 'CNAME'), cname);
  writeAtomic(path.join(DIST, '.nojekyll'), '');
  fs.rmSync(DOCS, { recursive: true, force: true });
  fs.cpSync(DIST, DOCS, { recursive: true });
  console.log(`published ${DOCS}`);
}

async function main() {
  if (!fs.existsSync(path.join(DIST, 'index.html'))) {
    console.error('dist/index.html is missing. Run vite build first.');
    process.exit(1);
  }

  const shellHtml = fs.readFileSync(path.join(DIST, 'index.html'), 'utf8');
  if (shellHtml.includes('data-page-ready="true"')) {
    throw new Error('dist/index.html is already prerendered. Run vite build first.');
  }
  const { routes, projects, slugMap } = await collectRoutes();
  console.log(`prerendering ${routes.length} routes`);

  const preview = await startStaticServer({
    root: DIST,
    port: 0,
    mode: 'spa-shell',
    shellHtml,
  });

  const browser = await chromium.launch({
    executablePath: CHROME,
    headless: true,
    args: ['--no-sandbox', '--disable-dev-shm-usage', '--disable-gpu'],
  });
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  await context.addInitScript(() => {
    window.__PRERENDER__ = true;
    localStorage.setItem('cookieConsent', JSON.stringify({
      necessary: true,
      analytics: false,
      timestamp: '2026-01-01T00:00:00.000Z',
    }));
  });

  try {
    await mapPool(routes, CONCURRENCY, (route) => renderRoute(context, preview.origin, preview.port, route));
    await renderNotFound(context, preview.origin, preview.port);
    writeRedirects(projects, slugMap);
    writeSitemap(routes);
    const cnamePath = path.join(DOCS, 'CNAME');
    const cname = fs.existsSync(cnamePath) ? fs.readFileSync(cnamePath) : Buffer.from('www.gbmmenuiserie.com');
    writeAtomic(path.join(DIST, 'CNAME'), cname);
    await context.close();
    await preview.close();

    const pages = await startStaticServer({ root: DIST, port: 0, mode: 'github-pages' });
    try {
      const sample = projects[0];
      const sampleSlug = sample?.id ? slugMap.get(sample.id) : undefined;
      if (!sample?.id || !sample.title || !sampleSlug) throw new Error('No project available to verify a product page');
      await verifyStatic(pages.origin, { ...sample, slug: sampleSlug });
      await verifyBrowser(browser, pages.origin);
    } finally {
      await pages.close();
    }
    publishDocs();
  } finally {
    await browser.close();
  }
}

main().catch((error) => {
  console.error(error instanceof Error ? error.message : error);
  process.exit(1);
});
