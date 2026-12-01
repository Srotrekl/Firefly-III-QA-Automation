// A minimal web server for the built dashboard, for looking at it locally and for its tests.
// Run: node scripts/serve-site.ts [folder] [port]
import { createReadStream, existsSync, statSync } from 'node:fs';
import { createServer } from 'node:http';
import path from 'node:path';

const folder = path.resolve(process.argv[2] ?? 'site');
const port = Number(process.argv[3] ?? 4173);

const contentTypes: Record<string, string> = {
  '.html': 'text/html; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.png': 'image/png',
  '.svg': 'image/svg+xml',
};

if (!existsSync(path.join(folder, 'index.html'))) {
  process.stderr.write(`No dashboard in ${folder}. Run "npm run dashboard:build" first.\n`);
  process.exit(1);
}

createServer((request, response) => {
  const { pathname } = new URL(request.url ?? '/', 'http://localhost');
  let file = path.join(folder, path.normalize(decodeURIComponent(pathname)));
  if (existsSync(file) && statSync(file).isDirectory()) {
    file = path.join(file, 'index.html');
  }
  // nothing outside the folder is served
  if (!file.startsWith(folder + path.sep) || !existsSync(file)) {
    response.writeHead(404).end('Not found');
    return;
  }
  response.writeHead(200, {
    'content-type': contentTypes[path.extname(file)] ?? 'application/octet-stream',
  });
  createReadStream(file).pipe(response);
}).listen(port, '127.0.0.1', () => {
  process.stdout.write(`Dashboard on http://127.0.0.1:${port}/\n`);
});
