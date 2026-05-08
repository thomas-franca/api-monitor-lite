import { createReadStream, existsSync, statSync } from 'node:fs';
import { createServer } from 'node:http';
import { extname, join, normalize } from 'node:path';

const port = Number(process.env.FRONTEND_PORT ?? 4200);
const root = join(
  process.cwd(),
  'frontend',
  'dist',
  'api-monitor-lite-frontend',
  'browser',
);

const contentTypes = {
  '.css': 'text/css; charset=utf-8',
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.map': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
};

function resolvePath(url) {
  const rawPath = decodeURIComponent(new URL(url, `http://localhost:${port}`).pathname);
  const requestedPath = normalize(join(root, rawPath));

  if (!requestedPath.startsWith(root)) {
    return join(root, 'index.html');
  }

  if (existsSync(requestedPath) && statSync(requestedPath).isFile()) {
    return requestedPath;
  }

  return join(root, 'index.html');
}

createServer((request, response) => {
  const filePath = resolvePath(request.url ?? '/');
  const extension = extname(filePath);

  response.setHeader(
    'Content-Type',
    contentTypes[extension] ?? 'application/octet-stream',
  );

  response.setHeader('Cache-Control', 'no-store, max-age=0');

  createReadStream(filePath).pipe(response);
}).listen(port, '127.0.0.1', () => {
  console.log(`API Monitor Lite frontend running at http://localhost:${port}`);
});
