'use client';
import FolhaAccoes from '@/components/FolhaAccoes';
import GrelhaLoja from '@/components/marketplace/GrelhaLoja';
import { useEffect, useState } from 'react';
import Link from 'next/link';
import { request } from '@/lib/api';
import { cld } from '@/lib/format';
import ProductCard from '@/components/ProductCard';

const ROTULO = { PRODUCT: 'Produto', REEL: 'Reel', ANNOUNCEMENT: 'Publicação' };

// Produtos favoritos (GET /products/favorites) e publicações guardadas do feed (GET /feed/saved; remover = POST /feed/:tipo/:id/save).
function Guardadas() {
  const [l, setL] = useState(null), [erro, setErro] = useState(''), [busy, setBusy] = useState('');
  const carregar = () => request('GET', '/feed/saved', { params: { limit: 30 } }).then((r) => { setL(r?.data?.items || r?.data?.saved || []); setErro(''); }).catch((e) => { setErro(e?.message || 'Não foi possível carregar.'); setL([]); });
  useEffect(() => { carregar(); }, []);
  async function tirar(t, id) {
    if (busy) return;
    setBusy(t + id); setErro('');
    try { await request('POST', `/feed/${t}/${encodeURIComponent(id)}/save`, { body: {} }); setL((x) => x.filter((i) => !((i.targetType || 'ANNOUNCEMENT') === t && (i.targetId || (i.product || i.announcement || i.reel || i.post || {}).id) === id))); }
    catch (e) { setErro(e?.message || 'Não foi possível remover.'); }
    setBusy('');
  }
  if (l === null) return <div className="empty" aria-busy="true">A carregar…</div>;
  return (
    <>
      {erro && <p className="alert a-err" role="alert">{erro}</p>}
      {!l.length ? <div className="empty"><h3>Sem publicações guardadas</h3><p>Toque no marcador de uma publicação ou reel no feed para a guardar aqui.</p><Link className="btn btn-primary" href="/produtos">Explorar produtos</Link></div> : (
        <div style={{ display: 'grid', gap: 8 }}>
          {l.map((it) => {
            const t = it.targetType || 'ANNOUNCEMENT', c = it.product || it.announcement || it.reel || it.post || {}, id = it.targetId || c.id;
            const img = c.images?.[0]?.url || c.imageUrl || c.thumbnailUrl || c.posterUrl || '';
            const nome = t === 'PRODUCT' ? (c.name || 'Produto') : String(c.text || c.caption || (t === 'REEL' ? 'Reel' : 'Publicação')).slice(0, 90);
            const href = t === 'PRODUCT' ? `/produto/${encodeURIComponent(c.slug || id)}` : t === 'REEL' ? '/reels' : '/';
            return (
              <div key={`${t}-${id}`} className="nx-loja" style={{ justifyContent: 'space-between' }}>
                <Link href={href} style={{ display: 'flex', gap: 12, alignItems: 'center', minWidth: 0, color: 'inherit', textDecoration: 'none' }}>
                  {img ? <img loading="lazy" decoding="async" className="nx-av" src={cld(img, 112)} alt="" width="56" height="56" style={{ width: 56, height: 56, borderRadius: 10 }} /> : <span className="nx-av" aria-hidden="true" style={{ width: 56, height: 56 }}>{ROTULO[t].charAt(0)}</span>}
                  <span style={{ minWidth: 0 }}><b style={{ display: 'block', overflowWrap: 'anywhere' }}>{nome}</b><span className="u-caption">{ROTULO[t] || 'Publicação'}{c.bazar?.name ? ` · ${c.bazar.name}` : ''}</span></span>
                </Link>
                <FolhaAccoes titulo={nome} sub={ROTULO[t]} href={href} remover={() => tirar(t, id)} />
              </div>
            );
          })}
        </div>
      )}
    </>
  );
}

export default function FavoritosView() {
  const [aba, setAba] = useState('produtos');
  const [lista, setLista] = useState(null);
  const [erro, setErro] = useState('');
  useEffect(() => {
    request('GET', '/products/favorites', { offline: true }).then((r) => { const d = r?.data || {}; setLista(d.products || d.favorites || d.items || (Array.isArray(d) ? d : [])); })
      .catch((e) => { setErro(e?.message || 'Não foi possível carregar os favoritos.'); setLista([]); });
  }, []);
  const abas = <div className="nx-chips" role="tablist">{[['produtos', 'Produtos'], ['posts', 'Publicações']].map(([k, t]) => <a key={k} href="#" role="tab" aria-current={aba === k} onClick={(e) => { e.preventDefault(); setAba(k); }}>{t}</a>)}</div>;
  if (aba === 'posts') return <>{abas}<Guardadas /></>;
  if (lista === null) return <>{abas}<div className="empty" aria-busy="true">A carregar…</div></>;
  if (erro) return <>{abas}<p className="alert a-err" role="alert">{erro}</p><button type="button" className="btn btn-primary" onClick={() => window.location.reload()}>Tentar novamente</button></>;
  if (!lista.length) return <>{abas}<div className="empty"><h3>Ainda sem favoritos</h3><p>Guarde produtos para os encontrar depois.</p><Link className="btn btn-primary" href="/produtos">Ver produtos</Link></div></>;
  return <>{abas}<GrelhaLoja produtos={lista.map((p) => p.product || p)} onde="nos favoritos" /></>;
}
