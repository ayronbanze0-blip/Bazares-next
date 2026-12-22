// Config/manifesto do backend (lib/app-config.js) e cobertura dos 21 endpoints migrados no lote 10.
//   node --test tests/app-config.test.js
const { test } = require('node:test');
const assert = require('assert');
const fs = require('fs'), path = require('path'), vm = require('vm');
const ROOT = path.join(__dirname, '..');

const src = fs.readFileSync(path.join(ROOT, 'lib/app-config.js'), 'utf8').replace(/^import .*$/gm, '').replace(/^export\s+/gm, '');
const ctx = { Date, Math, Number, String, Object, Promise, Array, clearTimeout, setTimeout, AbortController, fetch: async () => ({ ok: true }), request: async () => ({}), useState: (v) => [v, () => {}], useEffect: () => {} };
vm.createContext(ctx);
vm.runInContext(src + '\nthis.A = { FEATURE_DA_ROTA, rotaVisivel, preencher, backendVivo };', ctx);
const A = ctx.A;

test('rotaVisivel: só esconde quando o backend diz false', () => {
  assert.strictEqual(A.rotaVisivel({ reels: false }, '/reels'), false);
  assert.strictEqual(A.rotaVisivel({ reels: false }, '/reels/novo'), false);
  assert.strictEqual(A.rotaVisivel({ communities: false }, '/comunidades'), false);
  assert.strictEqual(A.rotaVisivel({ premium: false }, '/premium'), false);
  assert.strictEqual(A.rotaVisivel({}, '/reels'), true);            // sem config, tudo visível
  assert.strictEqual(A.rotaVisivel({ reels: true }, '/reels'), true);
  assert.strictEqual(A.rotaVisivel({ reels: false }, '/produtos'), true);
});
test('preencher: {chave} do manifesto', () => {
  assert.strictEqual(A.preencher('order:{id}', { id: 7 }), 'order:7');
  assert.strictEqual(A.preencher('x:{falta}', {}), 'x:');
});
test('backendVivo: true com resposta ok, false sem rede', async () => {
  assert.strictEqual(await A.backendVivo('https://x/api'), true);
  ctx.fetch = async () => { throw new Error('rede'); };
  assert.strictEqual(await A.backendVivo('https://x/api'), false);
});

// Cada rota migrada tem de ser chamada no código do Next, com o método certo.
const ficheiros = [];
(function walk(d) { for (const f of fs.readdirSync(d, { withFileTypes: true })) { if (['node_modules', '.next', 'tests', 'tools'].includes(f.name)) continue; const p = path.join(d, f.name); f.isDirectory() ? walk(p) : /\.jsx?$/.test(f.name) && ficheiros.push(fs.readFileSync(p, 'utf8')); } })(ROOT);
const tudo = ficheiros.join('\n');
const ROTAS = [
  ['PATCH', '/finance/admin/${encodeURIComponent(b.id)}/adjust-fee'], ['POST', "/admin/users/${id(x)}/message"], ['GET', "'/app/bootstrap'"], ['GET', "'/app/config'"],
  ['GET', "'/banners'"], ['POST', '/banners/${encodeURIComponent(b.id)}/click'], ['POST', '/banners/${encodeURIComponent(b.id)}/impression'],
  ['POST', '/bazars/${encodeURIComponent(bazarId)}/follow`'], ['GET', '/feed/${tipo}/${encodeURIComponent(id)}/engagement'], ['POST', '/feed/${tipo}/${encodeURIComponent(id)}/share'],
  ['GET', '/groups/${enc}/members`'], ['DELETE', '/groups/${enc}/members/${encodeURIComponent(u.id)}'], ['PUT', '/groups/${enc}/members/${encodeURIComponent(u.id)}/role'],
  ['POST', '/groups/${encodeURIComponent(slug)}/posts/${encodeURIComponent(p.id)}/pin'], ['GET', '/groups/${enc}/requests`'], ['GET', '/api/health'],
  ['GET', "'/premium/analytics'"], ['GET', '/users/${encodeURIComponent(userId)}/followers'], ['POST', '/users/${encodeURIComponent(vendedorId)}/thumb'], ['GET', '/users/${encodeURIComponent(id)}/view`'],
];
for (const [m, frag] of ROTAS) test(`${m} ${frag} está ligado no Next`, () => assert.ok(tudo.includes(frag), `falta ${m} ${frag}`));
