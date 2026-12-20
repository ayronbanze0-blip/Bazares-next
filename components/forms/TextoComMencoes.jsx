'use client';
import { useEffect, useRef, useState } from 'react';
import { request } from '@/lib/api';

// <textarea> com sugestões de @utilizador (GET /users/search/mentions?q=). Porta de js/mentions.js. O backend sincroniza as menções ao gravar.
export default function TextoComMencoes({ value, onChange, ...resto }) {
  const ref = useRef(null), gen = useRef(0), tempo = useRef(null);
  const [lista, setLista] = useState([]);
  const [ativo, setAtivo] = useState(0);
  useEffect(() => () => clearTimeout(tempo.current), []);

  const consulta = (el) => { const antes = el.value.slice(0, el.selectionStart); const m = /(?:^|\s)@([\p{L}\p{N}_.]{1,30})$/u.exec(antes); return m ? m[1] : null; };
  function aoEscrever(e) {
    onChange(e.target.value);
    const q = consulta(e.target), el = e.target;
    clearTimeout(tempo.current);
    if (!q) { gen.current++; return setLista([]); }
    tempo.current = setTimeout(async () => {
      const mine = ++gen.current;
      try { const r = await request('GET', '/users/search/mentions', { params: { q } }); if (mine === gen.current && consulta(el) === q) { setLista(r?.data?.users || []); setAtivo(0); } } catch { if (mine === gen.current) setLista([]); }
    }, 220);
  }
  function escolher(u) {
    const el = ref.current, pos = el.selectionStart, antes = value.slice(0, pos), depois = value.slice(pos);
    const novoAntes = antes.replace(/@([\p{L}\p{N}_.]*)$/u, `@${u.username} `);
    onChange(novoAntes + depois); setLista([]); gen.current++;
    requestAnimationFrame(() => { el.focus(); el.setSelectionRange(novoAntes.length, novoAntes.length); });
  }
  function teclas(e) {
    if (!lista.length) return;
    if (e.key === 'ArrowDown') { e.preventDefault(); setAtivo((i) => (i + 1) % lista.length); }
    else if (e.key === 'ArrowUp') { e.preventDefault(); setAtivo((i) => (i - 1 + lista.length) % lista.length); }
    else if (e.key === 'Enter' || e.key === 'Tab') { e.preventDefault(); escolher(lista[ativo]); }
    else if (e.key === 'Escape') setLista([]);
  }
  return (
    <div style={{ position: 'relative' }}>
      <textarea ref={ref} value={value} onChange={aoEscrever} onKeyDown={teclas} onBlur={() => setTimeout(() => setLista([]), 150)} {...resto} />
      {lista.length > 0 && (
        <div className="ae-mn" role="listbox">
          {lista.map((u, i) => <button key={u.id || u.username} type="button" role="option" aria-selected={i === ativo} className={'ae-mn-i' + (i === ativo ? ' on' : '')} onMouseDown={(e) => { e.preventDefault(); escolher(u); }}><b>{u.name}</b> <span>@{u.username}</span></button>)}
        </div>
      )}
    </div>
  );
}
