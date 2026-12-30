'use client';
// Sokofy Business no feed "Para ti": serviços, vagas, eventos, aulas, produtos promovidos e um anúncio pago,
// cada um com o botão do que se faz com ele. As candidaturas nunca aparecem aqui: são privadas.
import { useEffect, useState } from 'react';
import Link from 'next/link';
import { request } from '@/lib/api';
import { mt, cld } from '@/lib/format';
import Icone from '@/components/Icone';
import ErrorBoundary from '@/components/ErrorBoundary';
import AnuncioPatrocinado from '@/components/AnuncioPatrocinado';

// Só texto e números chegam ao ecrã: um campo com outra forma fica vazio em vez de partir o cartão.
const txt = (v) => (typeof v === 'string' || typeof v === 'number' ? String(v) : '');
const factos = (...l) => l.filter(([, v]) => v);
const quando = (d) => { const x = new Date(d); return d && !Number.isNaN(x.getTime()) ? x.toLocaleString('pt-MZ', { day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit' }) : ''; };
const preco = (v) => (Number(v) > 0 ? mt(v) : 'Grátis');
const ir = (rota, id) => `${rota}?abrir=${encodeURIComponent(id)}`;
const pagina = (p) => `/produto/${encodeURIComponent(p.slug || p.id)}`;
const foto = (p) => { const u = p.images?.[0]?.url; return typeof u === 'string' ? cld(u, 800) : ''; };

const servico = (p) => ({ k: `servico-${p.id}`, icone: 'tools', tipo: 'Soko Service', titulo: txt(p.name), factos: factos(['store', txt(p.bazar?.name)], ['pin', txt(p.location)]), texto: txt(p.description), imagem: foto(p), preco: Number(p.price) > 0 ? `A partir de ${mt(p.price)}` : '', href: pagina(p), accao: 'Contratar', mais: ['/servicos', 'Ver todos os serviços'] });
const vaga = (j) => ({ k: `vaga-${j.id}`, icone: 'briefcase', tipo: 'Soko Jobs · Vaga', titulo: txt(j.title), factos: factos(['store', txt(j.company)], ['pin', txt(j.zone)], ['clock', txt(j.contract)]), texto: txt(j.description), preco: txt(j.salary), accao: 'Candidatar-me', href: ir('/vagas', j.id), mais: ['/vagas', 'Ver todas as vagas'] });
const evento = (e) => ({ k: `evento-${e.id}`, icone: 'calendar', tipo: 'Soko Events', titulo: txt(e.title), factos: factos(['calendar', quando(e.startsAt)], ['pin', txt(e.place)]), texto: txt(e.description), preco: preco(e.price), accao: Number(e.price) > 0 ? 'Comprar bilhete' : 'Reservar lugar', href: ir('/eventos', e.id), mais: ['/eventos', 'Ver todos os eventos'] });
const aula = (i) => ({ k: `aula-${i.id}`, icone: 'book', tipo: 'Soko Learn', titulo: txt(i.title), factos: factos(['calendar', quando(i.startsAt)]), texto: txt(i.description), preco: preco(i.price), accao: Number(i.price) > 0 ? 'Comprar curso' : 'Obter grátis', href: ir('/aprender', i.id), mais: ['/aprender', 'Ver todos os cursos'] });
const promovido = (p) => ({ k: `produto-${p.id}`, icone: 'store', tipo: 'Patrocinado', titulo: txt(p.name), factos: factos(['store', txt(p.bazar?.name)]), imagem: foto(p), preco: mt(p.price), accao: 'Ver e comprar', href: pagina(p) });

const ler = (caminho, chave, mapa, serve = () => true) => request('GET', caminho, { ttl: 60000 })
  .then((r) => (Array.isArray(r?.data?.[chave]) ? r.data[chave] : []).filter((x) => x?.id && serve(x)).slice(0, 6).map(mapa).filter((c) => c.titulo))
  .catch(() => []);
const aVenda = (e) => e.status === 'APROVADO' && new Date(e.startsAt) > new Date() && e.sold < e.capacity;

export const Cartao = ({ c }) => (
  <article className="sv-card sv-biz">
    <div className="sv-topo">
      <span className="sv-ico"><Icone n={c.icone} s={20} w={2} /></span>
      <div><span className="sv-biz-tipo">{c.tipo}</span><h3><Link href={c.href}>{c.titulo}</Link></h3></div>
    </div>
    {c.imagem && <Link href={c.href} tabIndex={-1} aria-hidden="true"><img className="sv-img sv-img--prod" src={c.imagem} alt="" loading="lazy" /></Link>}
    {c.factos?.length > 0 && <ul className="sv-biz-factos">{c.factos.map(([ico, v]) => <li key={ico}><Icone n={ico} s={15} w={2} />{v}</li>)}</ul>}
    {c.texto && <p className="sv-biz-texto">{c.texto}</p>}
    {c.preco && <strong className="sv-biz-preco">{c.preco}</strong>}
    <Link className="btn btn-primary btn-block" href={c.href}>{c.accao}</Link>
    {c.mais && <Link className="sv-biz-mais" href={c.mais[0]}>{c.mais[1]} <Icone n="chevronRight" s={14} w={2.4} /></Link>}
  </article>
);

export function useServicosNoFeed(activo, logado) {
  const [lista, setLista] = useState([]);
  useEffect(() => {
    if (!activo) return undefined;
    let vivo = true;
    Promise.all([
      ler('/products?category=' + encodeURIComponent('Serviços') + '&limit=12', 'products', servico),
      ler('/jobs', 'jobs', vaga),
      logado ? ler('/events', 'events', evento, aVenda) : [],
      ler('/products/featured', 'products', promovido),
      logado ? ler('/learn', 'items', aula) : [],
    ]).then((grupos) => {
      const juntos = [], vistos = new Set();
      for (let i = 0; i < 6; i++) for (const g of grupos) {
        const c = g[i];
        const chave = c?.k.replace(/^servico-/, 'produto-'); // um serviço promovido não aparece duas vezes
        if (c && !vistos.has(chave)) { vistos.add(chave); juntos.push(c); }
      }
      if (vivo) setLista(juntos);
    });
    return () => { vivo = false; };
  }, [activo, logado]);
  return activo ? lista : [];
}

// Um cartão do Business a seguir à 1.ª publicação e depois a cada 3; o anúncio entra depois da 2.ª. No fim aparecem os que sobrarem.
export function intercalar(nos, servicos, acabou) {
  const saida = []; let s = 0;
  const cartao = (c) => <ErrorBoundary key={c.k} nome={`feed-${c.k}`} compacto><Cartao c={c} /></ErrorBoundary>;
  const anuncio = <ErrorBoundary key="anuncio" nome="feed-anuncio" compacto><AnuncioPatrocinado /></ErrorBoundary>;
  nos.forEach((no, i) => {
    saida.push(no);
    if (i === 1) saida.push(anuncio);
    if (i % 3 === 0 && servicos[s]) saida.push(cartao(servicos[s++]));
  });
  if (acabou) {
    if (nos.length < 2) saida.push(anuncio);
    servicos.slice(s).forEach((c) => saida.push(cartao(c)));
  }
  return saida;
}
