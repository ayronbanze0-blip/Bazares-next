'use client';
// Vagas, eventos, aulas e um anúncio pago, intercalados no feed "Para ti". As candidaturas nunca aparecem aqui: são privadas.
import { useEffect, useState } from 'react';
import Link from 'next/link';
import { request } from '@/lib/api';
import { mt, cld } from '@/lib/format';
import Icone from '@/components/Icone';
import ErrorBoundary from '@/components/ErrorBoundary';
import AnuncioPatrocinado from '@/components/AnuncioPatrocinado';

const hora = (d) => new Date(d).toLocaleString('pt-MZ', { dateStyle: 'medium', timeStyle: 'short' });
const ler = (caminho, chave, mapa) => request('GET', caminho, { ttl: 60000 }).then((r) => (r?.data?.[chave] || []).slice(0, 6).map(mapa)).catch(() => []);

const vaga = (j) => ({ k: `vaga-${j.id}`, icone: 'users', tipo: 'Vaga de emprego', titulo: j.title, meta: `${j.company} · ${j.zone} · ${j.contract}`, texto: j.description, preco: '', accao: 'Candidatar-me', href: `/vagas?abrir=${encodeURIComponent(j.id)}` });
const evento = (e) => ({ k: `evento-${e.id}`, icone: 'clock', tipo: 'Evento', titulo: e.title, meta: `${hora(e.startsAt)} · ${e.place}`, texto: e.description, preco: e.price > 0 ? mt(e.price) : 'Grátis', accao: e.price > 0 ? 'Comprar bilhete' : 'Reservar bilhete', href: `/eventos?abrir=${encodeURIComponent(e.id)}` });
const aula = (i) => ({ k: `aula-${i.id}`, icone: 'sparkle', tipo: 'Soko Learn', titulo: i.title, meta: i.startsAt ? hora(i.startsAt) : '', texto: i.description, preco: i.price > 0 ? mt(i.price) : 'Grátis', accao: i.price > 0 ? 'Comprar' : 'Obter grátis', href: `/aprender?abrir=${encodeURIComponent(i.id)}` });
const promovido = (p) => ({ k: `produto-${p.id}`, icone: 'store', tipo: 'Patrocinado', titulo: p.name, meta: p.bazar?.name || '', texto: '', imagem: cld(p.images?.[0]?.url, 800), preco: mt(p.price), accao: 'Ver +', href: `/produto/${encodeURIComponent(p.slug || p.id)}` });
const aVenda = (e) => e.status === 'APROVADO' && new Date(e.startsAt) > new Date() && e.sold < e.capacity;

const Cartao = ({ c }) => (
  <article className="sv-card sv-feed">
    <div className="sv-topo">
      <span className="sv-ico"><Icone n={c.icone} s={20} w={2} /></span>
      <div><small>{c.tipo}</small><h3>{c.titulo}</h3>{c.meta && <small>{c.meta}</small>}</div>
      {c.preco && <span className="sv-valor">{c.preco}</span>}
    </div>
    {c.imagem && <Link href={c.href} tabIndex={-1} aria-hidden="true"><img className="sv-img sv-img--prod" src={c.imagem} alt="" loading="lazy" /></Link>}
    {c.texto && <p>{c.texto}</p>}
    <Link className="btn btn-primary btn-block" href={c.href}>{c.accao}</Link>
  </article>
);

export function useServicosNoFeed(activo, logado) {
  const [lista, setLista] = useState([]);
  useEffect(() => {
    if (!activo) return undefined;
    let vivo = true;
    Promise.all([
      ler('/products/featured', 'products', promovido),
      ler('/jobs', 'jobs', vaga),
      logado ? request('GET', '/events', { ttl: 60000 }).then((r) => (r?.data?.events || []).filter(aVenda).slice(0, 6).map(evento)).catch(() => []) : [],
      logado ? ler('/learn', 'items', aula) : [],
    ]).then(([p, a, b, c]) => {
      const juntos = [];
      for (let i = 0; i < 6; i++) for (const l of [p, a, b, c]) if (l[i]) juntos.push(l[i]); // alterna os tipos
      if (vivo) setLista(juntos);
    });
    return () => { vivo = false; };
  }, [activo, logado]);
  return activo ? lista : [];
}

// Um cartão de serviço a seguir a cada 3 publicações; o anúncio entra depois da 2.ª. No fim do feed aparecem os que sobrarem.
export function intercalar(nos, servicos, acabou) {
  const saida = []; let s = 0;
  nos.forEach((no, i) => {
    saida.push(no);
    if (i === 1) saida.push(<ErrorBoundary key="anuncio" nome="feed-anuncio" compacto><AnuncioPatrocinado /></ErrorBoundary>);
    if ((i + 1) % 3 === 0 && servicos[s]) saida.push(<ErrorBoundary key={servicos[s].k} nome={`feed-${servicos[s].k}`} compacto><Cartao c={servicos[s++]} /></ErrorBoundary>);
  });
  if (acabou) {
    if (nos.length < 2) saida.push(<ErrorBoundary key="anuncio" nome="feed-anuncio" compacto><AnuncioPatrocinado /></ErrorBoundary>);
    servicos.slice(s).forEach((c) => saida.push(<ErrorBoundary key={c.k} nome={`feed-${c.k}`} compacto><Cartao c={c} /></ErrorBoundary>));
  }
  return saida;
}
