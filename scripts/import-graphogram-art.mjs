import { build } from 'esbuild';
import { writeFile } from 'node:fs/promises';

const revision = 'd55b9d29da897bc34c00c876cd821a843a0bb9a5';
const base = `https://raw.githubusercontent.com/kggalvin/gamebrain/${revision}/graphogram/`;
const allowed = new Set(['people.js', 'wireframe.js', 'panorama.js', 'interior.js']);
const result = await build({
  stdin: {
    contents: "export { portrait } from './people.js'; export { circleLayout, drawFields, unit, mix } from './panorama.js'; export { interior, drawRoom } from './interior.js';",
    resolveDir: process.cwd(), sourcefile: 'graphogram-art', loader: 'js',
  },
  bundle: true, write: false, format: 'esm', platform: 'browser', target: 'es2022',
  plugins: [{
    name: 'pinned-graphogram-art',
    setup(builder) {
      builder.onResolve({ filter: /^\.\// }, args => {
        const filename = args.path.replace(/^\.\//, '').split('?')[0];
        if (!allowed.has(filename)) throw new Error(`Unexpected Graphogram dependency: ${filename}`);
        return { path: filename, namespace: 'upstream' };
      });
      builder.onLoad({ filter: /.*/, namespace: 'upstream' }, async args => {
        const response = await fetch(new URL(args.path, base));
        if (!response.ok) throw new Error(`Upstream ${args.path}: HTTP ${response.status}`);
        return { contents: await response.text(), loader: 'js' };
      });
    },
  }],
});
await writeFile(new URL('../games/graphogram/client/art.mjs', import.meta.url), result.outputFiles[0].contents);
console.log(`Bundled original Graphogram artwork at ${revision}`);