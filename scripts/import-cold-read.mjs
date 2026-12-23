import { build } from 'esbuild';
import { mkdir, writeFile, readFile, readdir } from 'node:fs/promises';
import { dirname, posix } from 'node:path';

const revision = 'd55b9d29da897bc34c00c876cd821a843a0bb9a5';
const base = `https://raw.githubusercontent.com/kggalvin/gamebrain/${revision}/`;
const output = new URL('../apps/browser-shell/public/cold-read/', import.meta.url);
const sources = new Map();
async function download(path) {
  const response = await fetch(new URL(path, base));
  if (!response.ok) throw new Error(`${path}: HTTP ${response.status}`);
  return Buffer.from(await response.arrayBuffer());
}
async function save(path, bytes) {
  const file = new URL(path, output);
  await mkdir(dirname(file.pathname), { recursive: true });
  await writeFile(file, bytes);
}
const result = await build({
  stdin: { contents: "export {FilmStage,foley} from './sherlock-hums/cinema-stage.js'; export {Choir} from './sherlock-hums/choir.js'; export {wigs} from './playtest/green-wear-hair.js'; export {portrait} from './sherlock-hums/wire-art.js';", resolveDir: process.cwd(), loader: 'js' },
  bundle: true, write: false, platform: 'browser', format: 'esm', target: 'es2022',
  plugins: [{ name: 'original-cold-read', setup(builder) {
    builder.onResolve({ filter: /^\.\.?\// }, args => ({ path: posix.normalize(posix.join(args.importer ? posix.dirname(args.importer) : '', args.path.split('?')[0])), namespace: 'original' }));
    builder.onLoad({ filter: /.*/, namespace: 'original' }, async args => {
      if (!/^(sherlock-hums|playtest|graphogram)\//.test(args.path) || /(?:transport|mesh|show|room)\.js$/.test(args.path)) throw new Error(`Unexpected stage dependency: ${args.path}`);
      let contents = (await download(args.path)).toString(); sources.set(args.path, contents);
      if (args.path === 'sherlock-hums/atelier.js') {
        const original = "export const photo=set=>'url(\"./'+sets[set].photo+'.jpg\")'";
        if (!contents.includes(original)) throw new Error('Original photo helper changed');
        contents = contents.replace(original, "export const photo=set=>'url(\"'+new URL('./'+sets[set].photo+'.jpg',import.meta.url).href+'\")'");
      }
      contents = contents.replaceAll("'../playtest/places/", "'./places/");
      return { contents, loader: 'js' };
    });
  } }],
});
await save('stage.mjs', result.outputFiles[0].contents);
const photos = ['verona','train','light','telescope','salon','heath','window','shop','ship','customs'];
for (const name of photos) await save(`${name}.jpg`, await download(`sherlock-hums/${name}.jpg`));
await save('newsroom.png', await download('sherlock-hums/newsroom.png'));
const styles = [];
for (const file of ['stage.css','cold-read.css','comedy-sets.css','camera-view.css']) styles.push((await download(`sherlock-hums/${file}`)).toString());
await save('stage.css', styles.join('\n'));
const hairSource = sources.get('playtest/green-wear-hair.js') ?? '';
const hairIds = [...hairSource.matchAll(/(?:id:\s*|wig\(|hair\()['"]([a-z-]+)['"]/g)].map(match => match[1]);
for (const id of new Set(hairIds)) {
  const path = `playtest/places/hair-${id}.webp`;
  const local = new URL(`../apps/browser-shell/public/green-screen/${path}`, import.meta.url);
  let bytes;
  try { bytes = await readFile(local); } catch { bytes = await download(path); }
  await save(`places/hair-${id}.webp`, bytes);
}
const photoRoot = new URL('../apps/browser-shell/public/green-screen/playtest/green-wear-photos/', import.meta.url);
for (const file of await readdir(photoRoot)) {
  await save(`green-wear-photos/${file}`, await readFile(new URL(file, photoRoot)));
}
await save('SOURCES.json', JSON.stringify({ repository: 'https://github.com/kggalvin/gamebrain', revision, modules: [...sources.keys()], adaptation: 'Photo URL rebased to the local stage module; no upstream transport imported.' }, null, 2) + '\n');
console.log('Imported Cold Read stage', sources.size, 'modules;', hairIds.length, 'hair images');