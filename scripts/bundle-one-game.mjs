import { build } from 'esbuild';
import { createHash } from 'node:crypto';
import { readFile, writeFile } from 'node:fs/promises';

const slug = process.argv[2] ?? 'signal-lost';
const base = `games/${slug}`;
await build({
  entryPoints: [`${base}/client/client.ts`],
  outfile: `${base}/dist/client.js`,
  bundle: true, format: 'esm', platform: 'browser', target: 'es2022',
});
const digest = createHash('sha256').update(await readFile(`${base}/dist/client.js`)).digest('hex');
const manifest = JSON.parse(await readFile(`${base}/client/manifest.json`, 'utf8'));
manifest.client.integrity = `sha256-${digest}`;
await writeFile(`${base}/client/manifest.json`, JSON.stringify(manifest, null, 2) + '\n');
console.log(`bundled+stamped ${slug}`, digest.slice(0, 16));
