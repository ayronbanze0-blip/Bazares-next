// Renderiza TODAS as páginas (layout + página) no servidor com a API simulada. Apanha: imports partidos, props em falta,
// erros no primeiro render, páginas que rebentam quando o backend está em baixo, e metadata inválida.
// Corre: node tools/smoke-render.mjs    (precisa de esbuild, react e react-dom; vêm do npm install)
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { createRequire } from 'node:module';
import { pathToFileURL } from 'node:url';

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const cands = [ROOT, '/opt/npm-tools'];
const req = (m) => { for (const c of cands) { try { return createRequire(path.join(c, 'x.js'))(m); } catch {} } throw new Error(`Falta o módulo ${m}: corre npm install`); };
const esbuild = req('esbuild');
const nodePaths = cands.map((c) => path.join(c, 'node_modules')).filter(fs.existsSync);

const walk = (d, o = []) => { for (const f of fs.readdirSync(d, { withFileTypes: true })) { const p = path.join(d, f.name); f.isDirectory() ? walk(p, o) : f.name === 'page.jsx' && o.push(p); } return o; };
const paginas = walk(path.join(ROOT, 'app')).map((f) => ({ f, rota: '/' + path.relative(path.join(ROOT, 'app'), path.dirname(f)).replace(/\\/g, '/').replace(/^\.$/, '') })).map((x) => ({ ...x, rota: x.rota === '/.' ? '/' : x.rota }));
const params = (rota) => Object.fromEntries([...rota.matchAll(/\[([^\]]+)\]/g)].map((m) => [m[1], 'abc']));

const MODO = process.argv.includes('--anon') ? 'anon' : 'logado';
const stubs = {
  'next/font/google': `const f = () => ({ variable: 'font-x', className: 'font-x', style: {} }); export const Sora = f, Inter = f, Instrument_Sans = f;`,
  'socket.io-client': `export const io = () => ({ on() {}, emit() {}, connect() {}, disconnect() {}, connected: false });`,
  'next/dynamic': `import React from 'react'; export default function dynamic(_f, o = {}) { return function Dinamico() { return o.loading ? React.createElement(o.loading) : null; }; }`,
  'next/link': `import React from 'react'; export default function Link({ href, children, prefetch, replace, scroll, ...r }) { return React.createElement('a', { href: typeof href === 'string' ? href : href?.pathname || '#', ...r }, children); }`,
  'next/navigation': `export const useRouter = () => ({ push() {}, replace() {}, back() {}, refresh() {}, prefetch() {} }); export const usePathname = () => '/'; export const useSearchParams = () => new URLSearchParams(''); export const useParams = () => ({}); export const notFound = () => { const e = new Error('NEXT_NOT_FOUND'); e.digest = 'NEXT_NOT_FOUND'; throw e; }; export const redirect = (u) => { const e = new Error('NEXT_REDIRECT'); e.digest = 'NEXT_REDIRECT;' + u; throw e; };`,
};
const sessaoMock = `import React from 'react';
const user = { id: 'u1', name: 'Teste Silva', email: 't@t.mz', role: '${MODO === 'logado' ? 'ADMIN' : 'SELLER'}', avatarUrl: null, referralCode: 'ABC123' };
const v = { pronto: true, logado: ${MODO === 'logado'}, user: ${MODO === 'logado'} ? user : null, entrar: async () => user, entrarGoogle: async () => user, entrarSocial: async () => user, registar: async () => user, sair: async () => {}, recarregar: async () => user, definirUser() {} };
export const useSession = () => v;
export const SessionProvider = ({ children }) => children;
export const caminhoSeguro = (n, f = '/') => (typeof n === 'string' && n.startsWith('/') && !n.startsWith('//') && !n.includes('\\\\') ? n : f);`;

const gen = `import * as React from 'react'; import { renderToString } from 'react-dom/server';
import Layout, { metadata as lm, viewport as lv } from '${ROOT}/app/layout.jsx';
${paginas.map((p, i) => `import * as P${i} from '${p.f}';`).join('\n')}
export const paginas = [${paginas.map((p, i) => `{ rota: ${JSON.stringify(p.rota)}, mod: P${i}, params: ${JSON.stringify(params(p.rota))} }`).join(',')}];
export { React, renderToString, Layout, lm, lv };`;

const out = path.join(os.tmpdir(), 'sokofy-smoke.mjs');
await esbuild.build({
  stdin: { contents: gen, resolveDir: ROOT, loader: 'jsx' }, bundle: true, external: ['firebase/*'], platform: 'node', format: 'esm', outfile: out, jsx: 'automatic', nodePaths, logLevel: 'error',
  loader: { '.js': 'jsx', '.json': 'json' }, define: { 'process.env.NODE_ENV': '"development"' },
  banner: { js: "import { createRequire as __cr } from 'node:module'; const require = __cr(import.meta.url);" },
  plugins: [{ name: 'sokofy', setup(b) {
    b.onResolve({ filter: /^@\// }, (a) => { const base = path.join(ROOT, a.path.slice(2)); const m = (MODO && a.path === '@/lib/session') ? { path: 'sessao', namespace: 'mock' } : null; if (m) return m; for (const c of [base, base + '.js', base + '.jsx', base + '.json', path.join(base, 'index.js'), path.join(base, 'index.jsx')]) if (fs.existsSync(c) && fs.statSync(c).isFile()) return { path: c }; return { errors: [{ text: 'não resolve ' + a.path }] }; });
    b.onResolve({ filter: /^(\.\/|\.\.\/)session$/ }, (a) => (a.importer.includes(`${path.sep}lib${path.sep}`) ? undefined : { path: 'sessao', namespace: 'mock' }));
    b.onResolve({ filter: /^(next\/(link|navigation|dynamic|font\/google)|socket\.io-client)$/ }, (a) => ({ path: a.path, namespace: 'stub' }));
    b.onLoad({ filter: /.*/, namespace: 'stub' }, (a) => ({ contents: stubs[a.path], loader: 'jsx', resolveDir: ROOT }));
    b.onLoad({ filter: /.*/, namespace: 'mock' }, () => ({ contents: sessaoMock, loader: 'jsx', resolveDir: ROOT }));
    b.onLoad({ filter: /\.css$/ }, () => ({ contents: '', loader: 'js' }));
  } }],
});

// ---- API simulada: um "super-objecto" com todas as formas que o código lê ----
const U = { id: 'u1', name: 'Ana Teste', username: 'ana', email: 'ana@t.mz', avatarUrl: null, role: 'SELLER', isPremium: false, createdAt: '2026-01-01T00:00:00Z', bazar: null };
const IMG = [{ id: 'i1', url: 'https://res.cloudinary.com/x/image/upload/v1/a.jpg' }];
const B = { id: 'b1', slug: 'loja-teste', name: 'Loja Teste', category: 'Moda', location: 'Maputo, Maputo', description: 'Descrição', logoUrl: null, bannerUrl: null, seller: { id: 'u1', rating: 4.5, ratingCount: 3, isPremium: false, verifiedSeller: true }, _count: { products: 2 }, products: [] };
const P = { id: 'p1', slug: 'produto-teste', name: 'Produto Teste', price: 1500, stock: 5, description: 'Boa descrição do produto', category: 'Moda', images: IMG, location: 'Maputo', rating: 4, ratingCount: 2, createdAt: '2026-01-01T00:00:00Z', bazar: B, bazarId: 'b1', sellerId: 'u1', variants: [], reviews: [] };
B.products = [{ ...P, bazar: { id: 'b1', name: 'Loja Teste', slug: 'loja-teste' } }]; P.bazar = { ...B, products: [] }; // sem ciclos: o JSON.stringify da resposta simulada falharia
const O = { id: 'o1', status: 'PENDENTE', total: 1500, createdAt: '2026-01-01T00:00:00Z', buyerId: 'u1', buyerName: 'Ana', buyerPhone: '841234567', address: 'Rua 1', items: [{ id: 'it1', productId: 'p1', qty: 1, unitPrice: 1500, name: 'Produto Teste', product: P }] };
const A = { id: 'a1', text: 'Olá mundo', createdAt: '2026-01-01T00:00:00Z', images: IMG };
const R = { id: 'r1', videoUrl: 'https://x/y.mp4', caption: 'Reel', likeCount: 2, commentCount: 1, bazar: B };
const C = { id: 'c1', status: 'OPEN', name: 'Comunidade', slug: 'comunidade', memberCount: 3, members: [U], posts: [A], image: null };
const ctn = { id: 'ct1', user: U, otherUser: U, lastMessage: { text: 'oi', createdAt: '2026-01-01T00:00:00Z' }, unread: 0 };
const SUP = {
  user: U, users: [U], product: P, products: [P], bazar: B, bazars: [B], order: O, orders: [O], ranking: [{ rank: 1, bazar: B, salesCount: 3, tier: 'OURO' }], period: 'Dezembro',
  transactions: [{ id: 't1', type: 'DEPOSIT', description: 'Depósito', amount: 100, createdAt: '2026-01-01T00:00:00Z' }], announcements: [A], announcement: A, posts: [A], reels: [R], reel: R,
  comments: [{ id: 'cm1', text: 'Bom', user: U, createdAt: '2026-01-01T00:00:00Z' }], notifications: [{ id: 'n1', title: 'Olá', body: 'Teste', link: 'order-detail.html?id=o1', read: false, createdAt: '2026-01-01T00:00:00Z' }],
  conversations: [ctn], conversation: ctn, messages: [{ id: 'm1', text: 'oi', senderId: 'u1', createdAt: '2026-01-01T00:00:00Z' }], communities: [C], groups: [C], community: C, group: C,
  friends: [U], requests: [], suggestions: [U], items: [{ id: 'it1', qty: 1, product: P }], cart: { items: [{ id: 'it1', qty: 1, product: P }] }, favorites: [P], addresses: [], zones: [], coupons: [], banners: [], logs: [], reports: [], disputes: [],
  categories: [{ category: 'Moda', count: 3 }], stats: { totalSales: 100, products: 2, directReferrals: 1 }, overview: { users: 10, products: 4 }, referralCode: 'ABC123', balance: 100, available: 100, wallet: { balance: 100 }, count: 0,
  sessions: [], features: {}, meta: { page: 1, pages: 1, total: 1 }, timeline: [{ status: 'PENDENTE', createdAt: '2026-01-01T00:00:00Z' }],
};
const modoApi = { mode: 'ok' };
globalThis.fetch = async (url, init = {}) => {
  if (modoApi.mode === 'down') throw new TypeError('fetch failed');
  const u = String(url); const m = (init.method || 'GET').toUpperCase();
  if (modoApi.mode === 'notfound' && /\/(products|bazars|users|communities|groups|orders)\/[^/?]+(\?|$)/.test(u)) return new Response(JSON.stringify({ message: 'Não encontrado' }), { status: 404, headers: { 'content-type': 'application/json' } });
  return new Response(JSON.stringify({ success: true, data: SUP, ...SUP }), { status: 200, headers: { 'content-type': 'application/json' } });
};

const mod = await import(pathToFileURL(out).href);
const { React, renderToString, Layout } = mod;
const el = React.createElement;
let falhas = 0, esperadas = 0, ok = 0;
const resultado = [];
async function tenta(p, modo, sp = {}) {
  modoApi.mode = modo;
  try {
    const m = p.mod; let nome = '';
    if (m.generateMetadata) { const md = await m.generateMetadata({ params: Promise.resolve(p.params), searchParams: Promise.resolve(sp) }); if (md && md.title === undefined && !md.robots) throw new Error('generateMetadata sem título'); }
    const arvore = await m.default({ params: Promise.resolve(p.params), searchParams: Promise.resolve(sp) });
    const html = renderToString(el(Layout, null, arvore));
    if (!/<main/.test(html)) throw new Error('sem <main> no HTML');
    if (/undefined|\[object Object\]|NaN/.test(html.replace(/<script[\s\S]*?<\/script>/g, '').replace(/<style[\s\S]*?<\/style>/g, '').replace(/<[^>]+>/g, ' '))) throw new Error('texto visível com "undefined"/"[object Object]"/"NaN"');
    return { estado: 'ok', tam: html.length };
  } catch (e) {
    if (e?.digest === 'NEXT_NOT_FOUND') return { estado: modo === 'notfound' ? 'ok' : 'notfound' };
    if (e?.digest?.startsWith?.('NEXT_REDIRECT')) return { estado: 'ok' };
    return { estado: 'erro', msg: (e?.stack || (typeof e === 'object' ? JSON.stringify(e) : String(e))).split('\n').slice(0, 3).join(' | ') };
  }
}
const spPorRota = { '/produtos': { q: 'x', categoria: 'moda', pagina: '1' }, '/pesquisa': { q: 'telemóvel' }, '/verificar-email': { email: 'a@b.mz' }, '/checkout': { produto: 'p1', qtd: '1' }, '/encomendas': { vista: 'compras' }, '/entrar': { next: '/perfil' } };
for (const p of mod.paginas) {
  const sp = spPorRota[p.rota] || {};
  const r1 = await tenta(p, 'ok', sp);
  const r2 = await tenta(p, 'down', sp);
  const r3 = p.rota.includes('[') ? await tenta(p, 'notfound', sp) : { estado: 'ok' };
  const linha = { rota: p.rota, normal: r1, api_em_baixo: r2, nao_encontrado: r3 };
  resultado.push(linha);
  if (r1.estado !== 'ok') { falhas++; console.log(`FALHA  ${p.rota}  [normal] ${r1.estado} ${r1.msg || ''}`); }
  else if (r2.estado === 'erro') { esperadas++; console.log(`aviso  ${p.rota}  [API em baixo] lança erro (vai para error.jsx): ${(r2.msg || '').slice(0, 110)}`); }
  else ok++;
  if (r3.estado === 'erro') { falhas++; console.log(`FALHA  ${p.rota}  [404] ${r3.msg}`); }
}
console.log(`\nmodo ${MODO}: ${mod.paginas.length} páginas · ${ok} limpas · ${esperadas} lançam com a API em baixo · ${falhas} falhas`);
process.exit(falhas ? 1 : 0);
