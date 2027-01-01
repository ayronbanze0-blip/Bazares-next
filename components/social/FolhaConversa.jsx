'use client';
import { useState } from 'react';
import Folha from '@/components/financeiro/Folha';
import { cld, timeAgo } from '@/lib/format';
import { separarCitacao } from '@/lib/chat-prefs';

const ENDERECO = /https?:\/\/[^\s<>"']+/g;
const ABAS = [['fotos', 'Fotos'], ['ligacoes', 'Ligações'], ['procurar', 'Pesquisar']];

// Fotos, ligações e pesquisa nas mensagens já carregadas da conversa.
export default function FolhaConversa({ nome, msgs, fechar, verFoto, irPara }) {
  const [aba, setAba] = useState('fotos'), [q, setQ] = useState('');
  const fotos = msgs.filter((m) => m.imageUrl && !m.pendente).reverse();
  const ligacoes = msgs.flatMap((m) => (String(m.text || '').match(ENDERECO) || []).map((u, i) => ({ u, k: `${m.id}-${i}`, quando: m.createdAt }))).reverse();
  const termo = q.trim().toLowerCase();
  const achados = termo ? msgs.filter((m) => separarCitacao(m.text || '').corpo.toLowerCase().includes(termo)).reverse() : [];
  const vazio = (t) => <p className="u-caption" style={{ textAlign: 'center', padding: 20 }}>{t}</p>;
  return (
    <Folha titulo={nome || 'Conversa'} sub="Nas mensagens carregadas" fechar={fechar}>
      <div role="tablist" style={{ display: 'flex', gap: 8, marginBottom: 12 }}>
        {ABAS.map(([k, t]) => <button key={k} type="button" role="tab" aria-selected={aba === k} className={`btn btn-sm ${aba === k ? 'btn-primary' : 'btn-ghost'}`} style={{ flex: 1 }} onClick={() => setAba(k)}>{t}</button>)}
      </div>
      {aba === 'fotos' && (fotos.length ? <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3,minmax(0,1fr))', gap: 4 }}>
        {fotos.map((m) => <button key={m.id} type="button" aria-label="Ver foto" style={{ padding: 0, border: 0, background: 'none' }} onClick={() => verFoto(cld(m.imageUrl, 1600))}><img src={cld(m.imageUrl, 300)} alt="" loading="lazy" style={{ width: '100%', aspectRatio: '1', objectFit: 'cover', borderRadius: 8 }} /></button>)}
      </div> : vazio('Ainda não há fotos.'))}
      {aba === 'ligacoes' && (ligacoes.length ? ligacoes.map((l) => <a key={l.k} href={l.u} target="_blank" rel="noopener noreferrer" style={{ display: 'block', padding: '10px 0', wordBreak: 'break-all' }}>{l.u}<small className="u-caption" style={{ display: 'block' }}>{timeAgo(l.quando)}</small></a>) : vazio('Ainda não há ligações.'))}
      {aba === 'procurar' && <>
        <input className="input" type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Palavra a procurar" aria-label="Pesquisar na conversa" />
        {achados.map((m) => <button key={m.id} type="button" className="btn btn-ghost btn-block" style={{ textAlign: 'left', marginTop: 8 }} onClick={() => irPara(m.id)}>{separarCitacao(m.text).corpo.slice(0, 90)}</button>)}
        {termo && !achados.length && vazio('Nada encontrado.')}
      </>}
    </Folha>
  );
}
