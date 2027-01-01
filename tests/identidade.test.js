// Guarda da identidade Sokofy (porta de identity-guard do vanilla, adaptada ao Next).
//   node --test tests/identidade.test.js
const { test } = require('node:test');
const assert = require('assert');
const fs = require('fs'), path = require('path');
const root = path.join(__dirname, '..');
const rd = (f) => fs.readFileSync(path.join(root, f), 'utf8');
const lista = (d, re) => { const out = []; (function w(x) { for (const f of fs.readdirSync(path.join(root, x))) { const p = path.join(x, f); if (fs.statSync(path.join(root, p)).isDirectory()) w(p); else if (re.test(f)) out.push(p); } })(d); return out; };

test('R2 marca: azul #00B4FF primário, laranja #FFA101 de destaque, Sora + Inter', () => {
  const css = lista('app/styles/base', /\.css$/).sort().map(rd).join('');
  assert.match(css, /:root:not\(\[data-accent\]\)\{[^}]*--b-500:#00B4FF/i, 'tema por omissão deixou de ter --b-500 = #00B4FF');
  assert.match(css, /--a-500:\s*#FFA101/i);
  assert.match(css, /--f-display:\s*'Sora'/); assert.match(css, /--f-body:\s*'Inter'/);
});
test('R2 marca: o nome Sokofy está no título e no manifesto', () => {
  assert.match(rd('app/layout.jsx'), /Sokofy/);
  const m = JSON.parse(rd('public/manifest.json'));
  assert.match(m.name, /Sokofy/); assert.strictEqual(m.short_name, 'Sokofy');
});
test('R4 body nunca partido: sem body fixo nem width:100vw; html com overflow-x:clip', () => {
  const css = lista('app', /\.css$/).map(rd).join('\n');
  assert.match(css, /html\{overflow-x:clip\}/);
  for (const m of css.matchAll(/(?:^|\})\s*(html|body|html\s*,\s*body)\s*\{([^}]*)\}/g)) {
    assert.doesNotMatch(m[2], /position\s*:\s*fixed/, `${m[1]} com position:fixed`);
    assert.doesNotMatch(m[2], /(^|;)\s*width\s*:\s*100vw/, `${m[1]} com width:100vw`);
  }
});
test('R5 ícones: só SVG — sem emojis (pictogramas) em texto de JSX', () => {
  const EMOJI = /[\u{1F300}-\u{1FAFF}]/u, erros = [];
  for (const f of lista('components', /\.jsx$/).concat(lista('app', /\.jsx$/))) {
    const t = rd(f).replace(/\/\/.*$/gm, '').replace(/\/\*[\s\S]*?\*\//g, '');
    const m = t.match(/>[^<>{}]*([\u{1F300}-\u{1FAFF}])[^<>{}]*</u) || t.match(/(['"`])[^'"`\n]*([\u{1F300}-\u{1FAFF}])[^'"`\n]*\1/u);
    if (m && EMOJI.test(m[0])) erros.push(`${f}: ${m[0].slice(0, 60)}`);
  }
  assert.deepStrictEqual(erros, []);
});
test('R7 sem lixo: nenhum ficheiro em tests/ que não seja teste', () => {
  for (const f of fs.readdirSync(__dirname)) assert.match(f, /\.test\.js$/, `tests/${f}`);
});
