'use client';
// Pesquisa sobre cartões já renderizados no servidor.
import { useState } from 'react';
const simples = (t) => String(t || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
export default function FiltroCartoes({ itens, classe, rotulo }) {
  const [q, setQ] = useState('');
  const v = itens.filter((i) => simples(i.texto).includes(simples(q.trim())));
  return (<>
    <input type="search" className="input" value={q} onChange={(e) => setQ(e.target.value)} placeholder={rotulo} aria-label={rotulo} style={{ width: '100%', marginBottom: 12 }} />
    {!v.length && <p className="u-caption" role="status">Nada corresponde à pesquisa.</p>}
    <div className={classe}>{v.map((i) => i.no)}</div>
  </>);
}
