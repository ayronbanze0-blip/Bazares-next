'use client';
import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { request } from '@/lib/api';
import Link from 'next/link';
import Icone from '@/components/Icone';
import AvatarLoja from '@/components/marketplace/AvatarLoja';
import { useSession } from '@/lib/session';
import { cld, logoDaLoja, mt, shortLocation } from '@/lib/format';
import AnunciosLista from './AnunciosLista';

export default function MeuFeed() {
  const { user } = useSession();
  const [bz, setBz] = useState(null);
  const [aba, setAba] = useState('produtos');
  const [dados, setDados] = useState({});
  const [erro, setErro] = useState('');
  useEffect(() => { request('GET', '/bazars/me').then((r) => { const d = r?.data; setBz(d?.bazar || (d?.bazars || [])[0] || d || {}); }).catch((e) => { setErro(e?.message || 'Não foi possível carregar a loja.'); setBz({}); }); }, []);
  useEffect(() => {
    if (!bz?.id || aba === 'sobre' || dados[aba]) return;
    const rota = { produtos: ['/products/mine', { limit: 60 }, 'products'], reels: [`/bazars/${encodeURIComponent(bz.id)}/reels`, { limit: 60 }, 'reels'], anuncios: [`/bazars/${encodeURIComponent(bz.id)}/announcements`, { limit: 30 }, 'announcements'] }[aba];
    request('GET', rota[0], { params: rota[1] }).then((r) => setDados((o) => ({ ...o, [aba]: r?.data?.[rota[2]] || [] }))).catch(() => setDados((o) => ({ ...o, [aba]: [] })));
  }, [bz, aba, dados]);
  if (!bz) return <div className="empty" aria-busy="true">A carregar…</div>;
  if (!bz.id) return <div className="empty"><h3>Ainda sem loja</h3><p>{erro || 'Crie a sua loja na versão actual para ter um feed.'}</p></div>;
  const l = dados[aba];
  const logo = logoDaLoja(bz);
  const nota = user?.ratingCount && Number.isFinite(Number(user.rating)) ? Number(user.rating).toFixed(1) : 'Novo';
  const tile = (key, href, editar, img, nome, preco) => (
    <div key={key} className={`ig-tile${img ? '' : ' ig-tile--ph'}`}>
      <Link href={href} aria-label={nome} style={{ position: 'absolute', inset: 0 }}>{img ? <img src={cld(img, 400)} alt={nome} loading="lazy" decoding="async" /> : <span className="ig-tile-ph"><Icone n="image" s={26} w={1.5} /></span>}</Link>
      <Link href={editar} className="ig-tile-kebab" aria-label={`Editar ${nome}`}><Icone n="more" s={16} w={2.4} /></Link>
      <div className={`ig-tile-caption${preco != null ? ' ig-tile-caption--product' : ''}`} style={{ pointerEvents: 'none' }}>{preco != null ? <><span className="ig-tile-name">{nome}</span><span className="ig-tile-price">{mt(preco)}</span></> : nome}</div>
    </div>
  );
  return (
    <>
      <div className="mf-hero">
        <div className="mf-hero-avatar"><AvatarLoja nome={bz.name} size={74} foto={logo} /></div>
        <div className="mf-hero-name">{bz.name}</div>
        <div className="mf-hero-sub">{[bz.category, shortLocation(bz.location)].filter(Boolean).join(' · ')}</div>
        <div className="mf-hero-stats">
          <div className="mf-hero-stat"><b>{nota}</b><span>Avaliações</span></div>
          <div className="mf-hero-stat"><b>{bz.followerCount || 0}</b><span>Seguidores</span></div>
          <div className="mf-hero-stat"><b>{dados.produtos?.length ?? 0}</b><span>Produtos</span></div>
        </div>
        <div className="mf-hero-btns">
          <Link className="btn btn-soft btn-sm" href="/meu-bazar"><Icone n="settings" s={15} w={2} /> Editar Bazar</Link>
          <Link className="btn btn-ghost btn-sm" href={`/loja/${bz.slug || bz.id}`}><Icone n="eye" s={15} w={2} /> Ver como cliente</Link>
        </div>
      </div>
      <div className="mf-tabs" role="tablist" aria-label="Secções do feed">
        {[['produtos', 'Produtos', 'box'], ['anuncios', 'Posts', 'megaphone'], ['reels', 'Reels', 'video'], ['sobre', 'Sobre', 'user']].map(([k, t, i]) => <button key={k} type="button" role="tab" aria-selected={aba === k} className={`mf-tab${aba === k ? ' active' : ''}`} onClick={() => setAba(k)}><Icone n={i} s={15} w={2} /> {t}</button>)}
      </div>
      {aba === 'sobre' ? (
        <>
          <div className="card u-mb-14"><h4 className="u-mb-10"><Icone n="clipboard" s={16} /> Descrição</h4><p style={{ fontSize: 'var(--fs-body-sm)', lineHeight: 1.7, color: 'var(--t2)' }}>{bz.description || bz.bio || 'Ainda sem descrição — adicione uma em Editar Bazar.'}</p></div>
          <div className="card"><h4 className="u-mb-12"><Icone n="pin" s={16} /> Informação</h4>
            {[['grid', 'Categoria', bz.category], ['pin', 'Localização', bz.location], ['chat', 'Telefone', bz.phone]].filter((x) => x[2]).map(([i, t, v]) => <div key={t} className="mf-info"><span className="mf-info-ico"><Icone n={i} s={15} /></span><div style={{ minWidth: 0 }}><div className="mf-info-lbl">{t}</div><div className="mf-info-val">{v}</div></div></div>)}
          </div>
        </>
      ) : !l ? <div className="empty" aria-busy="true">A carregar…</div> : !l.length ? (() => {
        const [ico, t, p, href, rotulo] = { produtos: ['box', 'Ainda sem produtos', 'Publique o seu primeiro produto para começar a vender.', '/novo-produto', '+ Novo produto'], anuncios: ['megaphone', 'Ainda sem posts', 'Publique o seu primeiro post para aparecer no feed dos seus seguidores.', '/anuncios/novo', '+ Novo post'], reels: ['video', 'Ainda sem publicações', 'Publique um vídeo ou uma foto — aparece aqui e no feed dos seus seguidores.', '/reels/novo', '+ Novo Reel'] }[aba];
        return <div className="mf-empty"><div className="mf-empty-ico"><Icone n={ico} s={32} w={1.5} /></div><h3>{t}</h3><p>{p}</p><Link className="btn btn-primary btn-sm" href={href}>{rotulo}</Link></div>;
      })()
        : aba === 'anuncios' ? <AnunciosLista lista={l} />
        : <div className="ig-grid">{aba === 'produtos'
          ? l.map((p) => tile(p.id, `/produto/${p.slug || p.id}`, `/meus-produtos/${p.id}/editar`, p.images?.[0]?.url, p.name, p.price))
          : l.map((r) => tile(r.id, `/reels?reel=${r.id}`, `/reels/${r.id}/editar`, r.thumbnailUrl || r.imageUrl, r.text || r.caption || 'Reel'))}</div>}
      {createPortal(<Link href="/novo-produto" className="pp-fab" aria-label="Publicar" style={{ position: 'fixed', top: 'auto', right: 18, bottom: 'calc(80px + env(safe-area-inset-bottom))', display: 'grid', placeItems: 'center' }}><Icone n="plus" s={24} w={2.6} /></Link>, document.body)}
    </>
  );
}
