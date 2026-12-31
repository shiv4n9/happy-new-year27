import { copyFile, mkdir, readdir } from 'node:fs/promises';
import { join } from 'node:path';
import { assets, publicPath } from './lib/assets.js';

const output = 'dist';
const files = new Map();
for (const item of await readdir('public', { withFileTypes: true })) {
  if (item.isFile() && publicPath.test(`/${item.name}`)) files.set(item.name, join('public', item.name));
}
for (const [url, source] of assets) {
  files.set(url === '/' ? 'index.html' : url.slice(1), source);
}
await mkdir(output, { recursive: true });
for (const item of await readdir(output, { withFileTypes: true })) {
  if (!item.isFile() || !files.has(item.name)) throw new Error(`Unexpected output: ${item.name}. Start with a clean dist directory.`);
}
await Promise.all([...files].map(([name, source]) => copyFile(source, join(output, name))));
console.log(`Built ${files.size} public assets in ${output}.`);
