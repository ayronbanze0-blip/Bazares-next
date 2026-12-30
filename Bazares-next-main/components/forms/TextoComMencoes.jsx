'use client';
import { useEffect, useRef, useState } from 'react';
import { request } from '@/lib/api';
import { ChatAvatar } from '@/components/social/chat-ui';

// <textarea> (ou <input>, com `linha`) com sugestões de @utilizador. Porta de js/mentions.js: mesma lista .mn-* por cima do campo.
// O backend sincroniza as menções ao gravar.
export default function TextoComMencoes({ value, onChange, linha = false, inputRef, onKeyDown, onBlur, ...resto }) {
  const proprio = useRef(null), ref = inputRef || proprio, gen = useRef(0), tempo = useRef(null);
  const [lista, setLista] = useState([]);
  const [ativo, setAtivo] = useState(0);
  useEffect(() => () => clearTimeout(tempo.current), []);
  useEffect(() => { if (!value) { gen.current++; clearTimeout(tempo.current); setLista([]); } }, [value]);

  const consulta = (el) => { const m = /(?:^|\s)@([\p{L}\p{N}_.]{1,30})$/u.exec(el.value.slice(0, el.selectionStart)); return m ? m[1] : null; };
  function aoEscrever(e) {
    onChange(e.target.value);
    const el = e.target, q = consulta(el);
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
    if (lista.length) {
      if (e.key === 'ArrowDown') { e.preventDefault(); return setAtivo((i) => Math.min(i + 1, lista.length - 1)); }
      if (e.key === 'ArrowUp') { e.preventDefault(); return setAtivo((i) => Math.max(i - 1, 0)); }
      if (e.key === 'Enter' || e.key === 'Tab') { e.preventDefault(); return escolher(lista[ativo]); }
      if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); return setLista([]); } // não fecha a folha por baixo
    }
    onKeyDown?.(e);
  }
  const Campo = linha ? 'input' : 'textarea';
  return (
    <div className="mn-wrap">
      <Campo ref={ref} value={value} {...resto} onChange={aoEscrever} onKeyDown={teclas} onBlur={(e) => { onBlur?.(e); setTimeout(() => setLista([]), 150); }} />
      {lista.length > 0 && (
        <div className="mn-list" role="listbox">
          {lista.map((u, i) => (
            <div key={u.id || u.username} role="option" aria-selected={i === ativo} className={`mn-item${i === ativo ? ' active' : ''}`} onMouseDown={(e) => { e.preventDefault(); escolher(u); }}>
              <ChatAvatar nome={u.name} size={26} foto={u.avatarUrl} />
              <div><b>{u.name}</b><br /><span>@{u.username}</span></div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
