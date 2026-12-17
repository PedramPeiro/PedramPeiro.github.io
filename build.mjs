import { readFileSync, writeFileSync, copyFileSync, mkdirSync } from 'node:fs';
import { render, PAGES, pathOf } from './src/template.mjs';

const read = (l) => JSON.parse(readFileSync(new URL(`src/content.${l}.json`, import.meta.url)));
const at = (p) => new URL(p, import.meta.url);

// Both languages must have exactly the same shape. Links and paper-only
// optional keys are part of that shape.
function shape(x, path = '') {
  if (x && typeof x === 'object') return Object.entries(x).flatMap(([k, v]) => shape(v, `${path}/${k}`));
  const slots = String(x).match(/\{\w+\}/g)?.sort().join() ?? '';
  return [`${path} ${slots}`];
}
const en = read('en');
const fr = read('fr');
const [A, B] = [new Set(shape(en)), new Set(shape(fr))];
const diff = [...[...A].filter((k) => !B.has(k)).map((k) => `en only: ${k}`), ...[...B].filter((k) => !A.has(k)).map((k) => `fr only: ${k}`)];
if (diff.length) {
  console.error('The two languages do not match:\n' + diff.join('\n'));
  process.exit(1);
}

// French spacing: no line break before : ; ? ! % $ or inside 13 000.
const nb = (x) => {
  if (typeof x === 'string') return x.replace(/ ([:;?!%$»])/g, '\u00a0$1').replace(/(\d) (\d{3})/g, '$1\u00a0$2').replace(/'/g, '’');
  if (Array.isArray(x)) return x.map(nb);
  if (x && typeof x === 'object') return Object.fromEntries(Object.entries(x).map(([k, v]) => [k, nb(v)]));
  return x;
};
const curl = (x) => JSON.parse(JSON.stringify(x).replace(/'/g, '’'));

mkdirSync(at('docs/assets'), { recursive: true });
for (const c of [curl(en), nb(fr)]) {
  for (const page of PAGES) {
    const dir = `docs/${pathOf(c.lang, page)}`;
    mkdirSync(at(dir), { recursive: true });
    writeFileSync(at(`${dir}index.html`), render(c, page));
  }
}
for (const f of ['style.css', 'model.js', 'game.js', 'icon.svg']) copyFileSync(at(`src/${f}`), at(`docs/assets/${f}`));
writeFileSync(at('docs/.nojekyll'), '');
console.log('Built docs/ in English and French.');
