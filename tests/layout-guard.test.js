// Guarda de layout (porta de tests/layout-guard.test.js do vanilla): falha se voltar a entrar código que parte o body no telemóvel.
//   node --test tests/layout-guard.test.js
const { test } = require('node:test');
const assert = require('assert');
const fs = require('fs'), path = require('path');
const root = path.join(__dirname, '..');
const files = [];
(function walk(d) { for (const f of fs.readdirSync(d)) {
  if (['node_modules', '.next', 'tests', 'tools', 'public', '.git'].includes(f)) continue;
  const p = path.join(d, f);
  if (fs.statSync(p).isDirectory()) walk(p); else if (/\.(css|jsx?)$/.test(f)) files.push(p);
} })(root);
const rel = (f) => path.relative(root, f);
const soltoFr = (v) => /(^|[\s(,'"])\d*\.?\d+fr\b/.test(v.replace(/minmax\([^)]*\)/g, ''));

test('grid com "fr" solto alarga a coluna: tem de ser minmax(0,Nfr)', () => {
  const erros = [];
  for (const f of files) {
    const s = fs.readFileSync(f, 'utf8');
    for (const m of s.matchAll(/grid-template-columns\s*:\s*([^;}"'`]+)/g)) if (soltoFr(m[1])) erros.push(`${rel(f)}: ${m[1].trim()}`);
    for (const m of s.matchAll(/gridTemplateColumns\s*:\s*['"`]([^'"`]+)['"`]/g)) if (soltoFr(m[1])) erros.push(`${rel(f)}: ${m[1].trim()}`);
  }
  assert.deepStrictEqual(erros, []);
});

test('tira que rola (overflow-x:auto) não pode ter justify-content:center', () => {
  const erros = [];
  for (const f of files) {
    const s = fs.readFileSync(f, 'utf8');
    for (const m of s.matchAll(/[^{};"'`]*(?:overflow-x\s*:\s*(?:auto|scroll)[^{};"'`]*justify-content\s*:\s*center|justify-content\s*:\s*center[^{};"'`]*overflow-x\s*:\s*(?:auto|scroll))[^{};"'`]*/g)) erros.push(`${rel(f)}: ${m[0].trim().slice(0, 90)}`);
    // estilos em linha: o mesmo objecto { ... } com overflowX auto/scroll e justifyContent center
    for (const m of s.matchAll(/\{[^{}]*\}/g)) if (/overflowX\s*:\s*['"](?:auto|scroll)['"]/.test(m[0]) && /justifyContent\s*:\s*['"]center['"]/.test(m[0])) erros.push(`${rel(f)}: ${m[0].slice(0, 90)}`);
  }
  assert.deepStrictEqual(erros, []);
});
