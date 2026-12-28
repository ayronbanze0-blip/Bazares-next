// Lista de compras: guardada no aparelho (localStorage), por utilizador. Mesma chave do vanilla (bz_shoplist:<id>), por isso as listas antigas continuam a abrir.
export const LISTA_MAX = 80;
const chave = (uid) => 'bz_shoplist:' + (uid || 'anon');
export const num = (v) => { const n = parseFloat(String(v || '').replace(/\s/g, '').replace(',', '.')); return Number.isFinite(n) && n >= 0 ? n : 0; };

export function lerLista(uid) {
  try { const a = JSON.parse(localStorage.getItem(chave(uid)) || '[]'); return Array.isArray(a) ? a : []; } catch { return []; }
}
export function guardarLista(uid, itens) {
  try { localStorage.setItem(chave(uid), JSON.stringify(itens)); return true; } catch { return false; }
}
export const novoItem = (name, extra) => ({ id: 'i' + Date.now().toString(36) + Math.random().toString(36).slice(2, 5), name: String(name).trim(), qty: 1, price: 0, note: '', done: false, ...(extra || {}) });

// Usado também fora da página (ex.: botão "Adicionar à lista" no produto). Devolve 'ok' | 'cheia' | 'vazio'.
export function adicionarALista(uid, name, extra) {
  if (!String(name || '').trim()) return 'vazio';
  const l = lerLista(uid);
  if (l.length >= LISTA_MAX) return 'cheia';
  l.unshift(novoItem(name, extra)); guardarLista(uid, l); return 'ok';
}
export const totalPorComprar = (l) => l.filter((i) => !i.done).reduce((t, i) => t + (i.price || 0) * (i.qty || 1), 0);
