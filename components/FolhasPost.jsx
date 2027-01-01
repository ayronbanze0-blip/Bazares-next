'use client';
import { avisar } from '@/lib/avisos';
import { request } from '@/lib/api';
import { confirmar } from '@/lib/camadas';
// Mais acções de uma publicação ou reel: colecções, nota e loja, em folhas encadeadas.
import { useEffect, useState } from 'react';
import { usePathname } from 'next/navigation';
import { useCadeia, Grupo, Item } from '@/components/business/Folhas';
import { useSession } from '@/lib/session';
import { marcar, sincronizar } from '@/lib/coleccoes';

export const abrirOpcoesPost = (post) => window.dispatchEvent(new CustomEvent('sokofy:post', { detail: post }));
export const abrirColeccoes = () => window.dispatchEvent(new CustomEvent('sokofy:post', { detail: null }));

const sincronizarEAvisar = (id) => sincronizar(id, request).then((ok) => { if (ok) window.dispatchEvent(new Event('sokofy:guardado')); });

function useGuardado(nome) {
  const { user } = useSession(), k = `bz_${nome}_${user?.id || 'anon'}`;
  const [v, setV] = useState(() => { try { return JSON.parse(localStorage.getItem(k)) || {}; } catch { return {}; } });
  useEffect(() => {
    const ler = () => { try { setV(JSON.parse(localStorage.getItem(k)) || {}); } catch {} };
    ler(); window.addEventListener('sokofy:guardado', ler);
    return () => window.removeEventListener('sokofy:guardado', ler);
  }, [k]);
  return [v, (n) => {
    setV(n);
    try {
      localStorage.setItem(k, JSON.stringify(n)); window.dispatchEvent(new Event('sokofy:guardado'));
      if (nome === 'coleccoes' && user?.id) { marcar(user.id, v, n); sincronizarEAvisar(user.id); }
    } catch {}
  }];
}

function Menu({ p, abrir }) {
  const [aviso, setAviso] = useState('');
  const partilhar = async () => {
    const url = new URL(p.url, window.location.origin).href;
    try {
      if (navigator.share) await navigator.share({ title: p.nome || 'Sokofy', url });
      else { await navigator.clipboard.writeText(url); setAviso('Ligação copiada.'); }
    } catch (e) { if (e?.name !== 'AbortError') setAviso('Não foi possível partilhar.'); }
  };
  return (<Grupo>
    {p.url && <Item ico="share" t="Partilhar ligação" d={aviso || undefined} onClick={partilhar} />}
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
    <div className="u-display_flex u-gap_8px"><input className="input u-flex_1 u-min-width_0" value={nova} onChange={(e) => setNova(e.target.value)} placeholder="Nova colecção" aria-label="Nova colecção" />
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
  const partilhar = async () => {
    try {
      const res = await request('POST', '/extras/coleccoes', { body: { nome: p.n, itens: l } });
      const url = `${location.origin}/coleccao/${res.data.codigo}`;
      if (navigator.share) await navigator.share({ title: p.n, url }); else { await navigator.clipboard.writeText(url); avisar('Ligação copiada.', 'ok'); }
    } catch (e) { if (e?.name !== 'AbortError') avisar(e?.message || 'Não foi possível partilhar. Confirme que entrou na sua conta.', 'err'); }
  };
  return (<>
    <Grupo><Item ico="share" t="Partilhar colecção" d="Quem tiver a ligação pode ver" onClick={partilhar} /></Grupo>
    <Grupo>{l.map((x) => <Item key={x.url} ico="eye" t={x.t} href={x.url} />)}</Grupo>
    <details className="u-margin-bottom_10px"><summary className="u-caption u-padding_10px_0">Retirar publicações</summary>
      <Grupo>{l.map((x) => <Item key={x.url} ico="trash" t={x.t} v="Retirar" onClick={() => guardar({ ...c, [p.n]: l.filter((y) => y.url !== x.url) })} />)}</Grupo></details>
    <button type="button" className="btn btn-ghost btn-block" onClick={async () => { if (await confirmar(`A colecção "${p.n}" e o que guardou nela são apagados da sua conta.`, { titulo: 'Apagar colecção?', confirmar: 'Apagar', perigo: true })) { const { [p.n]: _, ...resto } = c; guardar(resto); } }}>Apagar colecção</button>
  </>);
}

function Nota({ p }) {
  const [n, guardar] = useGuardado('notas_post');
  return <textarea className="input u-width_100pc u-min-height_130px" data-sem-aviso="" aria-label="A minha nota" placeholder="Só fica no seu telemóvel" value={n[p.url] || ''} onChange={(e) => guardar({ ...n, [p.url]: e.target.value })} />;
}

const ECRAS = {
  menu: { titulo: 'Mais acções', C: Menu },
  guardar: { titulo: 'Guardar em', C: Guardar },
  lista: { titulo: 'As minhas colecções', C: Lista },
  uma: { titulo: (p) => p.n, C: Uma },
  nota: { titulo: 'A minha nota', C: Nota },
};

export default function FolhasPost() {
  const { user } = useSession(), caminho = usePathname();
  const [abrir, folhas] = useCadeia(ECRAS, { chave: `post:${user?.id || 'anon'}:${caminho}` });
  useEffect(() => { if (user?.id) sincronizarEAvisar(user.id); }, [user?.id]);
  useEffect(() => {
    const f = (e) => (e.detail ? abrir('menu', e.detail) : abrir('lista'));
    window.addEventListener('sokofy:post', f);
    return () => window.removeEventListener('sokofy:post', f);
  });
  return <>{folhas}</>;
}
