// Porta de bzFeedIsHidden/_bzHiddenSet, bzIsMuted/bzMuteBazar e bzVisibleProducts (app.js do www, ronda 184).
// Mesmas chaves de localStorage do vanilla, para a lista ocultada/silenciada ser a mesma nos dois.
const HIDE = 'bz_feed_hidden';
const MUTE = 'bz_muted_bazars';
let _uid = 'anon';
// O id vem da sessão (o Next não guarda o utilizador em localStorage): quem usa isto chama usarUtilizador(user?.id).
export const usarUtilizador = (id) => { _uid = id || 'anon'; };
const uid = () => _uid;
const rd = (k, d) => { try { const v = JSON.parse(localStorage.getItem(k + ':' + uid())); return v == null ? d : v; } catch { return d; } };
const wr = (k, v) => { try { localStorage.setItem(k + ':' + uid(), JSON.stringify(v)); } catch {} };

const listaOculta = () => { try { return JSON.parse(localStorage.getItem(HIDE) || '[]'); } catch { return []; } };
export const estaOculto = (tipo, id) => listaOculta().includes(`${tipo}:${id}`);
export function definirOculto(tipo, id, ligado) {
  try {
    const chave = `${tipo}:${id}`;
    const l = listaOculta().filter((k) => k !== chave);
    if (ligado) l.push(chave);
    localStorage.setItem(HIDE, JSON.stringify(l.slice(-300)));
  } catch {}
}
const silenciadas = () => rd(MUTE, []);
export const estaSilenciada = (bazarId) => !!bazarId && silenciadas().some((m) => m.id === String(bazarId));
export const desilenciar = (bazarId) => wr(MUTE, silenciadas().filter((m) => m.id !== String(bazarId)));
export function silenciar(bazarId, nome = 'Loja') {
  if (!bazarId) return;
  const id = String(bazarId);
  wr(MUTE, silenciadas().filter((m) => m.id !== id).concat({ id, name: nome, t: Date.now() }).slice(-100));
}
// Favoritos nunca se escondem (a pessoa guardou-os de propósito).
export const produtosVisiveis = (lista) => (lista || []).filter((p) => p && (p.isFavorite || !(estaOculto('PRODUCT', p.id) || estaSilenciada(p.bazar?.id || p.bazarId))));
export const lojasSilenciadas = () => silenciadas();
