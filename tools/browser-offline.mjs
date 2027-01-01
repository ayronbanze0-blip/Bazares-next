// Teste em browser real da fila de acções offline, da cache de leitura e do analytics. API simulada; corre: node tools/browser-offline.mjs
// Precisa de playwright + Chromium (como tools/browser-criacao.mjs); sem eles, salta com aviso.
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const cands = [ROOT, '/opt/npm-tools'];
const req = (m) => { for (const c of cands) { try { return createRequire(path.join(c, 'x.js'))(m); } catch {} } return null; };
const esbuild = req('esbuild'), pw = req('playwright');
if (!esbuild || !pw) { console.log('SALTADO: falta esbuild ou playwright.'); process.exit(0); }
const nodePaths = cands.map((c) => path.join(c, 'node_modules')).filter(fs.existsSync);

const entrada = `
import React, { useState } from 'react';
import { createRoot } from 'react-dom/client';
import OfflineInit from '@/components/OfflineInit';
import Avisos from '@/components/Avisos';
import PwaStatus from '@/components/PwaStatus';
import BotaoGosto from '@/components/social/BotaoGosto';
import AddToCart from '@/components/AddToCart';
import { request } from '@/lib/api';
import * as fila from '@/lib/fila-acoes';
import * as cache from '@/lib/cache-offline';
import * as an from '@/lib/analytics';
window.lib = { request, fila, cache, an };
window.__sess = { pronto: true, logado: true, user: { id: 'u1', role: 'SELLER' } }; window.__path = '/produto/1';
window.mudarSessao = (s) => { window.__sess = s; window.dispatchEvent(new Event('stub:sess')); };
window.mudarCaminho = (p) => { window.__path = p; window.dispatchEvent(new Event('stub:sess')); };
window.montar = () => { window.__root && window.__root.unmount(); window.__root = createRoot(document.getElementById('root'));
  window.__root.render(<><OfflineInit /><Avisos /><PwaStatus /><BotaoGosto tipo="REEL" id="r1" item={{ likeCount: 3 }} /><AddToCart productId="p1" stock={5} /></>); };
`;
const stubs = {
  '@/lib/session': `import { useEffect, useState } from 'react'; export const useSession = () => { const [s, set] = useState(window.__sess); useEffect(() => { const f = () => set(window.__sess); addEventListener('stub:sess', f); return () => removeEventListener('stub:sess', f); }, []); return s; };`,
  '@/lib/carrinho': `export const useCarrinho = () => ({ adicionar: async () => {} });`,
  'next/link': `import React from 'react'; export default function Link({ href, children, ...r }) { return React.createElement('a', { href: String(href) }, children); }`,
  'next/navigation': `import { useEffect, useState } from 'react'; export const useRouter = () => ({ push() {}, replace() {} }); export const usePathname = () => { const [p, set] = useState(window.__path); useEffect(() => { const f = () => set(window.__path); addEventListener('stub:sess', f); return () => removeEventListener('stub:sess', f); }, []); return p; };`,
};
const plugin = { name: 'stubs', setup(b) {
  b.onResolve({ filter: /^(@\/lib\/(session|carrinho)|next\/(link|navigation))$/ }, (a) => ({ path: a.path, namespace: 'stub' }));
  b.onLoad({ filter: /.*/, namespace: 'stub' }, (a) => ({ contents: stubs[a.path], loader: 'jsx', resolveDir: ROOT }));
} };
const js = (await esbuild.build({ stdin: { contents: entrada, resolveDir: ROOT, loader: 'jsx' }, bundle: true, write: false, format: 'iife', platform: 'browser', jsx: 'automatic', nodePaths, alias: { '@': ROOT }, plugins: [plugin], define: { 'process.env.NODE_ENV': '"development"', 'process.env.NEXT_PUBLIC_API_URL': '"https://api.test"' }, logLevel: 'silent' })).outputFiles[0].text;
const css = ['tokens.css', 'styles/base/01-fundamentos.css', 'styles/base/02-navegacao-hero.css', 'styles/base/03-cartoes-listas.css', 'styles/base/04-carteira-folhas-publicar.css', 'styles/base/05-comercio-movimento.css', 'styles/base/06-premium-social-reels.css', 'styles/base/07-editores-formularios.css', 'styles/base/08-componentes-v2.css', 'styles/base/09-tipografia-compacto.css', 'styles/base/10-carteira.css', 'styles/base/11-responsivo-polimento.css', 'styles/base/12-acabamento.css', 'styles/base/13-feed-facebook.css', 'styles/base/14-media-identidade.css', 'styles/base/15-textos-gestos.css', 'next.css'].map((f) => (fs.existsSync(path.join(ROOT, 'app', f)) ? fs.readFileSync(path.join(ROOT, 'app', f), 'utf8') : '')).join('\n');

const falhas = []; let total = 0;
const ok = (c, m) => { total++; if (!c) { falhas.push(m); console.log('  ✗', m); } else console.log('  ✓', m); };
const dormir = (ms) => new Promise((r) => setTimeout(r, ms));

const browser = await pw.chromium.launch(fs.existsSync('/opt/pw-browsers') ? { env: { ...process.env, PLAYWRIGHT_BROWSERS_PATH: process.env.PLAYWRIGHT_BROWSERS_PATH || '/opt/pw-browsers' } } : {});
const ctx = await browser.newContext({ viewport: { width: 390, height: 780 } });
const page = await ctx.newPage();
const erros = []; page.on('pageerror', (e) => erros.push(e.message));

const API = { offline: false, reacts: [], favs: [], events: [], eventosEstado: 200, reactEstado: 200, notif: [{ id: 'n1', title: 'Olá' }], notifCalls: 0 };
const CORS = { 'access-control-allow-origin': 'http://app.test', 'access-control-allow-credentials': 'true', 'access-control-allow-headers': '*', 'access-control-allow-methods': '*' };
await page.route('https://api.test/**', async (r) => {
  const q = r.request(), p = new URL(q.url()).pathname.replace(/^\/api/, ''), m = q.method();
  const json = (d, s = 200) => r.fulfill({ status: s, headers: { ...CORS, 'content-type': 'application/json' }, body: JSON.stringify(d) });
  if (m === 'OPTIONS') return r.fulfill({ status: 204, headers: CORS });
  if (API.offline) return r.abort('internetdisconnected');
  if (p === '/feed/REEL/r1/react') { API.reacts.push(q.postDataJSON()); return API.reactEstado === 200 ? json({ data: { likeCount: 4, myReaction: q.postDataJSON().value } }) : json({ message: 'Rejeitado' }, API.reactEstado); }
  if (p === '/products/p1/favorite') { API.favs.push(1); return json({ data: { isFavorite: true } }); }
  if (p === '/notifications') { API.notifCalls++; return json({ data: { notifications: API.notif } }); }
  if (p === '/analytics/events') { API.events.push({ corpo: q.postDataJSON(), auth: q.headers().authorization || null }); return json({ ok: true }, API.eventosEstado); }
  return json({ message: 'não simulado ' + p }, 404);
});
await page.route('http://app.test/**', (r) => r.fulfill({ status: 200, headers: { 'content-type': 'text/html' }, body: `<!doctype html><html lang="pt"><head><meta charset="utf-8"><style>${css}</style></head><body><div id="root"></div></body></html>` }));
await page.addInitScript(() => { window.process = { env: {} }; });
await page.goto('http://app.test/'); await page.addScriptTag({ content: js });
const fila = () => page.evaluate(() => JSON.parse(localStorage.getItem('bz_action_queue_v1') || '{}'));
const fila_n = async () => Object.keys(await fila()).length;
const montar = async () => { await page.evaluate(() => { localStorage.clear(); indexedDB.deleteDatabase('bazares-offline'); }); await page.evaluate(() => window.montar()); await page.waitForSelector('button[aria-label="Gostar"]'); };

console.log('\nFila de acções');
await montar();
await page.click('button[aria-label="Gostar"]'); await page.waitForFunction(() => document.querySelector('button[aria-pressed=true]'));
ok(API.reacts.length === 1 && API.reacts[0].value === 1 && (await fila_n()) === 0, 'com rede: o gosto sai logo e a fila fica vazia');
await page.click('button[aria-label="Retirar gosto"]'); await page.waitForFunction(() => !document.querySelector('button[aria-label="Retirar gosto"]'));
API.reacts = []; API.offline = true;
await page.click('button[aria-label="Gostar"]');
await page.waitForSelector('.toast:has-text("o gosto vai ser enviado")', { timeout: 10000 });
let q = await fila(), it = Object.values(q)[0];
ok(Object.keys(q).length === 1 && it.tipo === 'react' && it.payload.value === 1 && it.uid === 'u1' && it.rotulo === 'gosto', `sem rede: gosto guardado na fila com o utilizador (${JSON.stringify(it?.payload)})`);
ok(await page.locator('button[aria-pressed=true]').count() === 1, 'sem rede: o gosto continua visível no ecrã (não reverte)');
await page.evaluate(() => window.dispatchEvent(new Event('offline')));
await page.waitForSelector('.nx-banner--off:has-text("1 ação por enviar")');
ok(true, 'o banner offline mostra "1 ação por enviar"');
API.offline = false; await page.evaluate(() => window.dispatchEvent(new Event('online')));
await page.waitForFunction(() => [...document.querySelectorAll('.toast')].some((a) => a.textContent.includes('sincronizado')), null, { timeout: 8000 });
ok(API.reacts.length === 1 && API.reacts[0].value === 1 && (await fila_n()) === 0, 'ao voltar a rede: reenvia o gosto uma vez e esvazia a fila');

console.log('\nFavoritos (alternância)');
await montar(); API.offline = true;
await page.click('button:has-text("Guardar nos favoritos")');
await page.waitForSelector('.toast:has-text("favorito vai ser guardado")', { timeout: 10000 });
ok((await fila_n()) === 1, 'sem rede: favorito marcado fica na fila');
await page.click('button:has-text("Guardado nos favoritos")');
await page.waitForSelector('.toast:has-text("Alteração anulada")', { timeout: 10000 });
ok((await fila_n()) === 0, 'marcar e desmarcar sem rede anula-se (nada a enviar, para o toggle do servidor não inverter)');
API.offline = false;

console.log('\nIsolamento e limpeza');
await montar();
await page.evaluate(() => { const agora = Date.now(); localStorage.setItem('bz_action_queue_v1', JSON.stringify({
  'react:REEL-r1': { tipo: 'react', payload: { tipo: 'REEL', id: 'r1', value: 1 }, rotulo: 'gosto', uid: 'u2', em: agora },
  'react:velho': { tipo: 'react', payload: { tipo: 'REEL', id: 'r1', value: 1 }, rotulo: 'gosto', uid: 'u1', em: agora - 8 * 864e5 } })); });
API.reacts = []; await page.evaluate(() => window.lib.fila.descarregar());
ok(API.reacts.length === 0 && (await fila_n()) === 0, 'acções de outra conta e com mais de 7 dias são descartadas, nunca enviadas');
await page.evaluate(() => localStorage.setItem('bz_action_queue_v1', JSON.stringify({ 'react:REEL-r1': { tipo: 'react', payload: { tipo: 'REEL', id: 'r1', value: 1 }, rotulo: 'gosto', uid: 'u1', em: Date.now() } })));
API.reactEstado = 422; await page.evaluate(() => window.lib.fila.descarregar());
ok(API.reacts.length === 1 && (await fila_n()) === 0, 'erro de negócio (422): tenta uma vez e descarta (repetir não ajudava)');
API.reactEstado = 200;
await page.evaluate(() => localStorage.setItem('bz_action_queue_v1', JSON.stringify({ 'react:REEL-r1': { tipo: 'react', payload: { tipo: 'REEL', id: 'r1', value: 1 }, rotulo: 'gosto', uid: 'u1', em: Date.now() } })));
API.offline = true; await page.evaluate(() => window.lib.fila.descarregar()); API.offline = false;
ok((await fila_n()) === 1, 'erro de rede: a acção fica na fila para a próxima vez');

console.log('\nCache de leitura offline');
await page.evaluate(() => window.lib.cache.limparTudo());
const ler = () => page.evaluate(async () => { try { const r = await window.lib.request('GET', '/notifications', { params: { limit: 100 }, offline: true }); return { n: r.data.notifications.length, fromCache: !!r.fromCache }; } catch (e) { return { erro: e.networkError ? 'rede' : e.message }; } });
let r1 = await ler(); await dormir(300);
ok(r1.n === 1 && !r1.fromCache, 'com rede: resposta normal (e guardada em segundo plano)');
API.offline = true; r1 = await ler();
ok(r1.n === 1 && r1.fromCache === true, 'sem rede: devolve a última resposta guardada, marcada fromCache');
await page.waitForSelector('.toast:has-text("a mostrar dados guardados")', { timeout: 6000 }); ok(true, 'e avisa que são dados guardados (nunca em silêncio)');
await page.evaluate(() => window.mudarSessao({ pronto: true, logado: true, user: { id: 'u2', role: 'SELLER' } })); await dormir(200);
r1 = await ler();
ok(r1.erro === 'rede', 'outra conta no mesmo aparelho não vê a cache da anterior (falha com erro de rede)');
await page.evaluate(() => window.mudarSessao({ pronto: true, logado: true, user: { id: 'u1', role: 'SELLER' } })); await dormir(200);
r1 = await ler(); ok(r1.fromCache === true, 'voltando à conta original, a cache dela continua lá');
await page.evaluate(() => window.mudarSessao({ pronto: true, logado: false, user: null })); await dormir(500);
const restos = await page.evaluate(() => new Promise((res) => { const o = indexedDB.open('bazares-offline', 1); o.onsuccess = () => { const c = o.result.transaction('snapshots').objectStore('snapshots').count(); c.onsuccess = () => res(c.result); }; o.onerror = () => res(-1); }));
ok(restos === 0 && (await fila_n()) === 0, `terminar a sessão apaga a cache offline e a fila (cache=${restos})`);
API.offline = false;

console.log('\nAnalytics');
await montar(); await page.evaluate(() => window.mudarSessao({ pronto: true, logado: true, user: { id: 'u1', role: 'SELLER' } })); await dormir(300);
await page.evaluate(() => window.mudarCaminho('/produto/1?token=SEGREDO#x')); await dormir(200);
const fa = () => page.evaluate(() => JSON.parse(localStorage.getItem('bazares_an_queue') || '[]'));
let ev = await fa();
ok(ev.length >= 1 && ev.every((e) => e.event === 'page_view') && ev.every((e) => !JSON.stringify(e).includes('SEGREDO')), `page_view registado sem query nem tokens (${ev.length} evento(s), url ${ev[0]?.url})`);
ok(ev[0].user_id === 'u1' && ev[0].user_role === 'SELLER' && ev[0].anon_id && ev[0].session_id && ev[0].timestamp, 'o envelope leva anon_id, session_id, user_id, papel e hora');
await page.evaluate(() => { window.lib.an.pesquisaFeita({ query: '  CAPULANA Azul ' + 'x'.repeat(100), resultsCount: 0 }); window.lib.an.produtoVisto({ id: 'p1', name: 'Capulana', price: 500, stock: 3 }); window.lib.an.registar('evento_inventado', {}); });
ev = await fa(); const pesq = ev.find((e) => e.event === 'search_performed');
ok(pesq && pesq.properties.query.length === 60 && pesq.properties.query.startsWith('capulana azul') && pesq.properties.has_results === false, 'pesquisa truncada a 60 letras, em minúsculas');
ok(!ev.some((e) => e.event === 'evento_inventado') && ev.some((e) => e.event === 'product_viewed'), 'só aceita o vocabulário padronizado de eventos');
await page.evaluate(() => window.lib.an.enviar(false)); await dormir(600);
const enviados = API.events.flatMap((e) => e.corpo.events.map((x) => x.event));
ok(['page_view', 'search_performed', 'product_viewed'].every((n) => enviados.includes(n)) && (await fa()).length === 0 && API.events.every((e) => Array.isArray(e.corpo.events)), `envio em lote: POST /analytics/events com {events:[…]} e fila esvaziada (${enviados.join(', ')})`);
await page.evaluate(() => window.lib.an.pesquisaFeita({ query: 'a' })); API.eventosEstado = 500; await page.evaluate(() => window.lib.an.enviar(false)); await dormir(600);
ok((await fa()).length === 1, 'servidor 500: os eventos ficam na fila para tentar mais tarde');
API.eventosEstado = 422; await page.evaluate(() => window.lib.an.enviar(false)); await dormir(600);
ok((await fa()).length === 0, 'lote inválido (422): é descartado para não encravar a fila');
API.eventosEstado = 200;
await page.evaluate(() => { window.lib.an.pesquisaFeita({ query: 'b' }); window.lib.an.definirAnalytics(false); });
ok((await fa()).length === 0 && (await page.evaluate(() => window.lib.an.registar('page_view', {}))) === null && (await page.evaluate(() => localStorage.getItem('bazares_an_anon'))) === null, 'desligar nas definições apaga a fila e o id anónimo e deixa de recolher');
await page.evaluate(() => window.lib.an.definirAnalytics(true));
ok(await page.evaluate(() => window.lib.an.analyticsAtivo()) === true, 'voltar a ligar reactiva a recolha');
await page.evaluate(() => Object.defineProperty(navigator, 'doNotTrack', { value: '1', configurable: true }));
ok(await page.evaluate(() => window.lib.an.analyticsAtivo()) === false && (await page.evaluate(() => window.lib.an.registar('page_view', {}))) === null, '"Do Not Track" do browser desliga o analytics por completo');

ok(erros.length === 0, `sem erros na consola${erros.length ? ': ' + erros.slice(0, 3).join(' | ') : ''}`);
await browser.close();
console.log(`\n${total - falhas.length}/${total} verificações OK${falhas.length ? ' · ' + falhas.length + ' FALHAS' : ''}`);
process.exit(falhas.length ? 1 : 0);
