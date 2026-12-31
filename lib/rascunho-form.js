// Rascunho local de formulários (só neste aparelho). Ficheiros, caixas e campos escondidos não são guardados.
const cache = new Map();
const campos = (f) => [...f.elements].filter((e) => e.name && !['file', 'checkbox', 'radio', 'hidden', 'password'].includes(e.type) && e.name !== 'price');
export function rascunho(chave) {
  if (!cache.has(chave)) {
    const k = `sk_rascunho_${chave}`;
    cache.set(chave, {
      ref: (f) => { if (!f) return; try { const v = JSON.parse(localStorage.getItem(k) || '{}'); campos(f).forEach((e) => { if (v[e.name]) e.value = v[e.name]; }); } catch {} },
      onInput: (ev) => { try { localStorage.setItem(k, JSON.stringify(Object.fromEntries(campos(ev.currentTarget).map((e) => [e.name, e.value])))); } catch {} },
      onReset: () => { try { localStorage.removeItem(k); } catch {} },
    });
  }
  return cache.get(chave);
}
