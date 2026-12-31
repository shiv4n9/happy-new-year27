import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { extname, join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { assets, publicPath } from './lib/assets.js';
import { attachRooms } from './lib/live.js';
import { localProfiles, memoryVisits } from './lib/local.js';

const root = fileURLToPath(new URL('.', import.meta.url));
const types = { '.js': 'text/javascript', '.css': 'text/css', '.html': 'text/html', '.svg': 'image/svg+xml', '.woff2': 'font/woff2' };

async function serve(req, res) {
  const url = req.url.split('?')[0];
  const file = assets.get(url) || (publicPath.test(url) && `public${url}`);
  if (!file || req.method !== 'GET') return res.writeHead(404).end('Not found');
  try {
    const body = await readFile(join(root, file));
    res.writeHead(200, {
      'Content-Type': types[extname(file)],
      'Cache-Control': assets.has(url) && url !== '/' ? 'public, max-age=86400' : 'no-cache',
      'Referrer-Policy': 'no-referrer',
      'X-Content-Type-Options': 'nosniff'
    });
    res.end(body);
  } catch (error) {
    if (error.code === 'ENOENT') return res.writeHead(404).end('Not found');
    console.error('Could not serve the requested asset:', error.code);
    res.writeHead(500).end('Could not load asset');
  }
}

export function islandServer(directory = process.env.ISLANDS_DIR || join(root, '.islands')) {
  return attachRooms(createServer(serve), {
    path: '/live', profiles: localProfiles(directory), visits: memoryVisits()
  });
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const port = Number(process.env.PORT || 3000);
  const host = process.env.HOST || '127.0.0.1';
  islandServer().listen(port, host, () => console.log(`Midnight Island: http://${host}:${port}`));
}
