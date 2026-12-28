'use client';
import { confirmar } from '@/lib/camadas';
// Mais acções de uma publicação ou reel: colecções, nota e loja, em folhas encadeadas.
import { useEffect, useState } from 'react';
import { useCadeia, Grupo, Item } from '@/components/business/Folhas';
import { useSession } from '@/lib/session';

export const abrirOpcoesPost = (post) => window.dispatchEvent(new CustomEvent('sokofy:post', { detail: post }));
export const abrirColeccoes = () => window.dispatchEvent(new CustomEvent('sokofy:post', { detail: null }));

function useGuardado(nome) {
  const { user } = useSession(), k = `bz_${nome}_${user?.id || 'anon'}`;
  const [v, setV] = useState(() => { try { return JSON.parse(localStorage.getItem(k)) || {}; } catch { return {}; } });
  return [v, (n) => { setV(n); try { localStorage.setItem(k, JSON.stringify(n)); } catch {} }];
}

function Menu({ p, abrir }) {
  return (<Grupo>
    <Item ico="bookmark" t="Guardar numa colecção" onClick={() => abrir('guardar', p)} />
    <Item ico="bookmark" t="As minhas colecções" onClick={() => abrir('lista')} />
    <Item ico="edit" t="A minha nota" onClick={() => abrir('nota', p)} />
    {p.slug && <Item ico="store" t="Visitar a loja" d={p.nome} href={`/loja/${p.slug}`} />}
  </Grupo>);
}

function Guardar({ p }) {
  const [c, guardar] = useGuardado('coleccoes');
  const [nova, setNova] = useState('');
  const alternar = (n) => { const l = c[n] || []; guardar({ ...c, [n]: l.some((x) => x.url === p.url) ? l.filter((x) => x.url !== p.url) : [{ url: p.url, t: p.nome || 'Publicação' }, ...l] }); };
  const nomes = [...new Set(['Favoritos', 'Para comprar', 'Inspiração', ...Object.keys(c)])];
  return (<>
    <Grupo>{nomes.map((n) => <Item key={n} ico="link" t={n} v={(c[n] || []).some((x) => x.url === p.url) ? 'Guardado' : ''} onClick={() => alternar(n)} />)}</Grupo>
    <div style={{ display: 'flex', gap: 8 }}><input className="input" style={{ flex: 1, minWidth: 0 }} value={nova} onChange={(e) => setNova(e.target.value)} placeholder="Nova colecção" aria-label="Nova colecção" />
      <button type="button" className="btn btn-primary" onClick={() => { const n = nova.trim(); if (n && !c[n]) guardar({ ...c, [n]: [] }); setNova(''); }}>Criar</button></div>
  </>);
}

function Lista({ abrir }) {
  const [c] = useGuardado('coleccoes');
  const nomes = Object.keys(c);
  if (!nomes.length) return <p className="u-caption">Toque em ⋯ numa publicação para guardar a primeira.</p>;
  return <Grupo>{nomes.map((n) => <Item key={n} ico="link" t={n} v={String(c[n].length)} onClick={() => abrir('uma', { n })} />)}</Grupo>;
}

function Uma({ p }) {
  const [c, guardar] = useGuardado('coleccoes'), l = c[p.n] || [];
  if (!l.length) return <p className="u-caption">Esta colecção está vazia.</p>;
  return (<>
    <Grupo>{l.map((x) => <Item key={x.url} ico="eye" t={x.t} href={x.url} />)}</Grupo>
    <button type="button" className="btn btn-ghost btn-block" onClick={async () => { if (await confirmar(`A colecção "${p.n}" e o que guardou nela saem do telemóvel.`, { titulo: 'Apagar colecção?', confirmar: 'Apagar', perigo: true })) { const { [p.n]: _, ...resto } = c; guardar(resto); } }}>Apagar colecção</button>
  </>);
}

function Nota({ p }) {
  const [n, guardar] = useGuardado('notas_post');
  return <textarea className="input" style={{ width: '100%', minHeight: 130 }} data-sem-aviso="" aria-label="A minha nota" placeholder="Só fica no seu telemóvel" value={n[p.url] || ''} onChange={(e) => guardar({ ...n, [p.url]: e.target.value })} />;
}

const ECRAS = {
  menu: { titulo: 'Mais acções', C: Menu },
  guardar: { titulo: 'Guardar em', C: Guardar },
  lista: { titulo: 'As minhas colecções', C: Lista },
  uma: { titulo: (p) => p.n, C: Uma },
  nota: { titulo: 'A minha nota', C: Nota },
};

export default function FolhasPost() {
  const [abrir, folhas] = useCadeia(ECRAS);
  useEffect(() => {
    const f = (e) => (e.detail ? abrir('menu', e.detail) : abrir('lista'));
    window.addEventListener('sokofy:post', f);
    return () => window.removeEventListener('sokofy:post', f);
  });
  return <>{folhas}</>;
}
