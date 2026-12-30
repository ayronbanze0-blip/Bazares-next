// Guardas do Sokofy Business: ids de folha sem colisões, entradas com ecrã e `abrir()` para ecrãs que existem.
//   node --test tests/business.test.js
const { test } = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs'), path = require('node:path');

const dir = path.join(__dirname, '..', 'components', 'business');
const fontes = fs.readdirSync(dir).map((f) => fs.readFileSync(path.join(dir, f), 'utf8'));
const ids = [];
for (const s of fontes) {
  for (const m of s.matchAll(/export const (?:GESTAO|CRESCER|OPORTUNIDADES|LOCAIS_ECRAS|VENDEDOR|PEDIDOS|CENTRO) = \{([\s\S]*?\n?)\};/g)) {
    for (const k of m[1].matchAll(/(?:^\s*|[,{]\s*|\n\s*)'?([a-z][a-z-]*)'?: \{ titulo/g)) ids.push(k[1]);
  }
}

test('nenhum id de folha é declarado duas vezes (um ecrã tapava o outro)', () => {
  assert.ok(ids.length > 60, `só ${ids.length} ecrãs lidos`);
  assert.deepStrictEqual(ids.filter((x, i) => ids.indexOf(x) !== i), []);
});

test('cada entrada do centro e cada abrir() aponta para um ecrã', () => {
  const indice = fs.readFileSync(path.join(dir, 'indice.js'), 'utf8');
  const entradas = [...indice.split('export const SECCOES')[1].matchAll(/\['([a-z-]+)', '[a-zA-Z]+', '/g)].map((m) => m[1]);
  assert.deepStrictEqual(entradas.filter((x, i) => entradas.indexOf(x) !== i), [], 'entradas repetidas no centro');
  const chamadas = fontes.flatMap((s) => [...s.matchAll(/abrir\('([a-z-]+)'/g)].map((m) => m[1]));
  assert.deepStrictEqual([...new Set([...entradas, ...chamadas])].filter((x) => !ids.includes(x)), []);
});
