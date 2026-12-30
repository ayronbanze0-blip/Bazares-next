// Últimas pesquisas feitas neste telemóvel (porta de Bazares.RecentSearches, core.js). Mesma chave do vanilla; só localStorage.
const KEY = 'bz_recent_searches', MAX = 8;
export function lerRecentes() { try { const v = JSON.parse(localStorage.getItem(KEY) || '[]'); return Array.isArray(v) ? v.filter((x) => typeof x === 'string') : []; } catch { return []; } }
export function guardarRecente(termo) {
  const t = String(termo || '').trim().slice(0, 60); if (!t) return;
  try { localStorage.setItem(KEY, JSON.stringify([t, ...lerRecentes().filter((x) => x.toLowerCase() !== t.toLowerCase())].slice(0, MAX))); } catch {}
}
export function tirarRecente(termo) { try { localStorage.setItem(KEY, JSON.stringify(lerRecentes().filter((x) => x !== termo))); } catch {} }
export function limparRecentes() { try { localStorage.removeItem(KEY); } catch {} }
