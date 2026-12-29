// Fila de acções offline (porta de action-queue.js). Gosto e favorito marcados sem rede ficam guardados (dados simples, não funções, por isso sobrevivem
// a recarregar a página) e são reenviados quando a rede volta ou a página fica visível. É sincronização "ao nível da página": o token de acesso vive só
// em memória e o Service Worker não o tem, por isso não há Background Sync com a aba fechada (igual ao vanilla, que também não o fazia).
// Diferenças face ao vanilla: (1) cada acção guarda o utilizador que a fez e só sai para esse utilizador (nunca para outra conta no mesmo aparelho);
// (2) acções em "alternância" (favorito = toggle no servidor) cancelam-se quando repetidas (marcar e desmarcar offline = nada a enviar);
// (3) acções com mais de 7 dias são descartadas. Mesma chave de armazenamento do vanilla, para o que já estiver pendente continuar a sair.
import { avisar } from './avisos';

export const CHAVE = 'bz_action_queue_v1';
export const IDADE_MAX = 7 * 864e5;
const tipos = new Map(), ouvintes = new Set();
let utilizador = null, aDescarregar = false;

const ler = () => { try { return JSON.parse(localStorage.getItem(CHAVE) || '{}') || {}; } catch { return {}; } };
function gravar(q) { try { localStorage.setItem(CHAVE, JSON.stringify(q)); } catch {} const n = Object.keys(q).length; ouvintes.forEach((f) => { try { f(n); } catch {} }); }

export const definirUtilizadorFila = (id) => { utilizador = id || null; };
export const registarTipo = (tipo, fn) => { tipos.set(tipo, fn); };
export const pendentes = () => (typeof localStorage === 'undefined' ? 0 : Object.keys(ler()).length);
export function aoMudar(fn) { ouvintes.add(fn); fn(pendentes()); return () => ouvintes.delete(fn); }
export const limparFila = () => { try { localStorage.removeItem(CHAVE); } catch {} ouvintes.forEach((f) => { try { f(0); } catch {} }); };

// Devolve 'pendente' (ficou na fila) ou 'cancelada' (era uma alternância repetida: as duas anulam-se).
export function enfileirar(chave, tipo, payload, rotulo = '', { alternancia = false } = {}) {
  const q = ler();
  if (alternancia && q[chave]) { delete q[chave]; gravar(q); return 'cancelada'; }
  q[chave] = { tipo, payload, rotulo, uid: utilizador, em: Date.now() };
  gravar(q); return 'pendente';
}
export function desenfileirar(chave) { const q = ler(); if (q[chave]) { delete q[chave]; gravar(q); } }

// Reenvia o que estiver pendente. Erro de rede = fica; qualquer outro erro (negócio) = sai, repetir não ajudava.
export async function descarregar({ agora = Date.now(), online = typeof navigator === 'undefined' || navigator.onLine } = {}) {
  if (aDescarregar || !online || !utilizador) return { enviadas: 0 };
  aDescarregar = true; const feitas = [];
  try {
    const q = ler();
    for (const chave of Object.keys(q)) {
      const it = q[chave];
      if ((it.uid && it.uid !== utilizador) || agora - (it.em || 0) > IDADE_MAX) { desenfileirar(chave); continue; } // de outra conta ou velha demais
      const fn = tipos.get(it.tipo); if (!fn) continue; // tipo ainda não registado nesta página
      try { await fn(it.payload); desenfileirar(chave); feitas.push(it.rotulo || ''); }
      catch (e) { if (!e?.networkError) desenfileirar(chave); }
    }
  } finally { aDescarregar = false; }
  if (feitas.length) avisar(feitas.length === 1 ? `${feitas[0] ? feitas[0][0].toUpperCase() + feitas[0].slice(1) : 'Ação pendente'} sincronizado.` : `${feitas.length} ações pendentes foram sincronizadas.`, 'ok');
  return { enviadas: feitas.length };
}
