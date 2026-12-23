import { build } from 'esbuild';
import { createHash } from 'node:crypto';
import { readFile, writeFile, copyFile } from 'node:fs/promises';

await build({ entryPoints: ['games/cold-read/client/client.ts'], outfile: 'games/cold-read/dist/client.js', bundle: true, platform: 'browser', format: 'esm', target: 'es2022' });
await build({ entryPoints: ['games/cold-read/src/index.ts'], outfile: 'games/cold-read/runtime.js', bundle: true, platform: 'node', format: 'esm', target: 'es2022', packages: 'external' });
await copyFile('games/cold-read/dist/client.js', 'apps/browser-shell/public/games/cold-read/client.js');
const digest = createHash('sha256').update(await readFile('games/cold-read/dist/client.js')).digest('hex');
const manifestPath = 'games/cold-read/client/manifest.json';
const manifest = JSON.parse(await readFile(manifestPath, 'utf8'));
manifest.client.integrity = `sha256-${digest}`;
await writeFile(manifestPath, JSON.stringify(manifest, null, 2) + '\n');
console.log('Cold Read client/runtime bundled:', digest);