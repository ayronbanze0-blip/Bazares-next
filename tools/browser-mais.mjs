// Teste em browser real (Chromium headless) do Meu Bazar (painel, assistente, edição) e do motor Mais (cupões, promoções, avaliações).
// A API é simulada (nada sai para a rede). Corre: node tools/browser-mais.mjs   [--ver  para guardar capturas de ecrã em /tmp/sokofy-capturas]
// Precisa de playwright (devDependency opcional) e de um Chromium: npx playwright install chromium. Sem eles, o teste salta com aviso.
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const cands = [ROOT, '/opt/npm-tools'];
const req = (m) => { for (const c of cands) { try { return createRequire(path.join(c, 'x.js'))(m); } catch {} } return null; };
const esbuild = req('esbuild'), pw = req('playwright');
if (!esbuild || !pw) { console.log('SALTADO: falta esbuild ou playwright (npm i -D playwright && npx playwright install chromium).'); process.exit(0); }
const VER = process.argv.includes('--ver'), CAPS = '/tmp/sokofy-capturas';
if (VER) fs.mkdirSync(CAPS, { recursive: true });
const nodePaths = cands.map((c) => path.join(c, 'node_modules')).filter(fs.existsSync);


const entrada = `
import React from 'react';
import { createRoot } from 'react-dom/client';
import MeuBazar from '@/components/forms/MeuBazar';
import { MaisSecao } from '@/components/mais/Mais';
import MeusProdutosView from '@/components/comercio/MeusProdutosView';
import Conversas from '@/components/social/Conversas';
import Conversa from '@/components/social/Conversa';
import OQueFazer from '@/components/mente/OQueFazer';
import CompletudeLoja from '@/components/mente/CompletudeLoja';
import EncomendaView from '@/components/comercio/EncomendaView';
import CheckoutView from '@/components/comercio/CheckoutView';
window.__nav = [];
window.montar = (nome, props = {}) => {
  window.__root && window.__root.unmount();
  window.__root = createRoot(document.getElementById('root'));
  const mapa = { bazar: () => <MeuBazar />, produtos: () => <MeusProdutosView />, conversas: () => <Conversas />, conversa: () => <Conversa id="c1" />, hoje: () => <OQueFazer />,
    completude: () => <CompletudeLoja bazar={props.bazar} />, encomenda: () => <EncomendaView id="o1" />, checkout: () => <CheckoutView produto={props.produto} qtd="1" /> };
  window.__root.render(mapa[nome] ? mapa[nome]() : <MaisSecao id={props.id} />);
};
`;
const stubs = {
  'next/link': `import React from 'react'; export default function Link({ href, children, prefetch, replace, scroll, ...r }) { return React.createElement('a', { href: typeof href === 'string' ? href : '#', ...r }, children); }`,
  'next/navigation': `export const useRouter = () => ({ push: (u) => window.__nav.push(u), replace: (u) => window.__nav.push(u), back() {}, refresh() {}, prefetch() {} }); export const usePathname = () => '/'; export const useSearchParams = () => new URLSearchParams(location.search);`,
};

const sessaoStub = `import React from 'react'; export const useSession = () => ({ pronto: true, logado: true, user: { id: 'u1', role: 'SELLER', isPremium: true, phone: '846761897', location: 'Maputo' } }); export const SessionProvider = ({ children }) => children;`;
const plugin = { name: 'stubs', setup(b) {
  b.onResolve({ filter: /^next\/(link|navigation)$/ }, (a) => ({ path: a.path, namespace: 'stub' }));
  b.onResolve({ filter: /^@\/lib\/session$/ }, () => ({ path: 'sessao', namespace: 'stub' }));
  b.onLoad({ filter: /.*/, namespace: 'stub' }, (a) => ({ contents: a.path === 'sessao' ? sessaoStub : stubs[a.path], loader: 'jsx', resolveDir: ROOT }));
} };
const pacote = await esbuild.build({ stdin: { contents: entrada, resolveDir: ROOT, loader: 'jsx' }, bundle: true, write: false, format: 'iife', platform: 'browser', jsx: 'automatic', nodePaths, alias: { '@': ROOT }, plugins: [plugin], define: { 'process.env.NODE_ENV': '"development"', 'process.env.NEXT_PUBLIC_API_URL': '"https://api.test"' }, logLevel: 'silent' });
const js = pacote.outputFiles[0].text;
const css = ['tokens.css', 'styles/base/01-fundamentos.css', 'styles/base/02-navegacao-hero.css', 'styles/base/03-cartoes-listas.css', 'styles/base/04-carteira-folhas-publicar.css', 'styles/base/05-comercio-movimento.css', 'styles/base/06-premium-social-reels.css', 'styles/base/07-editores-formularios.css', 'styles/base/08-componentes-v2.css', 'styles/base/09-tipografia-compacto.css', 'styles/base/10-carteira.css', 'styles/base/11-responsivo-polimento.css', 'styles/base/12-acabamento.css', 'styles/base/13-feed-facebook.css', 'styles/base/14-media-identidade.css', 'styles/base/15-textos-gestos.css', 'next.css', 'meu-bazar.css'].map((f) => fs.existsSync(path.join(ROOT, 'app', f)) ? fs.readFileSync(path.join(ROOT, 'app', f), 'utf8') : '').join('\n');
const falhas = []; let total = 0;
const ok = (cond, msg) => { total++; if (!cond) { falhas.push(msg); console.log('  ✗', msg); } else console.log('  ✓', msg); };

const browser = await pw.chromium.launch(process.env.PLAYWRIGHT_BROWSERS_PATH || fs.existsSync('/opt/pw-browsers') ? { env: { ...process.env, PLAYWRIGHT_BROWSERS_PATH: process.env.PLAYWRIGHT_BROWSERS_PATH || '/opt/pw-browsers' } } : {});
const ctx = await browser.newContext({ viewport: { width: 390, height: 780 } });
const page = await ctx.newPage();
const erros = []; page.on('pageerror', (e) => erros.push(e.message)); page.on('console', (m) => { if (m.type() === 'error' && !/Failed to load resource|net::ERR/.test(m.text())) erros.push(m.text()); });
page.on('dialog', (d) => d.accept());

const API = { orderPosts: 0, orderCriada: false, fwdPosts: [], msgPosts: [], stockPatches: [], deletes: [], promoDels: [], semLoja: false, puts: [], posts: [], naoSimulados: [], cupoes: [{ id: 'c1', code: 'BEM10', type: 'PERCENT', value: 10, active: true, usedCount: 2, usageLimit: 50 }], coupPosts: [], promoPuts: [], replies: [] };
const bazar = { id: 'b1', slug: 'loja-teste', name: 'Loja Teste', category: 'Moda', description: 'Roupa', location: 'Maputo', phone: '846761897', verified: true, createdAt: '2026-01-10T10:00:00Z', active: true,
  badge: { tier: 'BRONZE', label: 'Bronze' }, monthlySales: 12, monthlySalesTotal: 4500, responseRate: 90, seller: { rating: 4.5, ratingCount: 8 }, _count: { products: 3, orders: 7, pendingOrders: 2 }, followerCount: 5 };
const CORS = { 'access-control-allow-origin': 'http://app.test', 'access-control-allow-credentials': 'true', 'access-control-allow-headers': '*', 'access-control-allow-methods': '*' };
await page.route('https://api.test/**', async (r) => {
  const q = r.request(), u = new URL(q.url()), p = u.pathname.replace(/^\/api/, ''), m = q.method();
  const json = (d, s = 200) => r.fulfill({ status: s, headers: { ...CORS, 'content-type': 'application/json' }, body: JSON.stringify(d) });
  const corpo = () => { try { return JSON.parse(q.postData() || '{}'); } catch { return {}; } };
  if (m === 'OPTIONS') return r.fulfill({ status: 204, headers: CORS });
  if (p === '/bazars/me' && m === 'GET') return API.semLoja ? json({ message: 'sem loja' }, 404) : json({ data: { bazar } });
  if (p === '/bazars/me' && m === 'PUT') { API.puts.push(corpo()); return json({ data: { bazar: { ...bazar, ...corpo() } } }); }
  if (p === '/bazars' && m === 'POST') { API.posts.push(corpo()); API.semLoja = false; return json({ data: { bazar } }, 201); }
  if (p === '/chat' && m === 'GET') return json({ data: { chats: [
    { id: 'c1', other: { id: 'u2', name: 'Ana' }, lastMessage: { text: 'Olá, tudo bem?', createdAt: '2026-12-16T10:00:00Z' }, unread: 2 },
    { id: 'c2', other: { id: 'u3', name: 'Bruno' }, lastMessage: { text: '↪ Preço?\nSão 500 MT', createdAt: '2026-12-15T10:00:00Z' }, unread: 0 },
    { id: 'c3', other: { id: 'u4', name: 'Carla' }, lastMessage: { text: 'Obrigada', createdAt: '2026-12-14T10:00:00Z' }, unread: 0 } ] } });
  if (p === '/users/blocked') return json({ data: { users: [] } });
  if (p === '/disputes/mine') return json({ data: { disputes: [] } });
  if (p === '/users/presence') return json({ data: { online: {} } });
  if (p === '/chat/c1/messages' && m === 'GET') return json({ data: { messages: [
    { id: 'm1', senderId: 'u2', text: 'Pode pagar fora da app por transferência? Envie-me o código que recebeu.', createdAt: '2026-12-16T09:00:00Z' },
    { id: 'm2', senderId: 'u1', text: 'Prefiro pagar pela app.', createdAt: '2026-12-16T09:05:00Z' } ] } });
  if (p === '/chat/c1/messages' && m === 'POST') { API.msgPosts.push(corpo()); return json({ data: { message: { id: 'm3' } } }, 201); }
  if (/^\/products\/p[12]$/.test(p) && m === 'GET') return json({ data: { product: { id: p.slice(-2), name: p === '/products/p1' ? 'Camisa' : 'Calças', price: 500, stock: p === '/products/p1' ? 0 : 5, active: true, sellerId: 's1', bazar: { id: 'b9', name: 'Loja Teste' }, images: [] } } });
  if (p === '/addresses') return json({ data: { addresses: [] } });
  if (p === '/checkout/quote') return json({ data: { total: 500, subtotal: 500 } });
  if (/^\/delivery-zones\//.test(p)) return json({ data: { zones: [] } });
  if (p === '/orders' && m === 'POST') { API.orderPosts++; API.orderCriada = true; return json({ message: 'Erro interno do servidor' }, 500); }
  if (p === '/chat/c2/messages' && m === 'POST') { API.fwdPosts.push(corpo()); return json({ data: { message: { id: 'm9' } } }, 201); }
  if (p === '/orders/mine') return json({ data: { orders: API.orderCriada ? [{ id: 'o9', status: 'PENDENTE', createdAt: new Date().toISOString(), items: [{ productId: 'p2', qty: 1, name: 'Calças' }], total: 500 }] : [] } });
  if (/^\/orders\/o1$/.test(p)) return json({ data: { order: { id: 'o1', status: 'ENTREGUE', buyerId: 'u1', sellerId: 's9', total: 1000, createdAt: '2026-12-01T10:00:00Z', items: [{ name: 'Camisa', qty: 2, price: 500 }], installmentPlan: { count: 2, paidAmount: 500, totalAmount: 1000 } } } });
  if (/^\/orders\/o1\/timeline$/.test(p)) return json({ data: { timeline: [] } });
  if (/^\/orders\/o1\/receipt$/.test(p)) return json({ data: { receipt: { number: 'R-0001', orderedAt: '2026-12-01T10:00:00Z', seller: { name: 'Loja Teste' }, buyer: { name: 'Ana' }, items: [{ name: 'Camisa', qty: 2, lineTotal: 1000 }], subtotal: 1000, total: 1000, payment: { label: 'Carteira', plan: { count: 2, paidAmount: 500, totalAmount: 1000, installments: [{ number: 1, dueDate: '2026-12-01', amount: 500, status: 'PAID' }, { number: 2, dueDate: '2027-01-01', amount: 500, status: 'PENDING' }] } } } } });
  if (p === '/chat/unread-count') return json({ data: { count: 3 } });
  if (p === '/products/mine') return json({ data: { products: [{ id: 'p1', name: 'Camisa', price: 500, views: 40, stock: 0, images: [] }, { id: 'p2', name: 'Calças', price: 900, views: 10, stock: 4, images: [] }] } });
  if (p === '/reviews' && m === 'GET') return json({ data: { reviews: [{ id: 'r1', rating: 5, comment: 'Excelente', buyer: { name: 'Ana' }, createdAt: '2026-12-01T10:00:00Z' }] } });
  if (/^\/reviews\/r1\/reply$/.test(p) && m !== 'GET') { API.replies.push(corpo()); return json({ data: {}, message: 'Resposta guardada.' }); }
  if (p === '/gamification/me') return json({ data: { level: 3, pointsIntoLevel: 40, pointsForNextLevel: 100, challenges: [{ label: 'Publicar 3 produtos', points: 10, completed: true }] } });
  if (p === '/orders/received') return json({ data: { orders: [{ id: 'o7', status: 'PENDENTE', sellerId: 'u1', buyerId: 'u9', total: 500, createdAt: new Date(Date.now() - 40 * 3600e3).toISOString(), items: [{ name: 'Camisa', qty: 1, price: 500 }] }] } });
  if (/^\/products\/p\d$/.test(p) && m === 'DELETE') { API.deletes.push(p); return json({ data: {} }); }
  if (/^\/products\/p\d\/stock$/.test(p) && m === 'PATCH') { API.stockPatches.push([p, corpo()]); return json({ data: {} }); }
  if (/^\/seller\/promotions\/p2$/.test(p) && m === 'DELETE') { API.promoDels.push(p); return json({ data: {} }); }
  if (p === '/seller/coupons' && m === 'GET') return json({ data: { coupons: API.cupoes } });
  if (p === '/seller/coupons' && m === 'POST') { API.coupPosts.push(corpo()); return json({ data: {}, message: 'Cupão criado.' }, 201); }
  if (/^\/seller\/promotions\/p\d$/.test(p) && m === 'PUT') { API.promoPuts.push(corpo()); return json({ data: {}, message: 'Promoção activa.' }); }
  if (p === '/seller/promotions' && m === 'GET') return json({ data: { promotions: [] } });
  API.naoSimulados.push(m + ' ' + p); return json({ message: 'não simulado: ' + m + ' ' + p }, 404);
});
await page.route('https://unpkg.com/**', (r) => r.abort());
await page.route('https://nominatim.openstreetmap.org/**', (r) => r.fulfill({ status: 200, headers: { 'content-type': 'application/json', 'access-control-allow-origin': '*' }, body: '[]' }));
await page.route('https://res.cloudinary.com/**', (r) => r.fulfill({ status: 200, body: '' }));
await page.route('http://app.test/**', (r) => r.fulfill({ status: 200, headers: { 'content-type': 'text/html' }, body: `<!doctype html><html lang="pt" data-theme="light"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><style>${css}</style></head><body><div id="root" class="nx-wrap"></div></body></html>` }));
await page.addInitScript(() => { window.process = { env: {} }; });
await page.goto('http://app.test/');
await page.addScriptTag({ content: js });
if (!(await page.evaluate(() => typeof window.montar === 'function'))) { console.log('O pacote de teste não arrancou:', erros.join(' | ')); process.exit(1); }

const cap = async (n) => VER && page.screenshot({ path: `/tmp/sokofy-capturas/${n}.png`, fullPage: true });
const montar = async (n, p) => { await page.evaluate(([a, b]) => window.montar(a, b), [n, p]); };

console.log('\nMeu Bazar — painel');
await montar('bazar');
await page.waitForSelector('.mb-idcard', { timeout: 8000 });
await page.waitForFunction(() => document.querySelectorAll('.mb-metric .val')[2]?.textContent === '3', null, { timeout: 8000 }).catch(() => {});
const txt = () => page.evaluate(() => document.body.innerText);
let t = await txt();
ok(/Loja Teste/.test(t) && /Medalha Bronze/.test(t), 'mostra nome e medalha');
ok(/Faltam 18 vendas para Prata/.test(t), 'medalha: faltam 18 vendas para Prata (30 − 12)');
ok(await page.$('svg[aria-label="Vendas dos últimos 30 dias"]'), 'gráfico de vendas desenhado');
ok(/4\D?500\D*MT/.test(await page.textContent('#mb-chart-total')), 'total de vendas do mês (4 500 MT)');
ok((await page.$$eval('.mb-metric .val', (a) => a.map((e) => e.textContent))).join('|') === '5|90%|3|4.5', 'métricas: seguidores 5, respostas 90%, mensagens 3, nota 4.5');
ok(/Camisa/.test(t) && /Excelente/.test(t), 'produto mais visto (Camisa) e última avaliação (Excelente)');
ok(/produto sem stock/.test(t), 'avisa 1 produto esgotado');
ok(/Nível/i.test(t) || await page.$('.mission-card'), 'cartão de nível da loja (gamificação)');
ok(await page.$('.qr-box svg'), 'QR code local desenhado');
ok(await page.$eval('#baz-url', (e) => e.textContent) === 'https://bazares.pages.dev/loja/loja-teste', 'link público da loja');
const hrefs = await page.$$eval('a', (a) => a.map((x) => x.getAttribute('href')));
ok(['/mais/rrev', '/mais/scoup', '/mais/promo', '/mais/zones'].every((h) => hrefs.includes(h)), 'atalhos apontam para as secções do Mais');
await cap('bazar-painel');

console.log('\nMeu Bazar — editar');
await page.click('button[aria-label="Editar Bazar"]');
await page.waitForSelector('.sheet-panel');
await page.fill('#bz-phone', '12345');
await page.fill('#bz-name', 'Lo');
await page.click('.fm-foot .btn-primary');
t = await txt();
ok(/mínimo 3 letras/.test(t) && /Número inválido/.test(t), 'valida nome curto e telefone inválido');
ok(API.puts.length === 0, 'não grava com erros');
await page.fill('#bz-name', 'Loja Nova'); await page.fill('#bz-phone', '84 676 1897'); await page.fill('#bz-pt', 'Promoção de Natal');
await page.click('.fm-foot .btn-primary');
await page.waitForFunction(() => !document.querySelector('.sheet-panel'), null, { timeout: 6000 });
ok(API.puts.length === 1 && API.puts[0].name === 'Loja Nova' && API.puts[0].phone === '84 676 1897' && API.puts[0].promoTitle === 'Promoção de Natal', 'PUT /bazars/me com nome, telefone e banner Premium');
ok(API.puts[0] && !('latitude' in API.puts[0]), 'sem pin no mapa não envia coordenadas');

console.log('\nMeu Bazar — criar (assistente)');
API.semLoja = true;
await montar('bazar');
await page.waitForSelector('.ob-cta', { timeout: 8000 });
await page.click('.ob-cta');
await page.waitForSelector('.sheet-panel');
await page.click('.bw-foot .btn-primary');
ok(/mínimo 3 letras/.test(await txt()) && /Escolha uma categoria/.test(await txt()), 'passo 1 valida nome e categoria');
await page.fill('#bz-name', 'Banca da Maria'); await page.selectOption('#bz-cat', { index: 1 });
await page.click('.bw-foot .btn-primary');
await page.waitForSelector('#bz-phone');
await page.fill('#bz-phone', '999');
await page.click('.bw-foot .btn-primary');
ok(/Número inválido/.test(await txt()), 'passo 2 valida o telefone');
await page.fill('#bz-phone', '84 111 2233');
await page.click('.bw-foot .btn-primary');
await page.waitForSelector('.bw-review');
ok(/Banca da Maria/.test(await txt()) && /\+258 84 111 2233/.test(await txt()), 'passo 3 mostra a revisão');
ok((await page.evaluate(() => localStorage.getItem('bz_bazar_draft') || '')).includes('Banca da Maria'), 'rascunho guardado no telemóvel');
await page.click('.bw-foot .btn-primary');
await page.waitForFunction(() => !document.querySelector('.sheet-panel'), null, { timeout: 6000 });
ok(API.posts.length === 1 && API.posts[0].name === 'Banca da Maria' && API.posts[0].phone === '84 111 2233' && !!API.posts[0].category, 'POST /bazars com os dados do assistente');
ok(!(await page.evaluate(() => localStorage.getItem('bz_bazar_draft'))), 'rascunho apagado depois de criar');

console.log('\nMais — cupões');
await montar('mais', { id: 'scoup' });
await page.waitForSelector('.mx-item', { timeout: 8000 });
ok(/BEM10 — 10%/.test(await txt()), 'lista o cupão existente');
await page.click('.mx-bar .btn-primary');
await page.waitForSelector('.sheet-panel');
await page.fill('#ff-code', 'AB'); await page.fill('#ff-value', '15');
await page.click('.fm-foot .btn-primary');
ok(/entre 3 e 24/i.test(await txt()) && API.coupPosts.length === 0, 'código curto rejeitado sem enviar');
await page.fill('#ff-code', 'NATAL15');
await page.click('.fm-foot .btn-primary');
await page.waitForFunction(() => !document.querySelector('.sheet-panel'), null, { timeout: 6000 });
ok(API.coupPosts.length === 1 && API.coupPosts[0].code === 'NATAL15' && API.coupPosts[0].value === 15 && API.coupPosts[0].type === 'PERCENT', 'POST /seller/coupons com valor numérico e tipo');

console.log('\nMais — promoções e avaliações');
await montar('mais', { id: 'promo' });
await page.waitForSelector('.mx-bar .btn-primary', { timeout: 8000 });
await page.click('.mx-bar .btn-primary');
await page.waitForSelector('#ff-productId');
await page.waitForFunction(() => document.querySelectorAll('#ff-productId option').length > 2);
await page.selectOption('#ff-productId', 'p1'); await page.fill('#ff-salePrice', '400');
await page.click('.fm-foot .btn-primary');
ok(/obrigatório/.test(await txt()) && API.promoPuts.length === 0, 'promoção exige data de fim');
await page.fill('input[type=date]', '2027-01-15');
await page.click('.fm-foot .btn-primary');
await page.waitForFunction(() => !document.querySelector('.sheet-panel'), null, { timeout: 6000 });
ok(API.promoPuts.length === 1 && API.promoPuts[0].salePrice === 400 && /^2027-01-1[45]T/.test(API.promoPuts[0].endsAt) && !('productId' in API.promoPuts[0]), 'PUT /seller/promotions/p1 (produto no caminho, preço e data no corpo)');
await montar('mais', { id: 'rrev' });
await page.waitForSelector('.mx-item', { timeout: 8000 });
await page.click('.mx-act .btn');
await page.waitForSelector('#ff-reply');
await page.fill('#ff-reply', 'Obrigado pela compra!');
await page.click('.fm-foot .btn-primary');
await page.waitForFunction(() => !document.querySelector('.sheet-panel'), null, { timeout: 6000 });
ok(API.replies.length === 1 && API.replies[0].reply === 'Obrigado pela compra!', 'responde a uma avaliação');

console.log('\nOs meus produtos');
await montar('produtos');
await page.waitForSelector('.p-card', { timeout: 8000 });
ok((await page.$$('.p-card')).length === 2, 'mostra os 2 produtos');
ok(/Todos\s*2/.test(await page.textContent('.mp-chips')) && /Esgotados\s*1/.test(await page.textContent('.mp-chips')), 'chips com contagens (Todos 2, Esgotados 1)');
await page.click('.mp-chip:has-text("Esgotados")');
ok((await page.$$('.p-card')).length === 1 && /Camisa/.test(await page.textContent('.p-card')), 'filtro Esgotados deixa só a Camisa');
await page.click('.mp-chip:has-text("Todos")');
await page.click('#mp-card-p2 .mp-promo-btn');
await page.waitForSelector('#pr-sale');
await page.fill('#pr-sale', '1000');
ok(/menor que/.test(await page.textContent('#pr-prev')), 'promoção acima do preço normal é recusada com a razão');
await page.click('.sheet-panel .btn-primary');
ok(API.promoPuts.filter((x) => x.salePrice === 1000).length === 0, 'não envia a promoção inválida');
await page.click('.chip:has-text("-20%")');
ok(/riscado/.test(await page.textContent('#pr-prev')), 'sugestão -20% mostra pré-visualização');
ok(Number(await page.inputValue('#pr-sale')) === 720, 'sugestão -20% de 900 = 720');
await page.click('.sheet-panel .btn-primary');
await page.waitForFunction(() => !document.querySelector('.sheet-panel'), null, { timeout: 6000 });
ok(API.promoPuts.some((x) => x.salePrice === 720 && /T\d\d:\d\d/.test(x.endsAt)), 'PUT /seller/promotions/p2 com preço e fim');
await page.click('#mp-card-p1 .p-kebab');
await page.click('.sheet-panel button:has-text("Marcar como disponível")');
await page.waitForFunction(() => true); await page.waitForTimeout(300);
ok(API.stockPatches.some(([u, b]) => u === '/products/p1/stock' && Object.keys(b).length === 0), 'marcar disponível faz PATCH /stock vazio (alterna)');
await page.click('#mp-card-p2 .p-kebab');
await page.click('.sheet-panel button:has-text("Eliminar")');
ok((await page.$('#mp-card-p2')) === null && /Anular/.test(await txt()), 'eliminar esconde o cartão e oferece Anular');
await page.click('button:has-text("Anular")');
await page.waitForSelector('#mp-card-p2');
await page.waitForTimeout(6500);
ok(API.deletes.length === 0, 'Anular cancela o pedido DELETE');
await page.click('#mp-card-p2 .p-kebab');
await page.click('.sheet-panel button:has-text("Eliminar")');
await page.waitForTimeout(6500);
ok(API.deletes.length === 1 && API.deletes[0] === '/products/p2', 'sem anular, DELETE /products/p2 sai ao fim de 6 s');

console.log('\nMente — início, loja, chat, recibo');
await montar('hoje');
await page.waitForSelector('section[aria-label="O que fazer agora"]', { timeout: 8000 });
ok((await page.$$eval('section[aria-label="O que fazer agora"] a, section[aria-label="O que fazer agora"] div[style*="border-top"]', (a) => a.length)) >= 1, 'O que fazer agora: a Mente sugere acções (encomenda parada, stock…)');
await cap('hoje');
await montar('completude', { bazar: { id: 'b1', sellerId: 'u1', name: 'Loja', category: 'Moda' } });
await page.waitForSelector('text=/Loja \\d+% completa/', { timeout: 6000 });
ok(/Loja \d+% completa/.test(await txt()), 'cartão de completude da loja aparece ao dono');
await montar('completude', { bazar: { id: 'b1', sellerId: 'outro', name: 'Loja' } });
await page.waitForTimeout(300);
ok(!/completa/.test(await txt()), 'e não aparece a quem não é o dono');

await montar('conversas');
await page.waitForSelector('a[href="/conversas/c1"]', { timeout: 8000 });
const ordem = () => page.$$eval('a[href^="/conversas/c"]', (a) => a.map((x) => x.getAttribute('href').split('/').pop()));
ok((await ordem()).join() === 'c1,c2,c3', 'lista as 3 conversas');
ok(/Preço/.test(await page.textContent('a[href="/conversas/c2"]')) === false && /São 500 MT/.test(await page.textContent('a[href="/conversas/c2"]')), 'pré-visualização sem o prefixo de citação');
await page.click('a[href="/conversas/c2"] + button');
await page.click('.sheet-panel button:has-text("Fixar no topo")');
ok((await ordem())[0] === 'c2', 'fixar põe a conversa no topo');
ok(((await page.evaluate(() => localStorage.getItem('bz_chat_prefs_v1:u1'))) || '').includes('"pin":true'), 'preferência guardada com a chave do vanilla');
await page.click('a[href="/conversas/c3"] + button');
await page.click('.sheet-panel button:has-text("Arquivar")');
ok(!(await ordem()).includes('c3') && /Arquivadas \(1\)/.test(await txt()), 'arquivar tira do ecrã e mostra "Arquivadas (1)"');
await page.click('button:has-text("Arquivadas (1)")');
ok((await ordem()).join() === 'c3', 'vista de arquivadas mostra só a arquivada');
await page.click('button:has-text("Voltar às conversas")');
await page.click('a[href="/conversas/c2"] + button');
await page.click('.sheet-panel button:has-text("Silenciar")');
await page.click('a[href="/conversas/c2"] + button');
await page.click('.sheet-panel button:has-text("Marcar como não lida")');
ok(/●|Marcada como não lida/.test(await page.innerHTML('a[href="/conversas/c2"]')), 'marcar como não lida mostra o ponto');

await montar('conversa');
await page.waitForSelector('[role=note]', { timeout: 8000 });
ok(/pagar fora/i.test(await page.textContent('[role=note]')) || (await page.$$('[role=note]')).length === 1, 'aviso de burla na mensagem recebida (pagar fora da app)');
ok((await page.$$('[role=note]')).length === 1, 'sem aviso nas mensagens enviadas por mim');
await page.click('button[aria-label="Opções da mensagem"] >> nth=0');
await page.click('.sheet-panel button:has-text("Responder")');
ok(/↪ Pode pagar fora/.test(await page.textContent('[role=status]')), 'barra de resposta mostra a citação');
await page.fill('input[aria-label="Mensagem"]', 'Não, obrigado');
await page.click('button[type=submit]');
await page.waitForTimeout(400);
ok(API.msgPosts.length === 1 && API.msgPosts[0].text.startsWith('↪ Pode pagar fora') && API.msgPosts[0].text.endsWith('\nNão, obrigado'), 'envia "↪ citação\\ntexto" (formato do vanilla)');
await page.click('button[aria-label="Opções da mensagem"] >> nth=1');
await page.click('.sheet-panel button:has-text("Apagar para mim")');
await page.waitForTimeout(200);
ok(!/Prefiro pagar pela app/.test(await txt()) && /m2/.test((await page.evaluate(() => localStorage.getItem('bz_chat_hidden_v1:u1'))) || ''), 'apagar para mim esconde e guarda só no telemóvel');

await page.click('button[aria-label="Opções da mensagem"] >> nth=0');
await page.click('.sheet-panel button:has-text("Encaminhar")');
await page.click('.sheet-panel button:has-text("Bruno")');
await page.waitForTimeout(400);
ok(API.fwdPosts.length === 1 && /pagar fora/.test(API.fwdPosts[0].text), 'encaminhar envia o texto para outra conversa');

await montar('encomenda');
await page.waitForSelector('button:has-text("Ver recibo")', { timeout: 8000 });
ok(/Pago em prestações/.test(await txt()) && /pago 500/.test((await txt()).replace(/\u00a0/g, ' ')), 'encomenda mostra o resumo das prestações');
await page.click('button:has-text("Ver recibo")');
await page.waitForSelector('#recibo-conteudo');
t = (await txt()).replace(/\u00a0/g, ' ');
ok(/Recibo #R-0001/.test(t) && /Prestações \(2\)/.test(t) && /#2 · /.test(t) && /Por pagar/.test(t) && /Paga/.test(t), 'recibo com as 2 prestações e os estados');

console.log('\nCheckout — Mente');
await montar('checkout', { produto: 'p1' });
await page.waitForSelector('form', { timeout: 8000 });
await page.getByLabel('Nome de quem recebe').fill('Ana Silva'); await page.getByLabel('Telefone').fill('84 676 1897'); await page.getByLabel('Morada').fill('Av. 24 de Julho 100');
await page.click('button[type=submit]');
await page.waitForTimeout(500);
ok(API.orderPosts === 0 && /(esgotad|stock|dispon)/i.test(await txt()), 'produto sem stock: a Mente avisa antes de enviar e não faz POST /orders');
await montar('checkout', { produto: 'p2' });
await page.waitForSelector('form', { timeout: 8000 });
await page.getByLabel('Nome de quem recebe').fill('Ana Silva'); await page.getByLabel('Telefone').fill('84 676 1897'); await page.getByLabel('Morada').fill('Av. 24 de Julho 100');
await page.waitForTimeout(800);
await page.click('button[type=submit]');
await page.waitForFunction(() => window.__nav.some((u) => /\/encomendas\/o9/.test(u)), null, { timeout: 12000 });
ok(true, 'servidor falhou (500) mas a encomenda existia: segue para /encomendas/o9');
ok(API.orderPosts === 1, 'sem encomenda duplicada: só 1 POST /orders (a Mente verificou antes de repetir)');

ok(erros.length === 0, 'sem erros na consola' + (erros.length ? ': ' + erros.slice(0, 3).join(' | ') : ''));
ok(API.naoSimulados.length === 0, 'todos os pedidos estavam simulados' + (API.naoSimulados.length ? ': ' + [...new Set(API.naoSimulados)].join(', ') : ''));
await browser.close();
console.log(`\n${total - falhas.length}/${total} verificações OK`);
process.exit(falhas.length ? 1 : 0);
