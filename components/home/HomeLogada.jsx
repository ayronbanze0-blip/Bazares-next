'use client';
import { useEffect, useState } from 'react';
import Link from 'next/link';
import Icone from '@/components/Icone';
import Historias from '@/components/social/Historias';
import ErrorBoundary from '@/components/ErrorBoundary';
import OQueFazer from '@/components/mente/OQueFazer';
import { request } from '@/lib/api';
import { cld } from '@/lib/format';

const CHAVE_OCULTO = 'sokofy:saldo-oculto';
const nome1 = (n) => String(n || '').trim().split(/\s+/)[0] || '';

function saudacao(h, vende) {
  if (vende) return h < 12 ? 'Vamos fazer boas vendas hoje' : h < 18 ? 'Como vão as suas vendas hoje?' : 'Feche o dia com uma nova publicação';
  if (h < 5) return 'Ainda acordado? Veja as novidades';
  if (h < 12) return 'Encontre hoje as melhores ofertas';
  if (h < 18) return 'Já viu as novidades de hoje?';
  return 'Descubra algo especial para si';
}

function Carteira() {
  const [saldo, setSaldo] = useState(undefined);
  const [oculto, setOculto] = useState(false);
  useEffect(() => { try { setOculto(localStorage.getItem(CHAVE_OCULTO) === '1'); } catch {} }, []);
  useEffect(() => {
    let vivo = true;
    request('GET', '/wallet/summary').then((r) => { const d = r?.data || {}; vivo && setSaldo(d.balance ?? d.available ?? d.wallet?.balance ?? 0); }).catch(() => vivo && setSaldo(null));
    return () => { vivo = false; };
  }, []);
  const alternar = (e) => { e.preventDefault(); e.stopPropagation(); setOculto((o) => { const n = !o; try { localStorage.setItem(CHAVE_OCULTO, n ? '1' : '0'); } catch {} return n; }); };
  const valor = saldo === undefined ? '…' : saldo === null ? '—' : oculto ? '••••' : Number(saldo).toLocaleString('pt-MZ', { useGrouping: 'always', maximumFractionDigits: 2 });
  return (
    <section className="hp-top">
      <Link href="/carteira" className="hp-wallet press" style={{ textDecoration: 'none', color: 'inherit' }} aria-label="Abrir carteira">
        <div className="hp-wallet-main">
          <span className="hp-wallet-label"><Icone n="wallet" s={14} w={2.2} />Saldo da carteira</span>
          <div className="hh-wallet-amt hp-wallet-amt"><small>MT</small> <span>{valor}</span></div>
        </div>
        <button type="button" className="hp-eye" onClick={alternar} aria-label={oculto ? 'Mostrar saldo' : 'Ocultar saldo'}><Icone n={oculto ? 'eyeOff' : 'eye'} s={18} /></button>
        <span className="hp-wallet-add"><Icone n="plus" s={14} w={2.6} /><span>Carregar</span></span>
        <span className="hp-secure"><Icone n="shield" s={13} w={2.2} /><span>Seguro e confiável</span></span>
      </Link>
    </section>
  );
}

const ATALHOS = [
  ['q1', '/reels', 'video', 'Reels', 'Vídeos'],
  ['q2', '/premium', 'megaphone', 'Vantagens', 'Ofertas'],
  ['q3', '/explorar', 'star', 'Descobrir', 'Novidades'],
  ['q5', '/lojas', 'store', 'Lojas', 'Seguir'],
];

// Home com sessão (home.html do vanilla). As listas de produtos chegam já prontas do servidor em `children`.
export default function HomeLogada({ user, children }) {
  const h = new Date().getHours();
  const foto = user?.avatarUrl;
  const vende = user?.role === 'SELLER' || user?.role === 'ADMIN';
  const nome = nome1(user?.name);
  return (
    <div className="nx-home nx-home-logada">
      <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
        {foto ? <img className="nx-av" src={cld(foto, 96)} alt="" width="42" height="42" decoding="async" /> : <span className="nx-av" aria-hidden="true">{(nome || '?').charAt(0).toUpperCase()}</span>}
        <h1 className="nx-saudacao">{nome ? `Olá, ${nome}` : 'Olá'}<small>{saudacao(h, vende)}</small></h1>
      </div>

      <Carteira />

      <ErrorBoundary nome="historias" compacto><Historias /></ErrorBoundary>

      <ErrorBoundary nome="hoje" compacto><OQueFazer /></ErrorBoundary>

      {vende && (
        <div className="hp-compose">
          <Link href="/novo-produto" className="hp-compose-input" style={{ textDecoration: 'none' }}>
            <span className="nx-av" aria-hidden="true" style={{ width: 36, height: 36 }}>{(nome || '?').charAt(0).toUpperCase()}</span>
            <span>O que está a vender hoje{nome ? `, ${nome}` : ''}?</span>
          </Link>
          <div className="hp-compose-acts">
            <Link href="/anuncios/novo" className="hp-act hp-act--foto"><Icone n="camera" s={18} /><span>Anúncio</span></Link>
            <Link href="/reels/novo" className="hp-act hp-act--reel"><Icone n="video" s={18} /><span>Reel</span></Link>
            <Link href="/novo-produto" className="hp-act hp-act--prod"><Icone n="box" s={18} /><span>Produto</span></Link>
          </div>
        </div>
      )}

      <div className="qg qg4">
        {ATALHOS.map(([c, href, ico, t, s]) => (
          <Link key={c} href={href} className={`q ${c} press`}><s><Icone n={ico} s={18} w={2.2} /></s><b>{t}</b><span>{s}</span><em className="q-go"><Icone n="chevronRight" s={12} w={2.8} /></em><i className="q-wm" aria-hidden="true"><Icone n={ico} s={78} w={1.4} /></i></Link>
        ))}
      </div>

      <div className="nx-secoes">{children}</div>
    </div>
  );
}
