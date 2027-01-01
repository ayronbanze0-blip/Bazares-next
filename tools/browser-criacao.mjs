// Teste em browser real (Chromium headless) dos editores do Centro de Criação: editor de imagens, campo de fotos e editor de histórias.
// A API é simulada (nada sai para a rede). Corre: node tools/browser-criacao.mjs   [--ver  para guardar capturas de ecrã em /tmp/sokofy-capturas]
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

// ── Pacote de teste: os componentes reais, com next/link e next/navigation simulados ───────────────────────────────
const entrada = `
import React, { useState } from 'react';
import { createRoot } from 'react-dom/client';
import EditorImagem from '@/components/criacao/EditorImagem';
import HistoriaEditor from '@/components/forms/HistoriaEditor';
import ImagensCampo from '@/components/forms/ImagensCampo';
import EditorVideo from '@/components/criacao/EditorVideo';
import ReelEditor from '@/components/forms/ReelEditor';
window.__nav = []; window.__res = null; window.__cancel = false; window.__campo = [];
function Campo() { const [f, setF] = useState([]); window.__campo = f; return <ImagensCampo ficheiros={f} onChange={(x) => { window.__campo = x; setF(x); }} max={5} />; }
window.montar = (nome, props = {}) => {
  window.__root && window.__root.unmount(); window.__res = null; window.__cancel = false; window.__nav = [];
  window.__root = createRoot(document.getElementById('root'));
  const C = { editor: () => <EditorImagem fonte={props.fonte} onConcluir={(f) => { window.__res = f; }} onCancelar={() => { window.__cancel = true; }} />, historia: () => <HistoriaEditor id={props.id} />, reel: () => <ReelEditor id={props.id} />, video: () => <EditorVideo file={props.file} target={props.target || 'reels'} maxSeconds={props.max || 60} onConcluir={(r) => { window.__res = r; }} onCancelar={() => { window.__cancel = true; }} />, campo: Campo }[nome];
  window.__root.render(<C />);
};
// Imagem de teste: metade esquerda vermelha, metade direita azul.
window.fazerImagem = (w = 800, h = 600, tipo = 'image/png') => new Promise((ok) => { const c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d'); x.fillStyle = '#f00'; x.fillRect(0, 0, w / 2, h); x.fillStyle = '#00f'; x.fillRect(w / 2, 0, w / 2, h); c.toBlob((b) => ok(new File([b], 'teste.png', { type: tipo })), tipo); });
window.fazerVideo = (b64) => { const bin = atob(b64), u = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) u[i] = bin.charCodeAt(i); return new File([u], 'teste.webm', { type: 'video/webm', lastModified: 1700000000000 }); };
window.analisar = async (f, pontos) => { const b = await createImageBitmap(f); const c = document.createElement('canvas'); c.width = b.width; c.height = b.height; const x = c.getContext('2d'); x.drawImage(b, 0, 0); return { w: b.width, h: b.height, tipo: f.type, px: pontos.map(([fx, fy]) => Array.from(x.getImageData(Math.floor(fx * (b.width - 1)), Math.floor(fy * (b.height - 1)), 1, 1).data)) }; };
`;
const stubs = {
  'next/link': `import React from 'react'; export default function Link({ href, children, prefetch, replace, scroll, ...r }) { return React.createElement('a', { href: typeof href === 'string' ? href : '#', ...r }, children); }`,
  'next/navigation': `export const useRouter = () => ({ push: (u) => window.__nav.push(u), replace: (u) => window.__nav.push(u), back() {}, refresh() {}, prefetch() {} }); export const usePathname = () => '/'; export const useSearchParams = () => new URLSearchParams(location.search);`,
};
const plugin = { name: 'stubs', setup(b) {
  b.onResolve({ filter: /^next\/(link|navigation)$/ }, (a) => ({ path: a.path, namespace: 'stub' }));
  b.onLoad({ filter: /.*/, namespace: 'stub' }, (a) => ({ contents: stubs[a.path], loader: 'jsx', resolveDir: ROOT }));
} };
const pacote = await esbuild.build({ stdin: { contents: entrada, resolveDir: ROOT, loader: 'jsx' }, bundle: true, write: false, format: 'iife', platform: 'browser', jsx: 'automatic', nodePaths, alias: { '@': ROOT }, plugins: [plugin], define: { 'process.env.NODE_ENV': '"development"', 'process.env.NEXT_PUBLIC_API_URL': '"https://api.test"' }, logLevel: 'silent' });
const js = pacote.outputFiles[0].text;
const css = ['tokens.css', 'styles/base/01-fundamentos.css', 'styles/base/02-navegacao-hero.css', 'styles/base/03-cartoes-listas.css', 'styles/base/04-carteira-folhas-publicar.css', 'styles/base/05-comercio-movimento.css', 'styles/base/06-premium-social-reels.css', 'styles/base/07-editores-formularios.css', 'styles/base/08-componentes-v2.css', 'styles/base/09-tipografia-compacto.css', 'styles/base/10-carteira.css', 'styles/base/11-responsivo-polimento.css', 'styles/base/12-acabamento.css', 'styles/base/13-feed-facebook.css', 'styles/base/14-media-identidade.css', 'styles/base/15-textos-gestos.css', 'next.css', 'criacao.css'].map((f) => fs.existsSync(path.join(ROOT, 'app', f)) ? fs.readFileSync(path.join(ROOT, 'app', f), 'utf8') : '').join('\n');

// ── Utilitários ─────────────────────────────────────────────────────────────────────────────────────────────────
const falhas = []; let total = 0;
const ok = (cond, msg) => { total++; if (!cond) { falhas.push(msg); console.log('  ✗', msg); } else console.log('  ✓', msg); };
const perto = (a, b, t = 40) => Math.abs(a - b) <= t;
const cor = (px, r, g, b, t = 60) => perto(px[0], r, t) && perto(px[1], g, t) && perto(px[2], b, t);
function multipart(buf, tipo) { // lê as partes de um multipart/form-data
  const b = /boundary=(.+)$/.exec(tipo || '')?.[1]; if (!b) return [];
  return buf.toString('latin1').split('--' + b).slice(1, -1).map((p) => { const [h, ...c] = p.replace(/^\r\n/, '').split('\r\n\r\n'); return { nome: /name="([^"]+)"/.exec(h)?.[1], ficheiro: /filename="([^"]*)"/.exec(h)?.[1], corpo: c.join('\r\n\r\n').replace(/\r\n$/, ''), texto: Buffer.from(c.join('\r\n\r\n').replace(/\r\n$/, ''), 'latin1').toString('utf8').replace(/\r\n/g, '\n'), cab: h }; });
}
const PNG_1PX = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==', 'base64');

const browser = await pw.chromium.launch(process.env.PLAYWRIGHT_BROWSERS_PATH || fs.existsSync('/opt/pw-browsers') ? { env: { ...process.env, PLAYWRIGHT_BROWSERS_PATH: process.env.PLAYWRIGHT_BROWSERS_PATH || '/opt/pw-browsers' } } : {});
const ctx = await browser.newContext({ viewport: { width: 390, height: 780 }, deviceScaleFactor: 1, hasTouch: false });
const page = await ctx.newPage();
const erros = []; page.on('pageerror', (e) => erros.push(e.message)); page.on('console', (m) => { if (m.type() === 'error' && !/Failed to load resource|net::ERR/.test(m.text())) erros.push(m.text()); });

// API simulada
const API = { jobs: [], jobPolls: 0, audios: [{ id: 'a1', title: 'Música 1', audioUrl: 'https://res.cloudinary.com/x/a.mp3', durationSec: 20 }], reelPosts: [], reelPuts: [], reel: { id: 'r1', text: 'Reel antigo\n\n#x', productId: 'p1', allowComments: false, images: [{ id: 'i1', url: 'https://res.cloudinary.com/x/1.png' }, { id: 'i2', url: 'https://res.cloudinary.com/x/2.png' }] }, posts: [], puts: [], falharNoPost: 0, bazar: { id: 'b1', name: 'Loja Teste' }, produtos: [{ id: 'p1', name: 'Capulana azul', price: 500, images: [{ url: 'https://res.cloudinary.com/x/p1.jpg' }] }, { id: 'p2', name: 'Chapéu', price: 250, images: [] }],
  historia: { id: 's1', text: 'Legenda antiga\n\n#a #b', imageUrl: 'https://res.cloudinary.com/x/hist.png', productId: 'p2' }, videoHist: { id: 's2', text: 'Vídeo\n\n#v', videoUrl: 'https://res.cloudinary.com/x/v.mp4' }, ia: 0 };
const CORS = { 'access-control-allow-origin': 'http://app.test', 'access-control-allow-credentials': 'true', 'access-control-allow-headers': '*', 'access-control-allow-methods': '*' };
await page.route('https://api.test/**', async (r) => {
  const q = r.request(), u = new URL(q.url()), p = u.pathname.replace(/^\/api/, ''), m = q.method();
  const json = (d, s = 200) => r.fulfill({ status: s, headers: { ...CORS, 'content-type': 'application/json' }, body: JSON.stringify(d) });
  if (m === 'OPTIONS') return r.fulfill({ status: 204, headers: CORS });
  if (p === '/bazars/me') return json({ data: { bazar: API.bazar } });
  if (p === '/products') return json({ data: { products: API.produtos } });
  if (p === '/stories/s1' && m === 'GET') return json({ data: { story: API.historia } });
  if (p === '/stories/s2' && m === 'GET') return json({ data: { story: API.videoHist } });
  if (p === '/media/audio' && m === 'GET') return json({ data: { audios: API.audios } });
  if (p === '/media/video/process' && m === 'POST') { API.jobs.push(multipart(q.postDataBuffer(), q.headers()['content-type'])); API.jobPolls = 0; return json({ data: { jobId: 'j' + API.jobs.length } }, 202); }
  if (/^\/media\/video\/process\/j\d+$/.test(p) && m === 'GET') { API.jobPolls++; return json({ data: API.jobPolls < 2 ? { status: 'PROCESSING', progress: 40 } : { status: 'DONE', resultUrl: 'https://res.cloudinary.com/x/out.mp4', thumbnailUrl: 'https://res.cloudinary.com/x/t.png', durationSec: 2.5 } }); }
  if (p === '/bazars/b1/reels' && m === 'POST') { API.reelPosts.push(multipart(q.postDataBuffer(), q.headers()['content-type'])); return json({ data: { reel: { id: 'rn' } } }, 201); }
  if (p === '/bazars/b1/reels/r1' && m === 'GET') return json({ data: { reel: API.reel } });
  if (p === '/bazars/b1/reels/r1' && m === 'PUT') { API.reelPuts.push(multipart(q.postDataBuffer(), q.headers()['content-type'])); return json({ data: { reel: {} } }); }
  if (p === '/ai/generate-caption') { API.ia++; return json({ data: { caption: 'Legenda gerada pela IA' } }); }
  if (p === '/bazars/b1/stories' && m === 'POST') {
    const partes = multipart(q.postDataBuffer(), q.headers()['content-type']); API.posts.push(partes);
    if (API.falharNoPost && API.posts.length === API.falharNoPost) return json({ message: 'Falha simulada' }, 500);
    return json({ data: { story: { id: 'n' + API.posts.length } } }, 201);
  }
  if (p === '/stories/s1' && m === 'PUT') { API.puts.push(multipart(q.postDataBuffer(), q.headers()['content-type'])); return json({ data: { story: {} } }); }
  return json({ message: 'não simulado: ' + m + ' ' + p }, 404);
});
await page.route('https://res.cloudinary.com/**', (r) => r.fulfill({ status: 200, headers: { 'content-type': 'image/png', 'access-control-allow-origin': '*' }, body: PNG_1PX }));
await page.route('http://app.test/**', (r) => r.fulfill({ status: 200, headers: { 'content-type': 'text/html' }, body: `<!doctype html><html lang="pt" data-theme="light"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><style>${css}</style></head><body><div id="root" class="nx-wrap"></div></body></html>` }));
await page.addInitScript(() => { window.process = { env: {} }; });
await page.goto('http://app.test/');
await page.addScriptTag({ content: js });
if (!(await page.evaluate(() => typeof window.montar === 'function'))) { console.log('O pacote de teste não arrancou:', erros.join(' | ')); process.exit(1); }
const cap = async (nome) => { if (VER) await page.screenshot({ path: `${CAPS}/${nome}.png` }); };
const intervalo = (sel, v) => page.$eval(sel, (el, v) => { Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set.call(el, String(v)); el.dispatchEvent(new Event('input', { bubbles: true })); el.dispatchEvent(new PointerEvent('pointerup', { bubbles: true })); }, v);

// ═══ 1. Editor de imagens ═══════════════════════════════════════════════════════════════════════════════════════
async function abrirEditor() {
  await page.evaluate(async () => window.montar('editor', { fonte: await window.fazerImagem(800, 600) }));
  await page.waitForSelector('.bze-cta:not([disabled])', { timeout: 8000 });
}
async function exportar(pontos) {
  await page.click('.bze-cta');
  await page.waitForFunction(() => window.__res, null, { timeout: 8000 });
  return page.evaluate(async (pts) => window.analisar(window.__res, pts), pontos);
}
console.log('\nEditor de imagens');
await abrirEditor(); await cap('editor-1-aberto');
let r = await exportar([[0.1, 0.5], [0.9, 0.5]]);
ok(r.w === 800 && r.h === 600 && r.tipo === 'image/jpeg', `sem edições: 800×600 JPEG (obtido ${r.w}×${r.h} ${r.tipo})`);
ok(cor(r.px[0], 255, 0, 0) && cor(r.px[1], 0, 0, 255), 'sem edições: esquerda vermelha, direita azul');

await abrirEditor(); await page.click('.bze-chip:has-text("1:1")');
r = await exportar([[0.1, 0.5], [0.9, 0.5]]);
ok(r.w === 600 && r.h === 600, `recorte 1:1 → 600×600 (obtido ${r.w}×${r.h})`);

await abrirEditor(); await page.click('button[aria-label="Rodar à direita"]');
r = await exportar([[0.5, 0.1], [0.5, 0.9]]);
ok(r.w === 600 && r.h === 800, `rodar 90° → 600×800 (obtido ${r.w}×${r.h})`);
ok(cor(r.px[0], 255, 0, 0) && cor(r.px[1], 0, 0, 255), 'rodar 90° à direita: o vermelho (esquerda) passa para cima');

await abrirEditor(); await page.click('button:has-text("Espelhar")');
r = await exportar([[0.1, 0.5], [0.9, 0.5]]);
ok(cor(r.px[0], 0, 0, 255) && cor(r.px[1], 255, 0, 0), 'espelhar troca esquerda e direita');

await abrirEditor(); await page.click('button[aria-label="Rodar à direita"]'); await page.click('button[aria-label="Desfazer"]');
r = await exportar([[0.1, 0.5]]);
ok(r.w === 800 && r.h === 600, `rodar + desfazer volta a 800×600 (obtido ${r.w}×${r.h})`);

await abrirEditor(); await page.click('button[aria-label="Rodar à direita"]'); await page.click('button[aria-label="Desfazer"]'); await page.click('button[aria-label="Refazer"]');
r = await exportar([[0.5, 0.1]]);
ok(r.w === 600 && r.h === 800, 'rodar + desfazer + refazer fica rodado');

await abrirEditor(); await page.click('.bze-tab:has-text("Filtros")'); await page.click('.bze-fchip:has-text("P&B")'); await cap('editor-2-filtros');
r = await exportar([[0.1, 0.5], [0.9, 0.5]]);
ok(Math.abs(r.px[0][0] - r.px[0][1]) < 30 && Math.abs(r.px[0][1] - r.px[0][2]) < 30 && r.px[0][0] < 140, `P&B: pixel sem cor (obtido ${r.px[0].slice(0, 3)})`);

await abrirEditor(); await page.click('.bze-tab:has-text("Ajustar")'); await intervalo('#ie-brilho', -60); await cap('editor-3-ajustar');
r = await exportar([[0.1, 0.5]]);
ok(r.px[0][0] > 70 && r.px[0][0] < 140, `brilho −60 escurece o vermelho (R=${r.px[0][0]}, antes 255)`);
await abrirEditor(); await page.click('.bze-tab:has-text("Ajustar")'); await intervalo('#ie-cor', -100);
r = await exportar([[0.1, 0.5]]);
ok(Math.abs(r.px[0][0] - r.px[0][1]) < 30 && Math.abs(r.px[0][1] - r.px[0][2]) < 30, `cor −100 tira a cor (obtido ${r.px[0].slice(0, 3)})`);

await abrirEditor(); await page.click('.bze-chip:has-text("1:1")'); await intervalo('#ie-zoom', 200);
r = await exportar([[0.5, 0.5], [0.1, 0.5], [0.9, 0.5]]);
ok(r.w === 300 && r.h === 300, `zoom 2× em 1:1 recorta a janela 300×300 (obtido ${r.w}×${r.h})`);
ok(cor(r.px[1], 255, 0, 0) && cor(r.px[2], 0, 0, 255), 'zoom 2× ao centro: a fronteira vermelho/azul fica a meio');

await abrirEditor(); await page.click('.bze-chip:has-text("1:1")'); await intervalo('#ie-zoom', 200);
const caixa = await page.locator('.bzi-wrap canvas').boundingBox();
await page.mouse.move(caixa.x + caixa.width / 2, caixa.y + caixa.height / 2); await page.mouse.down(); await page.mouse.move(caixa.x + caixa.width / 2 + caixa.width * 0.6, caixa.y + caixa.height / 2, { steps: 6 }); await page.mouse.up();
r = await exportar([[0.5, 0.5], [0.9, 0.5]]);
ok(cor(r.px[0], 255, 0, 0) && cor(r.px[1], 255, 0, 0), 'arrastar a foto para a direita mostra só a parte vermelha');

await abrirEditor(); await page.click('.bze-chip:has-text("9:16")'); await page.click('.bze-tab:has-text("Filtros")'); await page.click('.bze-fchip:has-text("Vintage")'); await page.click('button:has-text("Repor")');
r = await exportar([[0.1, 0.5]]);
ok(r.w === 800 && r.h === 600 && cor(r.px[0], 255, 0, 0), 'Repor desfaz proporção e filtro');

await abrirEditor(); await page.click('button[aria-label="Fechar"]');
ok(await page.evaluate(() => window.__cancel === true), 'Fechar cancela sem devolver foto');
await abrirEditor(); await page.keyboard.press('Escape');
ok(await page.evaluate(() => window.__cancel === true), 'Esc cancela');

await page.evaluate(() => window.montar('editor', { fonte: 'https://res.cloudinary.com/x/foto.png' }));
await page.waitForSelector('.bze-cta:not([disabled])', { timeout: 8000 });
ok(true, 'abre uma foto já publicada (URL) e fica pronta a editar');
await page.evaluate(() => window.montar('editor', { fonte: 'https://res.cloudinary.com/nao-existe-bloqueado' }));
await page.route('https://res.cloudinary.com/nao-existe-bloqueado', (rt) => rt.fulfill({ status: 404, headers: { 'access-control-allow-origin': '*' }, body: '' }));
await page.waitForSelector('.bze-title small:has-text("Não foi possível")', { timeout: 8000 });
ok(await page.locator('.bze-cta').isDisabled(), 'foto que não carrega: mensagem de erro e botão "Usar foto" desactivado');

// ═══ 2. Campo de fotos (editar antes de enviar) ═════════════════════════════════════════════════════════════════
console.log('\nCampo de fotos');
await page.evaluate(() => window.montar('campo'));
const imagem = Buffer.from(await page.evaluate(async () => { const f = await window.fazerImagem(800, 600); return btoa(String.fromCharCode(...new Uint8Array(await f.arrayBuffer()))); }), 'base64');
await page.setInputFiles('input[type=file]', [{ name: 'a.png', mimeType: 'image/png', buffer: imagem }]);
await page.waitForSelector('button[aria-label="Editar foto"]');
await page.click('button[aria-label="Editar foto"]'); await page.waitForSelector('.bze-cta:not([disabled])'); await page.click('.bze-chip:has-text("1:1")'); await page.click('.bze-cta');
await page.waitForFunction(() => window.__campo[0] && window.__campo[0].name === 'foto-editada.jpg');
const dims = await page.evaluate(async () => { const b = await createImageBitmap(window.__campo[0]); return [b.width, b.height, window.__campo.length]; });
ok(dims[0] === 600 && dims[1] === 600 && dims[2] === 1, `a foto editada substitui a original no campo (${dims})`);

// ═══ 3. Editor de histórias ═════════════════════════════════════════════════════════════════════════════════════
console.log('\nEditor de histórias — só texto');
const montarHist = async (id, query = '') => { await page.evaluate((q) => history.replaceState({}, '', '/' + q), query); await page.evaluate((i) => window.montar('historia', { id: i }), id); await page.waitForSelector('.hs-wrap, .nx-empty:not([aria-busy])', { timeout: 8000 }); };
API.posts = []; await page.evaluate(() => localStorage.clear());
await montarHist(undefined); await cap('hist-1-inicio');
await page.click('.hs-type-btn:has-text("Só texto")');
await page.click('button[aria-label="Fundo 3"]');
await page.fill('textarea[aria-label="Legenda da história"]', 'Promoção de verão só hoje');
await page.click('.tag-suggest:has-text("#promoção")');
await page.click('button:has-text("+ Adicionar produto")'); await page.click('.nr-picker-row >> nth=0');
await page.click('.hs-pos-btn:has-text("Meio")'); await cap('hist-2-texto');
const cap1 = await page.locator('.hs-phone-cap').evaluate((e) => getComputedStyle(e).transform !== 'none');
ok(cap1, 'pré-visualização: legenda ao meio centrada na vertical');
await page.click('button[type=submit]');
await page.waitForFunction(() => window.__nav.length > 0, null, { timeout: 8000 });
let post = API.posts[0] || [];
const parte = (n) => post.find((x) => x.nome === n);
ok(API.posts.length === 1 && parte('image')?.ficheiro === 'historia.jpg', 'publica uma imagem "historia.jpg" desenhada no canvas');
ok(parte('text')?.texto === 'Promoção de verão só hoje\n\n#promoção', `texto = legenda + hashtags (${JSON.stringify(parte('text')?.texto)})`);
ok(parte('productId')?.corpo === 'p1', 'produto associado enviado');
ok(await page.evaluate(() => window.__nav[0]) === '/', 'depois de publicar volta ao início');
const fotoTexto = Buffer.from(parte('image').corpo, 'latin1');
ok(fotoTexto[0] === 0xFF && fotoTexto[1] === 0xD8, 'a imagem enviada é um JPEG válido');

console.log('\nEditor de histórias — fotos');
API.posts = []; API.falharNoPost = 0;
await montarHist(undefined);
const tres = [1, 2, 3].map((i) => ({ name: `f${i}.png`, mimeType: 'image/png', buffer: imagem }));
await page.setInputFiles('input[type=file] >> nth=0', tres);
await page.waitForSelector('.hs-slide-thumb >> nth=2');
ok(await page.locator('.hs-slide-thumb').count() === 3, 'três fotos escolhidas → três slides');
ok(await page.locator('.hs-phone-seg').count() === 3, 'barra do telemóvel com 3 segmentos');
await page.click('.hs-slide-thumb >> nth=0 >> button[aria-label="Remover foto"]');
ok(await page.locator('.hs-slide-thumb').count() === 2, 'remover um slide');
await page.click('.hs-slide-thumb >> nth=1 >> button[aria-label="Editar foto"]'); await page.waitForSelector('.bze-cta:not([disabled])'); await page.click('.bze-chip:has-text("9:16")'); await cap('hist-3-editar-foto'); await page.click('.bze-cta');
await page.waitForSelector('.bze', { state: 'detached' });
ok(await page.locator('.hs-slide-thumb').count() === 2, 'editar a foto do slide mantém 2 slides');
await page.fill('textarea[aria-label="Legenda da história"]', 'Duas fotos'); await cap('hist-4-fotos');
API.falharNoPost = 2;
await page.click('button[type=submit]');
await page.waitForSelector('.alert.a-err:has-text("1 de 2 fotos publicadas")', { timeout: 8000 });
ok(API.posts.length === 2, 'enviou 2 pedidos, um por foto (o 2.º falhou)');
ok(await page.locator('.hs-slide-thumb').count() === 1, 'a foto já publicada sai da lista (a nova tentativa não a repete)');
ok(!(await page.locator('button[type=submit]').isDisabled()), 'o botão volta a ficar activo para tentar de novo');
API.falharNoPost = 0;
await page.click('button[type=submit]'); await page.waitForFunction(() => window.__nav.length > 0, null, { timeout: 8000 });
ok(API.posts.length === 3, 'a nova tentativa envia só a foto que faltava');

console.log('\nEditor de histórias — rascunho, modelos, IA e vídeo');
await montarHist(undefined);
await page.click('.hs-type-btn:has-text("Só texto")'); await page.click('button[aria-label="Fundo 5"]'); await page.fill('textarea[aria-label="Legenda da história"]', 'Rascunho de teste'); await page.fill('input[placeholder^="Ex.: promoção"]', '#moda'); await page.keyboard.press('Enter');
await page.click('button:has-text("Guardar rascunho")');
const rasc = await page.evaluate(() => JSON.parse(localStorage.getItem('bz_hs_drafts') || '[]'));
ok(rasc.length === 1 && rasc[0].caption === 'Rascunho de teste' && rasc[0].bg === 5 && rasc[0].type === 'text' && rasc[0].tags[0] === 'moda', `rascunho guardado com as chaves do vanilla (${JSON.stringify(rasc[0] || {}).slice(0, 110)}…)`);
await montarHist(undefined, `?draft=${rasc[0].id}`);
ok(await page.inputValue('textarea[aria-label="Legenda da história"]') === 'Rascunho de teste', 'retoma o rascunho: legenda');
ok(await page.locator('.hs-type-btn.active:has-text("Só texto")').count() === 1 && await page.locator('button[aria-label="Fundo 5"][aria-pressed=true]').count() === 1 && await page.locator('.hashtag-chip:has-text("#moda")').count() === 1, 'retoma o rascunho: tipo, fundo e hashtag');
await page.evaluate(() => localStorage.setItem('bz_hs_drafts', JSON.stringify([{ id: 9, type: 'photo', caption: 'Antigo', tags: [], bg: '#ff0000', capPos: 'top', slideCount: 1, savedAt: new Date().toISOString() }])));
await montarHist(undefined, '?draft=9');
ok(await page.inputValue('textarea[aria-label="Legenda da história"]') === 'Antigo' && await page.locator('.hs-pos-btn.active:has-text("Topo")').count() === 1, 'rascunho antigo (fundo em hex) abre sem rebentar');
ok(await page.locator('.nx-sub:has-text("fotos não ficam guardadas")').count() === 1, 'avisa que as fotos não ficam no rascunho');
await page.click('button:has-text("Modelos")'); await page.click('.hs-tpl-card >> nth=0');
ok((await page.inputValue('textarea[aria-label="Legenda da história"]')).startsWith('Promoção relâmpago') && await page.locator('.hashtag-chip:has-text("#oferta")').count() === 1, 'modelo preenche legenda e hashtags');
await page.click('button:has-text("Gerar legenda com IA")'); await page.waitForFunction(() => document.querySelector('textarea[aria-label="Legenda da história"]').value === 'Legenda gerada pela IA');
ok(API.ia === 1, 'gerar legenda com IA preenche a legenda');
await page.click('.hs-type-btn:has-text("Vídeo")');
await page.click('button[type=submit]'); ok(await page.locator('.alert.a-err:has-text("Escolha um vídeo")').count() === 1, 'vídeo novo: sem ficheiro não publica');

console.log('\nEditor de histórias — editar');
API.puts = [];
await montarHist('s1'); await cap('hist-5-editar');
ok(await page.inputValue('textarea[aria-label="Legenda da história"]') === 'Legenda antiga' && await page.locator('.hashtag-chip').count() === 2, 'carrega legenda e hashtags da história');
ok(await page.locator('.nr-product-chip:has-text("Chapéu")').count() === 1, 'carrega o produto associado');
ok(await page.locator('.hs-type-btn').first().isDisabled(), 'em edição o tipo não se muda');
ok(await page.locator('.hs-slide-thumb').count() === 1 && await page.locator('.hs-slide-add').count() === 0, 'em edição há uma só foto (sem botão de adicionar)');
await page.fill('textarea[aria-label="Legenda da história"]', 'Legenda nova'); await page.click('.hashtag-chip:has-text("#b") button');
await page.click('button[type=submit]'); await page.waitForFunction(() => window.__nav.length > 0, null, { timeout: 8000 });
let put = API.puts[0] || []; const pp = (n) => put.find((x) => x.nome === n);
ok(pp('text')?.texto === 'Legenda nova\n\n#a' && pp('productId')?.corpo === 'p2' && !pp('image'), `guardar sem trocar foto: PUT só com texto/produto (${JSON.stringify(pp('text')?.texto)}, sem imagem)`);

API.puts = [];
await montarHist('s1');
await page.click('button:has-text("Editar foto")'); await page.waitForSelector('.bze-cta:not([disabled])', { timeout: 8000 }); await page.click('.bze-cta');
await page.waitForSelector('.bze', { state: 'detached' });
await page.click('.nr-product-chip button[aria-label="Remover produto"]');
await page.click('button[type=submit]'); await page.waitForFunction(() => window.__nav.length > 0, null, { timeout: 8000 });
put = API.puts[0] || [];
ok(!!pp('image') && pp('image').ficheiro === 'foto-editada.jpg', 'editar a foto publicada envia a nova imagem');
ok(pp('productId')?.corpo === '', 'remover o produto envia productId vazio (desliga-o)');

await montarHist('s2');
ok(await page.locator('.nr-file-card:has-text("Vídeo actual")').count() === 1 && await page.locator('.hs-type-btn.active:has-text("Vídeo")').count() === 1, 'história de vídeo: mostra o vídeo actual (só legenda/hashtags/produto editáveis)');

// ═══ 4. Editor de vídeo ═════════════════════════════════════════════════════════════════════════════════════════
console.log('\nEditor de vídeo');
const VIDEO_B64 = fs.readFileSync('/tmp/teste.webm').toString('base64');
const montarVideo = async (extra = {}) => { await page.evaluate(({ b, e }) => window.montar('video', { file: window.fazerVideo(b), ...e }), { b: VIDEO_B64, e: extra }); await page.waitForSelector('.bze-cta:not([disabled])', { timeout: 10000 }); await page.waitForFunction(() => document.querySelector('.bze-tl-row span')?.textContent !== '0.0s' || document.querySelector('.bze-tl-row span:last-child')?.textContent !== '0.0s'); };
const jobAtual = () => API.jobs[API.jobs.length - 1] || [];
const campo = (n) => jobAtual().find((x) => x.nome === n)?.texto;
API.jobs = [];
await montarVideo(); await cap('video-1-aberto');
const tl = await page.locator('.bze-tl-row span').allTextContents();
ok(/^0\.0s$/.test(tl[0]) && /^[34]\.\ds$/.test(tl[2]), `abre o vídeo de teste e mostra início e fim do corte (${tl.join(' · ')})`);
await page.waitForFunction(() => document.querySelectorAll('.bze-strip i[style*="background-image"]').length >= 3, null, { timeout: 8000 }).then(() => ok(true, 'a tira de miniaturas enche-se com fotogramas do vídeo'), () => ok(false, 'a tira de miniaturas enche-se com fotogramas do vídeo'));
await page.click('.bze-tab:has-text("Formato")'); await page.click('.bze-chip:has-text("9:16")'); await page.click('.bze-tab:has-text("Velocidade")'); await page.click('.bze-chip:has-text("1.5×")');
await page.click('.bze-tab:has-text("Filtros")'); await page.click('.bze-fchip:has-text("P&B")');
await page.click('.bze-tab:has-text("Ajustes")'); await intervalo('#ve-brilho', 20);
await page.click('.bze-tab:has-text("Texto")'); await page.fill('input[aria-label="Novo texto"]', 'Promoção'); await page.click('button:has-text("Novo texto")');
ok(await page.locator('.bze-ov:has-text("Promoção")').count() === 1, 'texto adicionado aparece sobre o vídeo');
await page.click('.bze-tab:has-text("Autocolantes")'); await page.click('button[aria-label="Autocolante 🔥"]');
ok(await page.locator('.bze-ov').count() === 2, 'autocolante adicionado');
const ov0 = await page.locator('.bze-ov').first().boundingBox(), fr = await page.locator('.bze-frame').boundingBox();
await page.mouse.move(ov0.x + ov0.width / 2, ov0.y + ov0.height / 2); await page.mouse.down(); await page.mouse.move(ov0.x + ov0.width / 2 - 30, ov0.y + ov0.height / 2 - 120, { steps: 5 }); await page.mouse.up();
const ov1 = await page.locator('.bze-ov').first().boundingBox();
ok(ov1.y < ov0.y - 60, 'arrastar o texto move-o no quadro');
await page.click('.bze-tab:has-text("Música")'); await page.click('.bze-track:has-text("Música 1")');
ok(await page.locator('.bze-audiocard:has-text("Música 1")').count() === 1 && await page.locator('.bze-switch.on').count() === 0, 'escolher música desliga o som original');
await page.click('.bze-tab:has-text("Capa")');
const pista = await page.locator('.bze-trim').boundingBox();
await page.mouse.move(pista.x + pista.width * 0.98, pista.y + pista.height / 2); await page.mouse.down(); await page.mouse.move(pista.x + pista.width * 0.55, pista.y + pista.height / 2, { steps: 8 }); await page.mouse.up();
const tl2 = await page.locator('.bze-tl-row span').allTextContents();
ok(parseFloat(tl2[2]) < parseFloat(tl[2]) - 1, `arrastar a pega do fim encurta o corte (${tl[2]} → ${tl2[2]})`);
await cap('video-2-editado');
await page.click('.bze-cta');
await page.waitForFunction(() => window.__res, null, { timeout: 40000 });
const rv = await page.evaluate(() => window.__res);
ok(rv.jobId === 'j1' && rv.resultUrl.endsWith('out.mp4') && rv.thumbnailUrl, `concluído: jobId + URL do vídeo processado (${rv.jobId})`);
ok(API.jobPolls >= 2, `fez polling até DONE (${API.jobPolls} consultas)`);
const sent = jobAtual();
ok(campo('target') === 'reels' && campo('speed') === '1.5' && campo('aspect') === '9:16' && campo('keepOriginalAudio') === 'false' && campo('rotation') === '0', 'campos: target, speed 1.5, aspect 9:16, sem som original');
ok(Math.abs(parseFloat(campo('brightness')) - 0.20) < 0.015 || Math.abs(parseFloat(campo('brightness')) - 0.2) < 0.05, `brilho enviado como fracção (${campo('brightness')})`);
ok(parseFloat(campo('saturation')) <= -0.49, `P&B → saturação −0.5 (${campo('saturation')})`);
const ovs = JSON.parse(campo('textOverlays') || '[]');
ok(ovs.length === 2 && ovs[0].type === 'text' && ovs[0].text === 'Promoção' && ovs[1].type === 'sticker' && ovs[0].yPct < 50, `textOverlays enviados (${ovs.map((o) => o.type + ':' + o.text).join(', ')})`);
ok(campo('audioId') === 'a1' && campo('musicVolume') === '0.8' && parseFloat(campo('musicEnd')) > parseFloat(campo('musicStart')), `música: audioId a1, volume 0.8, janela ${campo('musicStart')}–${campo('musicEnd')}`);
const te = parseFloat(campo('trimEnd')), ts = parseFloat(campo('trimStart')), vparte = sent.find((x) => x.nome === 'video');
ok(te > ts && te - ts < 3 && !!vparte?.ficheiro, `corte enviado: ${ts}–${te}s (ficheiro "${vparte?.ficheiro}", ${(vparte?.corpo.length / 1024).toFixed(0)} KB)`);
const rascV = await page.evaluate(() => localStorage.getItem('bz_ve_drafts'));
ok(!rascV || rascV === '{}', 'depois de concluir, o rascunho automático do vídeo é apagado');

// rascunho automático: sair a meio e voltar
await montarVideo(); await page.click('.bze-tab:has-text("Velocidade")'); await page.click('.bze-chip:has-text("0.5×")');
await page.waitForTimeout(700); await page.click('button[aria-label="Voltar"]');
const rd = await page.evaluate(() => JSON.parse(localStorage.getItem('bz_ve_drafts') || '{}'));
ok(Object.values(rd)[0]?.s?.speed === 50, 'sair a meio guarda a edição (velocidade 0.5×)');
await montarVideo(); await page.click('.bze-tab:has-text("Formato")');
ok(await page.locator('button:has-text("Recomeçar do zero")').count() === 1, 'ao reabrir o mesmo vídeo retoma a edição (e oferece Recomeçar)');
await page.click('button:has-text("Recomeçar do zero")'); await page.click('.bze-tab:has-text("Velocidade")');
ok(await page.locator('.bze-chip.on:has-text("1×")').count() === 1, 'Recomeçar do zero repõe a velocidade 1×');
await page.evaluate(() => localStorage.removeItem('bz_ve_drafts'));

// vídeo sem cortes, sem música: envia o ficheiro bruto e o som original
API.jobs = []; await montarVideo({ target: 'stories', max: 30 }); await page.click('.bze-cta'); await page.waitForFunction(() => window.__res, null, { timeout: 40000 });
ok(campo('target') === 'stories' && campo('keepOriginalAudio') === 'true' && campo('trimStart') === '0.00' && jobAtual().find((x) => x.nome === 'video')?.ficheiro === 'teste.webm' && !campo('audioId') && !campo('textOverlays'), 'sem edições: ficheiro original, som original, target stories, sem música nem texto');

// erro de processamento: mostra mensagem e permite tentar de novo sem reenviar
API.jobs = []; await montarVideo(); API.falharJob = true;
await page.route('https://api.test/api/media/video/process/j*', (r) => r.fulfill({ status: 200, headers: { ...CORS, 'content-type': 'application/json' }, body: JSON.stringify({ data: { status: 'FAILED', error: 'Falhou no servidor' } }) }), { times: 1 });
await page.click('.bze-cta'); await page.waitForSelector('.bze-progress:has-text("Falhou no servidor")', { timeout: 20000 });
ok(await page.locator('button:has-text("Tentar novamente")').count() === 1, 'job FAILED: mostra o erro do servidor e o botão Tentar novamente');
await page.click('button:has-text("Tentar novamente")'); await page.waitForFunction(() => window.__res, null, { timeout: 40000 });
ok(API.jobs.length === 2, `job falhado: tentar de novo reenvia o vídeo e conclui (${API.jobs.length} envios)`);

// ═══ 5. Editor de reels ═════════════════════════════════════════════════════════════════════════════════════════
console.log('\nEditor de reels');
API.jobs = []; API.reelPosts = []; await page.evaluate(() => localStorage.clear());
const montarReel = async (id, query = '') => { await page.evaluate((q) => history.replaceState({}, '', '/' + q), query); await page.evaluate((i) => window.montar('reel', { id: i }), id); await page.waitForSelector('.nr-wrap, .nx-empty:not([aria-busy])', { timeout: 8000 }); };
await montarReel(undefined); await cap('reel-1-inicio');
await page.setInputFiles('input[type=file][accept^="video"]', [{ name: 'teste.webm', mimeType: 'video/webm', buffer: Buffer.from(VIDEO_B64, 'base64') }]);
await page.waitForSelector('.bze-cta:not([disabled])', { timeout: 10000 });
await page.click('.bze-cta'); await page.waitForSelector('.bze', { state: 'detached', timeout: 40000 });
ok(await page.locator('.nr-quality-ok').count() === 1, 'vídeo processado aparece no formulário do reel');
await page.fill('textarea[aria-label="Legenda do Reel"]', 'O meu primeiro reel');
await page.fill('input[placeholder="Ex.: promoção"]', 'bazar'); await page.keyboard.press('Enter');
await page.click('button:has-text("+ Adicionar produto")'); await page.click('.nr-picker-row >> nth=0');
await page.click('input[aria-label="Permitir comentários"]', { force: true });
await cap('reel-2-pronto');
await page.click('button[type=submit]'); await page.waitForFunction(() => window.__nav.length > 0, null, { timeout: 10000 });
const rp = API.reelPosts[0] || [], rpp = (n) => rp.find((x) => x.nome === n);
ok(rpp('processedVideoJobId')?.corpo === 'j1' && rpp('text')?.texto === 'O meu primeiro reel\n\n#bazar' && rpp('productId')?.corpo === 'p1' && rpp('allowComments')?.corpo === '0', 'publica com processedVideoJobId, legenda+hashtag, produto e comentários desligados');
ok(await page.evaluate(() => window.__nav[0]) === '/', 'depois de publicar volta ao início');

await montarReel(undefined); await page.click('button[type=submit]');
await page.waitForSelector('.alert.a-err:has-text("Escolha um vídeo")'); ok(true, 'publicar sem vídeo é bloqueado com mensagem');
await page.click('[role=tab]:has-text("Foto")');
await page.setInputFiles('input[type=file][multiple]', [1, 2, 3].map((i) => ({ name: `f${i}.png`, mimeType: 'image/png', buffer: imagem })));
await page.waitForSelector('.nr-car-thumb >> nth=2');
ok(await page.locator('.nr-car-thumb').count() === 3 && /3\/3|1\/3/.test(await page.locator('.nr-car-count').innerText()), 'três fotos no carrossel');
await page.click('button[aria-label="Remover esta foto"]'); ok(await page.locator('.nr-car-thumb').count() === 2, 'remover foto do carrossel');
await page.click('button[aria-label="Editar esta foto"]'); await page.waitForSelector('.bze-cta:not([disabled])'); await page.click('.bze-chip:has-text("1:1")'); await page.click('.bze-cta'); await page.waitForSelector('.bze', { state: 'detached' });
API.reelPosts = []; await page.fill('textarea[aria-label="Legenda do Reel"]', 'Fotos'); await page.click('button[type=submit]'); await page.waitForFunction(() => window.__nav.length > 0, null, { timeout: 10000 });
ok((API.reelPosts[0] || []).filter((x) => x.nome === 'images').length === 2 && !(API.reelPosts[0] || []).find((x) => x.nome === 'processedVideoJobId'), 'reel de fotos envia 2 imagens e nenhum job de vídeo');

await montarReel(undefined); await page.fill('textarea[aria-label="Legenda do Reel"]', 'Rascunho reel'); await page.click('button:has-text("Guardar rascunho")');
const dr = await page.evaluate(() => JSON.parse(localStorage.getItem('bz_nr_drafts') || '[]'));
ok(dr.length === 1 && dr[0].caption === 'Rascunho reel', 'rascunho do reel guardado (bz_nr_drafts, chaves do vanilla)');
await montarReel(undefined, `?draft=${dr[0].id}`); ok(await page.inputValue('textarea[aria-label="Legenda do Reel"]') === 'Rascunho reel', 'retoma o rascunho do reel');

API.reelPuts = []; await montarReel('r1'); await cap('reel-3-editar');
ok(await page.inputValue('textarea[aria-label="Legenda do Reel"]') === 'Reel antigo' && await page.locator('.nr-car-thumb').count() === 2 && await page.locator('input[aria-label="Permitir comentários"]').isChecked() === false, 'editar: carrega legenda, 2 fotos e comentários desligados');
await page.click('button[aria-label="Remover esta foto"]'); await page.fill('textarea[aria-label="Legenda do Reel"]', 'Reel novo');
await page.click('button[type=submit]'); await page.waitForFunction(() => window.__nav.length > 0, null, { timeout: 10000 });
const up = API.reelPuts[0] || [], upp = (n) => up.find((x) => x.nome === n);
ok(upp('text')?.texto === 'Reel novo\n\n#x' && JSON.stringify(JSON.parse(upp('keepImageIds')?.corpo || '[]')) === '["i2"]' && upp('allowComments')?.corpo === '0' && await page.evaluate(() => window.__nav[0]) === '/meu-feed', 'guardar: texto, keepImageIds só com a foto mantida, comentários, volta ao /meu-feed');

// ═══ 6. Histórias com vídeo ═════════════════════════════════════════════════════════════════════════════════════
console.log('\nHistórias com vídeo');
API.jobs = []; API.posts = [];
await montarHist(undefined); await page.click('.hs-type-btn:has-text("Vídeo")');
await page.setInputFiles('input[type=file][accept^="video"]', [{ name: 'teste.webm', mimeType: 'video/webm', buffer: Buffer.from(VIDEO_B64, 'base64') }]);
await page.waitForSelector('.bze-cta:not([disabled])', { timeout: 10000 });
ok(await page.locator('.bze-safe i').count() === 2, 'editor de vídeo de história usa as zonas de histórias (topo e resposta)');
await page.click('.bze-cta'); await page.waitForSelector('.bze', { state: 'detached', timeout: 40000 });
await page.fill('textarea[aria-label="Legenda da história"]', 'Vídeo de teste'); await page.click('button[type=submit]'); await page.waitForFunction(() => window.__nav.length > 0, null, { timeout: 10000 });
const sp = API.posts[0] || [];
ok(sp.find((x) => x.nome === 'processedVideoJobId')?.corpo === 'j1' && sp.find((x) => x.nome === 'text')?.texto === 'Vídeo de teste' && !sp.find((x) => x.nome === 'image'), 'história de vídeo publica com processedVideoJobId e sem imagem');
ok(campo('target') === 'stories', 'o job foi pedido com target "stories"');

ok(erros.length === 0, `sem erros na consola do browser${erros.length ? ': ' + erros.slice(0, 3).join(' | ') : ''}`);
await browser.close();
console.log(`\n${total - falhas.length}/${total} verificações OK${falhas.length ? ' · ' + falhas.length + ' FALHAS' : ''}`);
process.exit(falhas.length ? 1 : 0);
