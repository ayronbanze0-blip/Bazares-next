'use client';
import { useCallback, useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import dynamic from 'next/dynamic';
import { request } from '@/lib/api';
import { useSession } from '@/lib/session';
import ProductCard from '@/components/ProductCard';
import BotaoGosto from './BotaoGosto';
import ConteudoPost from './ConteudoPost';
import ErrorBoundary from '@/components/ErrorBoundary';
import { cld, timeAgo } from '@/lib/format';

const Comentarios = dynamic(() => import('./Comentarios'), { ssr: false });
const ABAS = [['foryou', 'Para ti'], ['following', 'Seguindo'], ['friends', 'Amigos']];

function Autor({ b, quando }) {
  if (!b) return null;
  return <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 6 }}>{b.logoUrl && <img src={cld(b.logoUrl, 64)} alt="" width="28" height="28" loading="lazy" style={{ borderRadius: '50%', objectFit: 'cover' }} />}<b>{b.slug || b.id ? <Link href={`/loja/${b.slug || b.id}`} style={{ color: 'inherit' }}>{b.name}</Link> : b.name}</b><span className="u-caption">{timeAgo(quando)}</span></div>;
}

function Item({ it, abrirComentarios }) {
  if (it.targetType === 'PRODUCT' && it.product) return <ProductCardWrap it={it} />;
  const c = it.announcement || it.reel; if (!c) return null;
  const reel = it.targetType === 'REEL';
  const imgs = c.images?.length ? c.images.map((i) => i.url || i) : c.imageUrl ? [c.imageUrl] : [];
  return (
    <article className="nx-loja nx-feed-item" style={{ display: 'block' }}>
      <Autor b={c.bazar} quando={it.createdAt} />
      {c.title && <div style={{ fontWeight: 700, overflowWrap: 'anywhere' }}>{c.title}</div>}
      {reel ? (c.caption || c.body || c.content) && <p style={{ whiteSpace: 'pre-line', overflowWrap: 'anywhere', margin: '4px 0' }}>{c.caption || c.body || c.content}</p> : <ConteudoPost c={c} semImagens={!imgs.length} />}
      {reel && c.videoUrl ? <video src={c.videoUrl} poster={c.thumbnailUrl} controls playsInline preload="none" style={{ width: '100%', borderRadius: 12, maxHeight: 480, background: '#000' }} />
        : imgs[0] && <img src={cld(imgs[0], 700)} alt="" loading="lazy" decoding="async" style={{ width: '100%', borderRadius: 12 }} />}
      {c.product?.id && <p style={{ margin: '6px 0 0' }}><Link href={`/produto/${c.product.slug || c.product.id}`}>{c.product.name}</Link></p>}
      <div style={{ display: 'flex', alignItems: 'center', gap: 4, marginTop: 6 }}>
        <BotaoGosto tipo={it.targetType} id={it.targetId} item={{ ...c, ...it }} />
        <button type="button" className="btn btn-outline" onClick={() => abrirComentarios(it)}>Comentários{it.commentCount > 0 ? ` (${it.commentCount})` : ''}</button>
      </div>
    </article>
  );
}
const ProductCardWrap = ({ it }) => <div style={{ maxWidth: 260 }}><ProductCard p={it.product} /></div>;

// Feed personalizado: GET /feed?scope=foryou|following|friends (o ranking vive no backend: afinidade, seguidos, amigos, frescura).
// Paginação por cursor; os ids já mostrados vão em `seen` para o servidor não repetir conteúdo.
export default function FeedParaTi() {
  const { logado, pronto } = useSession();
  const [aba, setAba] = useState('foryou');
  const [itens, setItens] = useState([]);
  const [cursor, setCursor] = useState(null);
  const [mais, setMais] = useState(false);
  const [estado, setEstado] = useState('a-carregar');
  const [erro, setErro] = useState('');
  const [com, setCom] = useState(null);
  const vistos = useRef(new Set()), ocupado = useRef(false), fim = useRef(null);

  const carregar = useCallback(async (nova, cur) => {
    if (ocupado.current) return; ocupado.current = true;
    if (nova) { setEstado('a-carregar'); vistos.current = new Set(); }
    try {
      const seen = [...vistos.current].slice(-300).map((x) => x.slice(0, 8)).join(',');
      const r = await request('GET', '/feed', { params: { scope: aba, limit: 12, ...(cur ? { cursor: cur } : {}), ...(seen ? { seen } : {}) }, ...(cur ? {} : { offline: true }) });
      const novos = (r?.data?.items || []).filter((x) => { if (vistos.current.has(x.targetId)) return false; vistos.current.add(x.targetId); return true; });
      setItens((o) => (nova ? novos : [...o, ...novos]));
      setCursor(r?.data?.meta?.nextCursor || null); setMais(!!r?.data?.meta?.hasMore); setErro(''); setEstado('ok');
    } catch (e) { setErro(e?.message || 'Não foi possível carregar o feed.'); setEstado('erro'); }
    ocupado.current = false;
  }, [aba]);

  useEffect(() => { if (pronto && (aba === 'foryou' || logado)) { setItens([]); carregar(true, null); } else if (pronto) { setItens([]); setEstado('ok'); setMais(false); } }, [aba, pronto, logado, carregar]);
  useEffect(() => {
    const el = fim.current; if (!el || !mais) return;
    const io = new IntersectionObserver(([e]) => { if (e.isIntersecting && cursor) carregar(false, cursor); }, { rootMargin: '600px' });
    io.observe(el); return () => io.disconnect();
  }, [mais, cursor, carregar]);

  return (
    <>
      <div className="nx-chips" role="tablist">{ABAS.map(([k, t]) => <a key={k} href="#" role="tab" aria-current={aba === k} onClick={(e) => { e.preventDefault(); setAba(k); }}>{t}</a>)}</div>
      {estado === 'a-carregar' ? <div className="nx-empty" aria-busy="true">A carregar…</div>
        : estado === 'erro' && !itens.length ? <div className="nx-empty"><h3>Sem ligação</h3><p>{erro}</p><button className="btn btn-primary" type="button" onClick={() => carregar(true, null)}>Tentar de novo</button></div>
        : aba !== 'foryou' && !logado ? <div className="nx-empty"><h3>Entre para ver este separador</h3><Link className="btn btn-primary" href="/entrar?next=/feed">Entrar</Link></div>
        : !itens.length ? <div className="nx-empty"><h3>{aba === 'following' ? 'Ainda não segue nenhuma loja' : aba === 'friends' ? 'Sem publicações de amigos' : 'Nada por aqui ainda'}</h3><p>{aba === 'foryou' ? 'Volte daqui a pouco.' : 'Siga lojas e adicione amigos para ver as novidades aqui.'}</p><Link className="btn btn-outline" href={aba === 'friends' ? '/amigos' : '/lojas'}>{aba === 'friends' ? 'Encontrar pessoas' : 'Descobrir lojas'}</Link></div>
        : <div style={{ display: 'grid', gap: 12 }}>{itens.map((it) => <Item key={it.targetType + it.targetId} it={it} abrirComentarios={setCom} />)}</div>}
      <div ref={fim} style={{ height: 1 }} />
      {mais && estado === 'ok' && <p className="u-caption" style={{ textAlign: 'center' }}>A carregar mais…</p>}
      {com && <ErrorBoundary nome="comentarios" compacto><Comentarios tipo={com.targetType} id={com.targetId} fechar={() => setCom(null)} /></ErrorBoundary>}
    </>
  );
}
