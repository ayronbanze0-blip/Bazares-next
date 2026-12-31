'use client';
import { useCallback, useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { request } from '@/lib/api';
import { useSession } from '@/lib/session';
import CartaoFeed from './CartaoFeed';
import { useServicosNoFeed, intercalar } from './ServicosNoFeed';
import ErrorBoundary from '@/components/ErrorBoundary';
import { cld, timeAgo } from '@/lib/format';

const ABAS = [['foryou', 'Para ti'], ['following', 'Seguindo'], ['friends', 'Amigos']];

function Autor({ b, quando }) {
  if (!b) return null;
  return <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 6 }}>{b.logoUrl && <img src={cld(b.logoUrl, 64)} alt="" width="28" height="28" loading="lazy" style={{ borderRadius: '50%', objectFit: 'cover' }} />}<b>{b.slug || b.id ? <Link href={`/loja/${b.slug || b.id}`} style={{ color: 'inherit' }}>{b.name}</Link> : b.name}</b><span className="u-caption">{timeAgo(quando)}</span></div>;
}

// Uma publicação com dados inesperados não pode derrubar o feed; o nome da fronteira diz qual falhou no registo.
const Item = ({ it }) => <ErrorBoundary nome={`feed-${it.targetType}-${it.targetId}`} compacto><CartaoFeed it={it} /></ErrorBoundary>;

// Feed personalizado: GET /feed?scope=foryou|following|friends (o ranking vive no backend: afinidade, seguidos, amigos, frescura).
// Paginação por cursor; os ids já mostrados vão em `seen` para o servidor não repetir conteúdo.
export default function FeedParaTi({ aba: abaExt, semAbas = false }) {
  const { logado, pronto } = useSession();
  const [abaInt, setAba] = useState('foryou');
  const aba = abaExt || abaInt;
  const [itens, setItens] = useState([]);
  const [cursor, setCursor] = useState(null);
  const [mais, setMais] = useState(false);
  const [estado, setEstado] = useState('a-carregar');
  const [erro, setErro] = useState('');
  const servicos = useServicosNoFeed(aba === 'foryou', logado);
  const vistos = useRef(new Set()), ocupado = useRef(false), pedido = useRef(0), fim = useRef(null);

  const carregar = useCallback(async (nova, cur) => {
    if (!nova && ocupado.current) return; ocupado.current = true;
    // Trocar de separador abre um pedido novo; a resposta do anterior é ignorada.
    const meu = nova ? ++pedido.current : pedido.current;
    if (nova) { setEstado('a-carregar'); vistos.current = new Set(); }
    try {
      const seen = [...vistos.current].slice(-300).map((x) => x.slice(0, 8)).join(',');
      const r = await request('GET', '/feed', { params: { scope: aba, limit: 12, ...(cur ? { cursor: cur } : {}), ...(seen ? { seen } : {}) }, ...(cur ? {} : { offline: true }) });
      if (meu !== pedido.current) return;
      const novos = (r?.data?.items || []).filter((x) => { if (vistos.current.has(x.targetId)) return false; vistos.current.add(x.targetId); return true; });
      setItens((o) => (nova ? novos : [...o, ...novos]));
      setCursor(r?.data?.meta?.nextCursor || null); setMais(!!r?.data?.meta?.hasMore); setErro(''); setEstado('ok');
    } catch (e) { if (meu !== pedido.current) return; setErro(e?.message || 'Não foi possível carregar o feed.'); setEstado('erro'); }
    ocupado.current = false;
  }, [aba]);

  useEffect(() => { if (pronto && (aba === 'foryou' || logado)) { setItens([]); carregar(true, null); } else if (pronto) { pedido.current++; ocupado.current = false; setItens([]); setEstado('ok'); setMais(false); } }, [aba, pronto, logado, carregar]);
  useEffect(() => {
    const el = fim.current; if (!el || !mais) return;
    const io = new IntersectionObserver(([e]) => { if (e.isIntersecting && cursor) carregar(false, cursor); }, { rootMargin: '600px' });
    io.observe(el); return () => io.disconnect();
  }, [mais, cursor, carregar]);

  return (
    <>
      {!semAbas && <div className="nx-chips" role="tablist">{ABAS.map(([k, t]) => <a key={k} href="#" role="tab" aria-current={aba === k} onClick={(e) => { e.preventDefault(); setAba(k); }}>{t}</a>)}</div>}
      {estado === 'a-carregar' ? <div className="empty" aria-busy="true">A carregar…</div>
        : estado === 'erro' && !itens.length ? <div className="empty"><h3>Sem ligação</h3><p>{erro}</p><button className="btn btn-primary" type="button" onClick={() => carregar(true, null)}>Tentar de novo</button></div>
        : aba !== 'foryou' && !logado ? <div className="empty"><h3>Entre para ver este separador</h3><Link className="btn btn-primary" href="/entrar?next=/feed">Entrar</Link></div>
        : !itens.length && !servicos.length ? <div className="empty"><h3>{aba === 'following' ? 'Ainda não segue ninguém' : aba === 'friends' ? 'Sem publicações de amigos' : 'Nada por aqui ainda'}</h3><p>{aba === 'foryou' ? 'Volte daqui a pouco.' : 'Siga lojas e adicione amigos para ver as novidades aqui.'}</p><Link className="btn btn-outline" href={aba === 'friends' ? '/amigos' : '/lojas'}>{aba === 'friends' ? 'Encontrar pessoas' : 'Descobrir lojas'}</Link></div>
        : <div id="feed-list" style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>{intercalar(itens.map((it) => <Item key={it.targetType + it.targetId} it={it} />), servicos, !mais)}</div>}
      <div ref={fim} style={{ height: 1 }} />
      {estado === 'erro' && itens.length > 0 && <div className="empty" role="alert"><p>Não foi possível carregar mais publicações.</p><button className="btn btn-primary" type="button" onClick={() => carregar(false, cursor)}>Tentar de novo</button></div>}
      {mais && estado === 'ok' && <p className="u-caption" style={{ textAlign: 'center' }}>A carregar mais…</p>}
    </>
  );
}
