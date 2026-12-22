// Cache de leitura offline em IndexedDB (porta de offline-store.js): guarda a ÚLTIMA resposta boa de certos GET, para a app mostrar
// "dados guardados" em vez de um ecrã vazio com rede fraca. Só leitura (as escritas offline vão para lib/fila-acoes.js).
// Diferenças face ao vanilla: as chaves levam o utilizador (nunca se vê a cache de outra conta) e tudo se apaga ao terminar a sessão.
const BD = 'bazares-offline', LOJA = 'snapshots';
let abrir = null, utilizador = null;
export const definirUtilizadorCache = (id) => { utilizador = id || null; };
const chaveDe = (k) => `${utilizador || 'anon'}:${k}`;

function bd() {
  if (abrir) return abrir;
  abrir = new Promise((ok) => {
    if (typeof indexedDB === 'undefined') return ok(null);
    try {
      const r = indexedDB.open(BD, 1);
      r.onupgradeneeded = () => { if (!r.result.objectStoreNames.contains(LOJA)) r.result.createObjectStore(LOJA, { keyPath: 'key' }); };
      r.onsuccess = () => ok(r.result); r.onerror = () => ok(null); r.onblocked = () => ok(null);
    } catch { ok(null); }
  });
  return abrir;
}
export async function guardar(k, data) {
  try { const d = await bd(); if (!d) return false; return await new Promise((ok) => { const tx = d.transaction(LOJA, 'readwrite'); tx.objectStore(LOJA).put({ key: chaveDe(k), data, savedAt: Date.now() }); tx.oncomplete = () => ok(true); tx.onerror = () => ok(false); }); } catch { return false; }
}
export async function carregar(k) {
  try { const d = await bd(); if (!d) return null; return await new Promise((ok) => { const r = d.transaction(LOJA, 'readonly').objectStore(LOJA).get(chaveDe(k)); r.onsuccess = () => ok(r.result || null); r.onerror = () => ok(null); }); } catch { return null; }
}
export async function limparTudo() {
  try { const d = await bd(); if (!d) return; await new Promise((ok) => { const tx = d.transaction(LOJA, 'readwrite'); tx.objectStore(LOJA).clear(); tx.oncomplete = ok; tx.onerror = ok; }); } catch {}
}
export const quando = (savedAt, agora = Date.now()) => { const m = Math.round((agora - savedAt) / 60000); return m < 1 ? 'há instantes' : m < 60 ? `há ${m} min` : m < 1440 ? `há ${Math.round(m / 60)} h` : 'há algum tempo'; };
