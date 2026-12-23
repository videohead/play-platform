import { writeFile } from 'node:fs/promises';
const revision = 'd55b9d29da897bc34c00c876cd821a843a0bb9a5';
const response = await fetch(`https://raw.githubusercontent.com/kggalvin/gamebrain/${revision}/graphogram/talk.mjs`);
if (!response.ok) throw new Error(`Graphogram prompts: HTTP ${response.status}`);
await writeFile(new URL('../services/mcp-gateway/src/graphogram-talk.mjs', import.meta.url), await response.text());
console.log('Imported original Graphogram character prompts', revision);