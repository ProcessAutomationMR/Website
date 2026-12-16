import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.xml': 'application/xml; charset=utf-8',
  '.txt': 'text/plain; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.gif': 'image/gif',
  '.ico': 'image/x-icon',
  '.woff': 'font/woff',
  '.woff2': 'font/woff2',
  '.mp4': 'video/mp4',
  '.webm': 'video/webm',
};

function insideRoot(root, candidate) {
  const normalizedRoot = path.resolve(root);
  const normalized = path.resolve(candidate);
  return normalized === normalizedRoot || normalized.startsWith(normalizedRoot + path.sep);
}

function existingFile(root, requestPath) {
  const decoded = decodeURIComponent(requestPath.split('?')[0].split('#')[0]);
  const rel = decoded.replace(/^\/+/, '');
  if (rel.includes('\0')) return null;
  const base = path.resolve(root, rel);
  if (!insideRoot(root, base)) return null;

  const candidates = decoded.endsWith('/')
    ? [path.join(base, 'index.html')]
    : [base, `${base}.html`, path.join(base, 'index.html')];

  for (const candidate of candidates) {
    if (!insideRoot(root, candidate)) continue;
    if (fs.existsSync(candidate) && fs.statSync(candidate).isFile()) return candidate;
  }
  return null;
}

function sendFile(res, filePath, status = 200) {
  const ext = path.extname(filePath).toLowerCase();
  res.writeHead(status, { 'Content-Type': MIME[ext] || 'application/octet-stream' });
  fs.createReadStream(filePath).pipe(res);
}

/**
 * @param {{ root: string, port?: number, mode: 'spa-shell' | 'github-pages', shellHtml?: string }} options
 */
export function startStaticServer(options) {
  const root = path.resolve(options.root);
  const mode = options.mode;

  const server = http.createServer((req, res) => {
    const urlPath = req.url || '/';
    const file = existingFile(root, urlPath);

    if (mode === 'spa-shell') {
      const pathname = decodeURIComponent(urlPath.split('?')[0]);
      const looksLikeAsset = pathname.startsWith('/assets/') || /\.[a-z0-9]+$/i.test(pathname);
      if (looksLikeAsset) {
        if (!file) {
          res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
          res.end('Not found');
          return;
        }
        sendFile(res, file);
        return;
      }
      res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
      res.end(options.shellHtml || '');
      return;
    }

    if (file) {
      sendFile(res, file, 200);
      return;
    }

    const notFound = path.join(root, '404.html');
    if (fs.existsSync(notFound)) {
      sendFile(res, notFound, 404);
      return;
    }
    res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
    res.end('Not found');
  });

  return new Promise((resolve) => {
    server.listen(options.port ?? 0, '127.0.0.1', () => {
      const address = server.address();
      const port = typeof address === 'object' && address ? address.port : 0;
      resolve({
        port,
        origin: `http://127.0.0.1:${port}`,
        close: () => new Promise((done) => server.close(() => done())),
      });
    });
  });
}

const isDirectRun = process.argv[1] && path.resolve(process.argv[1]) === path.resolve(new URL(import.meta.url).pathname);
if (isDirectRun) {
  const root = path.resolve(process.argv[2] || 'docs');
  const port = Number(process.argv[3] || process.env.PORT || 4173);
  const server = await startStaticServer({ root, port, mode: 'github-pages' });
  console.log(`Serving ${root} at ${server.origin} (GitHub Pages rules)`);
}
