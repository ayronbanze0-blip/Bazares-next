// Porta de Bazares.Features, Bazares.Backend e Bazares.Connectivity (js/core.js): o backend manda no que está ligado,
// nos rótulos dos estados e nos comandos. Falha de rede nunca esconde nada (sem config = tudo visível).
import { useEffect, useState } from 'react';
import { request } from './api';

const browser = typeof window !== 'undefined';
const CHAVE = 'bz_app_config_v1', TTL = 5 * 60 * 1000;
let features = null, pConfig = null, manifesto = null, pManifesto = null;

// GET /app/config → { features: { reels, communities, premium, … } }. Cache de 5 min na sessão.
export function carregarConfig() {
  if (!browser) return Promise.resolve({});
  if (features) return Promise.resolve(features);
  try { const h = JSON.parse(sessionStorage.getItem(CHAVE) || 'null'); if (h && Date.now() - h.t < TTL) { features = h.f || {}; return Promise.resolve(features); } } catch { /* sem sessionStorage */ }
  pConfig ||= request('GET', '/app/config')
    .then((r) => { features = r?.data?.features || {}; try { sessionStorage.setItem(CHAVE, JSON.stringify({ t: Date.now(), f: features })); } catch {} return features; })
    .catch(() => ({})).finally(() => { pConfig = null; });
  return pConfig;
}
// Mapeia a chave do backend para a rota do Next (o vanilla escondia reels, comunidades e premium).
export const FEATURE_DA_ROTA = { '/reels': 'reels', '/reels/novo': 'reels', '/comunidades': 'communities', '/premium': 'premium' };
export function useFeatures() {
  const [f, setF] = useState(features || {});
  useEffect(() => { let vivo = true; carregarConfig().then((x) => vivo && setF(x || {})); return () => { vivo = false; }; }, []);
  return f;
}
export const rotaVisivel = (f, href) => { const k = FEATURE_DA_ROTA[href]; return !k || f?.[k] !== false; };

// GET /app/bootstrap → { orderStatuses, errorActions, events, navigation }. Só com sessão; limpa-se ao sair.
export function carregarManifesto(forcar = false) {
  if (!browser) return Promise.resolve(null);
  if (forcar) { manifesto = null; pManifesto = null; }
  if (manifesto) return Promise.resolve(manifesto);
  pManifesto ||= request('GET', '/app/bootstrap').then((r) => (manifesto = r?.data || null)).catch(() => null).finally(() => { pManifesto = null; });
  return pManifesto;
}
export const limparManifesto = () => { manifesto = null; pManifesto = null; };
export const estadoDe = (codigo) => manifesto?.orderStatuses?.[codigo] || null;
export const accaoDeErro = (codigo) => manifesto?.errorActions?.[codigo] || null;
export const eventosDoManifesto = () => Object.keys(manifesto?.events || {});
export const preencher = (tpl, dados) => String(tpl).replace(/\{(\w+)\}/g, (_, k) => (dados && dados[k] != null ? dados[k] : ''));
export const chavesDoEvento = (nome, dados) => (manifesto?.events?.[nome]?.invalidate || []).map((k) => preencher(k, dados));

// GET /health: a única forma fiável de saber se há internet a sério (o navegador diz "ligado" mesmo sem dados).
export async function backendVivo(base, ms = 5000) {
  const c = new AbortController(), t = setTimeout(() => c.abort(), ms);
  try { const r = await fetch(base.replace(/\/api$/, '') + '/api/health', { method: 'GET', cache: 'no-store', signal: c.signal }); return r.ok; }
  catch { return false; } finally { clearTimeout(t); }
}
