'use client';
import { useEffect, useState } from 'react';
import { request } from '@/lib/api';
import ProductCard from '@/components/ProductCard';
import AnunciosLista from './AnunciosLista';

export default function MeuFeed() {
  const [bz, setBz] = useState(null);
  const [aba, setAba] = useState('produtos');
  const [dados, setDados] = useState({});
  const [erro, setErro] = useState('');
  useEffect(() => { request('GET', '/bazars/me').then((r) => { const d = r?.data; setBz(d?.bazar || (d?.bazars || [])[0] || d || {}); }).catch((e) => { setErro(e?.message || 'Não foi possível carregar a loja.'); setBz({}); }); }, []);
  useEffect(() => {
    if (!bz?.id || dados[aba]) return;
    const rota = { produtos: ['/products/mine', { limit: 60 }, 'products'], reels: [`/bazars/${encodeURIComponent(bz.id)}/reels`, { limit: 60 }, 'reels'], anuncios: [`/bazars/${encodeURIComponent(bz.id)}/announcements`, { limit: 30 }, 'announcements'] }[aba];
    request('GET', rota[0], { params: rota[1] }).then((r) => setDados((o) => ({ ...o, [aba]: r?.data?.[rota[2]] || [] }))).catch(() => setDados((o) => ({ ...o, [aba]: [] })));
  }, [bz, aba, dados]);
  if (!bz) return <div className="nx-empty" aria-busy="true">A carregar…</div>;
  if (!bz.id) return <div className="nx-empty"><h3>Ainda sem loja</h3><p>{erro || 'Crie a sua loja na versão actual para ter um feed.'}</p></div>;
  const l = dados[aba];
  return (
    <>
      <h2 className="nx-sec" style={{ marginTop: 0 }}>{bz.name}</h2>
      <div className="nx-chips" role="tablist">{[['produtos', 'Produtos'], ['reels', 'Reels'], ['anuncios', 'Anúncios']].map(([k, t]) => <a key={k} href="#" role="tab" aria-current={aba === k} onClick={(e) => { e.preventDefault(); setAba(k); }}>{t}</a>)}</div>
      {!l ? <div className="nx-empty" aria-busy="true">A carregar…</div> : !l.length ? <div className="nx-empty"><h3>Nada por aqui</h3></div>
        : aba === 'produtos' ? <div className="p-grid">{l.map((p) => <ProductCard key={p.id} p={{ ...p, bazar: p.bazar || bz }} />)}</div>
        : aba === 'anuncios' ? <AnunciosLista lista={l} />
        : <div className="p-grid">{l.map((r) => <div key={r.id} className="p-card"><div className="p-img">{r.thumbnailUrl ? <img src={r.thumbnailUrl} alt="" loading="lazy" /> : <span className="p-nophoto" />}</div><div className="p-body"><div className="p-name">{r.caption || 'Reel'}</div></div></div>)}</div>}
    </>
  );
}
