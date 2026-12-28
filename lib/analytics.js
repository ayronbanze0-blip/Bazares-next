// Analytics (porta de analytics.js): mesmo envelope e mesmos nomes de evento do vanilla, enviados em lote para POST /analytics/events.
// Decisões de privacidade (a Darwin pode mudá-las aqui):
//  • ligado por omissão, com opção de desligar em Definições; respeita "Do Not Track" e "Global Privacy Control" (nesses casos nunca liga);
//  • não envia a URL completa (query e # podem ter tokens, e-mails, códigos de recuperação): só o caminho; o referrer vai só como origem+caminho;
//  • a pesquisa vai truncada (60 letras) e em minúsculas; sem nomes, e-mails nem telefones; user_id só quando há sessão;
//  • ao desligar, a fila local apaga-se e deixa de se recolher.
import { apiBase, getAccess } from './api';

export const VOCABULARIO = ['page_view', 'product_viewed', 'product_published', 'checkout_started', 'order_created', 'search_performed', 'funnel_step', 'feature_used'];
export const CHAVES = { off: 'sokofy_an_off', anon: 'bazares_an_anon', sessao: 'bazares_an_session', fila: 'bazares_an_queue' };
const TTL_SESSAO = 30 * 60 * 1000, MAX_LOTE = 20, MAX_FILA = 300, INTERVALO = 12000;
let fila = null, aEnviar = false, utilizador = null, papel = null, timer = null, ultimaPagina = null, sessao = null;

const dnt = () => typeof navigator !== 'undefined' && (navigator.doNotTrack === '1' || window.doNotTrack === '1' || navigator.globalPrivacyControl === true);
export function analyticsAtivo() { if (typeof window === 'undefined' || dnt()) return false; try { return localStorage.getItem(CHAVES.off) !== '1'; } catch { return true; } }
export function definirAnalytics(ligado) {
  try { ligado ? localStorage.removeItem(CHAVES.off) : localStorage.setItem(CHAVES.off, '1'); } catch {}
  if (!ligado) { fila = []; try { localStorage.removeItem(CHAVES.fila); localStorage.removeItem(CHAVES.anon); sessionStorage.removeItem(CHAVES.sessao); } catch {} sessao = null; }
}
export const definirUtilizadorAnalytics = (user) => { utilizador = user?.id || null; papel = user?.role || null; };

const uuid = () => (typeof crypto !== 'undefined' && crypto.randomUUID ? crypto.randomUUID() : 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => { const r = (Math.random() * 16) | 0; return (c === 'x' ? r : (r & 3) | 8).toString(16); }));
function anonId() { try { let id = localStorage.getItem(CHAVES.anon); if (!id) { id = uuid(); localStorage.setItem(CHAVES.anon, id); } return id; } catch { return 'anon-unknown'; } }
function sessaoAtual(agora = Date.now()) {
  try {
    if (!sessao) { const r = sessionStorage.getItem(CHAVES.sessao); sessao = r ? JSON.parse(r) : null; }
    if (!sessao || agora - sessao.ultima > TTL_SESSAO) sessao = { id: uuid(), inicio: agora, ultima: agora, paginas: 0 };
    sessao.ultima = agora; sessionStorage.setItem(CHAVES.sessao, JSON.stringify(sessao)); return sessao;
  } catch { return sessao || (sessao = { id: 'session-unknown', inicio: agora, ultima: agora, paginas: 0 }); }
}
function lerFila() { if (fila) return fila; try { fila = JSON.parse(localStorage.getItem(CHAVES.fila) || '[]'); if (!Array.isArray(fila)) fila = []; } catch { fila = []; } return fila; }
const gravarFila = () => { try { localStorage.setItem(CHAVES.fila, JSON.stringify(lerFila().slice(-MAX_FILA))); } catch {} };

// Referrer só origem+caminho; caminho sem query nem #.
export const limparUrl = (u) => { try { const x = new URL(u, 'http://x'); return x.pathname; } catch { return null; } };
export const limparReferrer = (r) => { try { if (!r) return null; const x = new URL(r); return x.origin + x.pathname; } catch { return null; } };

export function registar(evento, propriedades) {
  if (typeof window !== 'undefined') window.dispatchEvent(new CustomEvent('sokofy:evento', { detail: { evento, props: propriedades } })); // Marketing.jsx (só com consentimento)
  if (!evento || !VOCABULARIO.includes(evento) || !analyticsAtivo()) return null;
  const s = sessaoAtual();
  const e = { event: evento, properties: propriedades || {}, anon_id: anonId(), session_id: s.id, user_id: utilizador, user_role: papel, timestamp: new Date().toISOString(), page: location.pathname, url: location.pathname, referrer: limparReferrer(document.referrer) };
  const f = lerFila(); f.push(e); if (f.length > MAX_FILA) fila = f.slice(-MAX_FILA); gravarFila();
  if (lerFila().length >= MAX_LOTE) enviar(false);
  return e;
}

// Envio em lote. Com `beacon` (página a fechar) usa sendBeacon, que sobrevive ao fecho. Se falhar (rede, endpoint em baixo) tudo fica na fila.
// 400/413/422 = lote inválido: descarta-o para não encravar a fila para sempre.
export async function enviar(beacon = false) {
  if (typeof window === 'undefined' || !analyticsAtivo()) return;
  const f = lerFila(); if (!f.length || (!beacon && (aEnviar || !navigator.onLine))) return;
  const lote = f.slice(0, MAX_LOTE), url = apiBase() + '/analytics/events';
  if (beacon && navigator.sendBeacon) { try { if (navigator.sendBeacon(url, new Blob([JSON.stringify({ events: lote })], { type: 'application/json' }))) { fila = lerFila().slice(lote.length); gravarFila(); } } catch {} return; }
  aEnviar = true;
  try {
    const h = { 'Content-Type': 'application/json' }, t = getAccess(); if (t) h.Authorization = 'Bearer ' + t;
    const r = await fetch(url, { method: 'POST', headers: h, body: JSON.stringify({ events: lote }), keepalive: true });
    if (r.ok || [400, 413, 422].includes(r.status)) { fila = lerFila().slice(lote.length); gravarFila(); }
  } catch {} finally { aEnviar = false; } // silencioso de propósito: o analytics nunca incomoda o utilizador
}
export function iniciarEnvio() {
  if (timer || typeof window === 'undefined') return () => {};
  timer = setInterval(() => enviar(false), INTERVALO);
  const on = () => enviar(false), vis = () => { if (document.visibilityState === 'hidden') enviar(true); }, hide = () => enviar(true);
  addEventListener('online', on); document.addEventListener('visibilitychange', vis); addEventListener('pagehide', hide);
  return () => { clearInterval(timer); timer = null; removeEventListener('online', on); document.removeEventListener('visibilitychange', vis); removeEventListener('pagehide', hide); };
}

// ── Eventos padronizados (nomes fixos) ──
export function paginaVista(caminho, titulo) {
  if (ultimaPagina === caminho) return; ultimaPagina = caminho;
  const s = sessaoAtual(); s.paginas = (s.paginas || 0) + 1; try { sessionStorage.setItem(CHAVES.sessao, JSON.stringify(s)); } catch {}
  registar('page_view', { title: titulo || document.title, position_in_session: s.paginas });
}
export const produtoVisto = (p) => p && registar('product_viewed', { product_id: p.id, slug: p.slug, name: p.name, category: p.category, price: p.price, seller_id: p.sellerId || p.seller?.id, bazar_id: p.bazarId || p.bazar?.id, in_stock: (p.stock ?? null) > 0 });
export const produtoPublicado = (p) => p && registar('product_published', { product_id: p.id, name: p.name, category: p.category, price: p.price, stock: p.stock });
export const checkoutIniciado = (d) => registar('checkout_started', { mode: d?.mode || null, item_count: d?.itemCount ?? null, total: d?.total ?? null, currency: 'MZN' });
export const encomendaCriada = (o) => registar('order_created', { order_id: o?.id || o?.orderId || null, total: o?.total ?? null, item_count: o?.itemCount ?? (Array.isArray(o?.items) ? o.items.length : null), payment_method: o?.paymentMethod || null, mode: o?.mode || null, currency: 'MZN' });
export const pesquisaFeita = (d) => registar('search_performed', { query: String(d?.query || '').trim().toLowerCase().slice(0, 60), tab: d?.tab || 'tudo', results_count: d?.resultsCount ?? null, has_results: (d?.resultsCount ?? 0) > 0 });
export const passoFunil = (funil, passo, meta) => funil && passo && registar('funnel_step', { funnel: funil, step: passo, ...meta });
export const funcaoUsada = (funcao, meta) => funcao && registar('feature_used', { feature: funcao, ...meta });
