// Rascunhos guardados no aparelho. Mesmas chaves do vanilla, por isso os rascunhos antigos continuam visíveis e abrem nos editores onde foram criados.
// `pagina` é o editor que retoma o rascunho (?draft=<id>). Produto, post e história já são rotas do Next; reel incluído.
export const RASCUNHO_TIPOS = [
  { key: 'produto', label: 'Produtos', storageKey: 'bz_np_drafts', pagina: '/novo-produto', titulo: (d) => d.name || 'Sem nome', sub: (d) => (d.price ? `${Number(d.price).toLocaleString('pt-MZ')} MT` : '') },
  { key: 'post', label: 'Posts', storageKey: 'bz_ann_drafts', pagina: '/anuncios/novo', titulo: (d) => (d.text ? aparar(d.text) : 'Sem texto'), sub: etiquetas },
  { key: 'historia', label: 'Histórias', storageKey: 'bz_hs_drafts', pagina: '/historias/nova', titulo: (d) => (d.caption ? aparar(d.caption) : 'Sem legenda'), sub: etiquetas },
  { key: 'reel', label: 'Reels', storageKey: 'bz_nr_drafts', pagina: '/reels/novo', titulo: (d) => (d.caption ? aparar(d.caption) : 'Sem legenda'), sub: etiquetas },
];
function aparar(s, n = 60) { s = String(s); return s.length > n ? s.slice(0, n) + '…' : s; }
function etiquetas(d) { return Array.isArray(d.tags) && d.tags.length ? '#' + d.tags.join(' #') : ''; }

const ler = (t) => { try { const a = JSON.parse(localStorage.getItem(t.storageKey) || '[]'); return Array.isArray(a) ? a : []; } catch { return []; } };

export function todosRascunhos() {
  const out = [];
  RASCUNHO_TIPOS.forEach((t) => ler(t).forEach((d) => d && out.push({ ...d, _tipo: t.key })));
  const ts = (d) => { const n = new Date(d.savedAt).getTime(); return Number.isFinite(n) ? n : 0; };
  return out.sort((a, b) => ts(b) - ts(a));
}

export function eliminarRascunho(tipo, id) {
  const t = RASCUNHO_TIPOS.find((x) => x.key === tipo); if (!t) return false;
  try { localStorage.setItem(t.storageKey, JSON.stringify(ler(t).filter((x) => String(x.id) !== String(id)))); return true; } catch { return false; }
}

// Guarda (ou actualiza, se `id` já existir) um rascunho. Devolve o id, ou null se o aparelho não deixar guardar.
export function guardarRascunho(tipo, dados, id) {
  const t = RASCUNHO_TIPOS.find((x) => x.key === tipo); if (!t) return null;
  const lista = ler(t), rid = id ?? Date.now();
  const novo = { ...dados, id: rid, savedAt: new Date().toISOString() };
  const i = lista.findIndex((x) => String(x.id) === String(rid));
  if (i >= 0) lista[i] = novo; else lista.unshift(novo);
  try { localStorage.setItem(t.storageKey, JSON.stringify(lista.slice(0, 30))); return rid; } catch { return null; }
}
export function lerRascunho(tipo, id) {
  const t = RASCUNHO_TIPOS.find((x) => x.key === tipo); return t ? ler(t).find((x) => String(x.id) === String(id)) || null : null;
}
