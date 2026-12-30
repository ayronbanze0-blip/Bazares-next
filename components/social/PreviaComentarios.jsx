'use client';
import { useEffect, useRef, useState } from 'react';
import { request } from '@/lib/api';
import TextoRico from './TextoRico';

// Os 2 comentários sob o cartão (loadCommentPreviews): só pede a ~500px do ecrã, no máximo 2 pedidos ao mesmo tempo.
const fila = [];
let ocupados = 0;
function bombear() {
  while (ocupados < 2 && fila.length) { const f = fila.shift(); ocupados++; f().finally(() => { ocupados--; bombear(); }); }
}

export default function PreviaComentarios({ tipo, id, total, versao = 0, abrir }) {
  const ref = useRef(null);
  const [lista, setLista] = useState([]);
  useEffect(() => {
    if (!total) { setLista([]); return undefined; }
    let vivo = true;
    const tarefa = () => (vivo ? request('GET', `/feed/${tipo}/${encodeURIComponent(id)}/comments`, { params: { limit: 2 } })
      .then((r) => { if (vivo) setLista((r?.data?.comments || []).slice(0, 2)); }).catch(() => {}) : Promise.resolve());
    const pedir = () => { fila.push(tarefa); bombear(); };
    let io = null;
    if (typeof IntersectionObserver === 'undefined') pedir();
    else {
      io = new IntersectionObserver(([en]) => { if (en.isIntersecting) { io.disconnect(); pedir(); } }, { rootMargin: '500px 0px' });
      io.observe(ref.current);
    }
    return () => { vivo = false; io?.disconnect(); const i = fila.indexOf(tarefa); if (i >= 0) fila.splice(i, 1); };
  }, [tipo, id, total, versao]);
  return (
    <div ref={ref} id={`feed-${tipo}-${id}-preview`} style={{ padding: '6px 14px 4px', display: 'flex', flexDirection: 'column', gap: 3 }}>
      {lista.map((c) => (
        <div key={c.id} style={{ fontSize: 13, color: 'var(--t2)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis', cursor: 'pointer' }} onClick={abrir}>
          <strong style={{ color: 'var(--text)' }}>{c.user?.name || ''}</strong> <TextoRico texto={c.text || c.content || ''} />
        </div>
      ))}
      {lista.length > 0 && total > 2 && <button type="button" style={{ background: 'none', border: 'none', padding: 0, fontSize: 12, color: 'var(--t4)', cursor: 'pointer', fontWeight: 600, textAlign: 'left' }} onClick={abrir}>Ver todos os {total} comentários</button>}
    </div>
  );
}
