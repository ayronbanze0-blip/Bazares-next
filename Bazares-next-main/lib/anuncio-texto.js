// O backend guarda etiquetas, corpo e hashtags num só campo: "[Quick1 · Quick2]\nCorpo\n\n#tag1 #tag2" (formato do vanilla; não mudar).
export const textoDe = (c) => String(c?.text ?? c?.body ?? c?.content ?? c?.caption ?? '');

export function parseAnuncio(raw) {
  const s = String(raw || '');
  const m = /^\[([^\]]+)\]\n?/.exec(s);
  const quick = m ? m[1].split('·').map((x) => x.trim()).filter(Boolean) : [];
  const resto = m ? s.slice(m[0].length) : s;
  const h = /\n\n(#[^\n]+)$/.exec(resto);
  const tags = h ? h[1].split(/\s+/).map((t) => t.replace(/^#/, '')).filter(Boolean) : [];
  return { quick, tags, body: (h ? resto.slice(0, h.index) : resto).trim() };
}

export function comporAnuncio({ quick = [], body = '', tags = [] }) {
  return (quick.length ? `[${quick.join(' · ')}]\n` : '') + body + (tags.length ? `\n\n${tags.map((t) => '#' + t).join(' ')}` : '');
}
