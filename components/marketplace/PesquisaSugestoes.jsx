'use client';
import { useEffect, useId, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { request } from '@/lib/api';
import Icone from '@/components/Icone';
import { lerRecentes, guardarRecente, tirarRecente, limparRecentes } from '@/lib/pesquisas-recentes';

// Caixa de pesquisa com sugestões automáticas (GET /search/suggestions, mín. 2 letras).
// Continua a ser um <input name="q"> dentro de um <form method="get">: sem JavaScript, a pesquisa funciona na mesma.
export default function PesquisaSugestoes({ name = 'q', defaultValue = '', placeholder = 'Pesquisar produtos e lojas', autoFocus = false }) {
  const router = useRouter();
  const id = useId();
  const [v, setV] = useState(defaultValue);
  const [lista, setLista] = useState([]);
  const [ativo, setAtivo] = useState(-1);
  const [aberto, setAberto] = useState(false);
  const [recentes, setRecentes] = useState([]);
  const seq = useRef(0), campo = useRef(null);
  useEffect(() => { setRecentes(lerRecentes()); }, [aberto]);
  // Guarda o termo ao submeter o formulário (botão ou Enter): pesquisas recentes, como no vanilla.
  useEffect(() => { const f = campo.current?.form; if (!f) return undefined; const o = () => guardarRecente(campo.current?.value); f.addEventListener('submit', o); return () => f.removeEventListener('submit', o); }, []);

  useEffect(() => {
    const q = v.trim();
    if (q.length < 2) { setLista([]); return; }
    const n = ++seq.current;
    const t = setTimeout(async () => {
      try {
        const r = await request('GET', '/search/suggestions', { params: { q }, ttl: 60000 });
        if (n === seq.current) { setLista(r?.data?.suggestions || []); setAtivo(-1); }
      } catch { if (n === seq.current) setLista([]); }
    }, 250);
    return () => clearTimeout(t);
  }, [v]);

  const destino = (s) => (s.type === 'bazar' ? `/loja/${s.slug || s.id}` : `/produto/${s.id}`);
  function tecla(e) {
    if (!aberto || !lista.length) return;
    if (e.key === 'ArrowDown') { e.preventDefault(); setAtivo((a) => (a + 1) % lista.length); }
    else if (e.key === 'ArrowUp') { e.preventDefault(); setAtivo((a) => (a <= 0 ? lista.length - 1 : a - 1)); }
    else if (e.key === 'Enter' && ativo >= 0) { e.preventDefault(); router.push(destino(lista[ativo])); }
    else if (e.key === 'Escape') setAberto(false);
  }
  const mostrar = aberto && lista.length > 0;
  const verRecentes = aberto && v.trim().length < 2 && recentes.length > 0;
  const abrirRecente = (t) => { guardarRecente(t); setAberto(false); router.push(`/pesquisa?q=${encodeURIComponent(t)}`); };
  return (
    <div style={{ position: 'relative', flex: '1 1 220px', minWidth: 0 }} onBlur={(e) => { if (!e.currentTarget.contains(e.relatedTarget)) setAberto(false); }}>
      <input ref={campo} type="search" name={name} value={v} onChange={(e) => { setV(e.target.value); setAberto(true); }} onFocus={() => setAberto(true)} onKeyDown={tecla}
        placeholder={placeholder} aria-label="Pesquisar" autoFocus={autoFocus} autoComplete="off" role="combobox" aria-expanded={mostrar || verRecentes} aria-controls={id} aria-autocomplete="list" style={{ width: '100%' }} />
      {verRecentes && (
        <ul id={id} className="nx-sug" aria-label="Pesquisas recentes">
          {recentes.map((t) => (
            <li key={t} style={{ display: 'flex', alignItems: 'center' }}>
              <button type="button" onClick={() => abrirRecente(t)} style={{ flex: 1, minWidth: 0, textAlign: 'left', background: 'none', border: 0, padding: '10px 12px', color: 'inherit', font: 'inherit', cursor: 'pointer', display: 'flex', gap: 8, alignItems: 'center' }}><Icone n="clock" s={15} w={2} /><span style={{ overflowWrap: 'anywhere' }}>{t}</span></button>
              <button type="button" aria-label={`Tirar ${t} das pesquisas recentes`} onClick={() => { tirarRecente(t); setRecentes(lerRecentes()); }} style={{ background: 'none', border: 0, padding: 10, color: 'var(--t3)', cursor: 'pointer' }}><Icone n="close" s={14} w={2} /></button>
            </li>
          ))}
          <li><button type="button" onClick={() => { limparRecentes(); setRecentes([]); }} style={{ background: 'none', border: 0, padding: '8px 12px', color: 'var(--t3)', font: 'inherit', fontSize: 12, cursor: 'pointer' }}>Limpar pesquisas recentes</button></li>
        </ul>
      )}
      {mostrar && (
        <ul id={id} role="listbox" className="nx-sug">
          {lista.map((s, i) => (
            <li key={s.type + s.id} role="option" aria-selected={i === ativo}>
              <a href={destino(s)} onClick={(e) => { e.preventDefault(); guardarRecente(v); setAberto(false); router.push(destino(s)); }} data-ativo={i === ativo}>
                <span>{s.label}</span><small>{s.type === 'bazar' ? 'Loja' : s.sub || 'Produto'}</small>
              </a>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
