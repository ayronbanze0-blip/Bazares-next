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

const servico = (p) => ({ k: `servico-${p.id}`, icone: 'tools', tipo: 'Soko Service', titulo: txt(p.name), factos: factos(['store', txt(p.provider)]), texto: txt(p.description), imagem: foto(p), preco: Number(p.price) > 0 ? `A partir de ${mt(p.price)}` : '', href: `/servicos/${encodeURIComponent(p.id)}`, accao: 'Contratar', mais: ['/servicos', 'Ver todos os serviços'] });
const vaga = (j) => ({ k: `vaga-${j.id}`, icone: 'briefcase', tipo: 'Soko Jobs · Vaga', titulo: txt(j.title), factos: factos(['store', txt(j.company)], ['pin', txt(j.zone)], ['clock', txt(j.contract)]), texto: txt(j.description), preco: txt(j.salary), accao: 'Candidatar-me', href: ir('/vagas', j.id), mais: ['/vagas', 'Ver todas as vagas'] });
const evento = (e) => ({ k: `evento-${e.id}`, icone: 'calendar', tipo: 'Soko Events', titulo: txt(e.title), factos: factos(['calendar', quando(e.startsAt)], ['pin', txt(e.place)]), texto: txt(e.description), preco: preco(e.price), accao: Number(e.price) > 0 ? 'Comprar bilhete' : 'Reservar lugar', href: ir('/eventos', e.id), mais: ['/eventos', 'Ver todos os eventos'] });
const aula = (i) => ({ k: `aula-${i.id}`, icone: 'book', tipo: 'Soko Learn', titulo: txt(i.title), factos: factos(['calendar', quando(i.startsAt)]), texto: txt(i.description), preco: preco(i.price), accao: Number(i.price) > 0 ? 'Comprar curso' : 'Obter grátis', href: ir('/aprender', i.id), mais: ['/aprender', 'Ver todos os cursos'] });
const promovido = (p) => ({ k: `produto-${p.id}`, icone: 'store', tipo: 'Patrocinado', titulo: txt(p.name), factos: factos(['store', txt(p.bazar?.name)]), imagem: foto(p), preco: mt(p.price), accao: 'Ver e comprar', href: pagina(p) });

const ler = (caminho, chave, mapa, serve = () => true) => request('GET', caminho, { ttl: 60000 })
  .then((r) => (Array.isArray(r?.data?.[chave]) ? r.data[chave] : []).filter((x) => x?.id && serve(x)).slice(0, 6).map(mapa).filter((c) => c.titulo))
  .catch(() => []);
const aVenda = (e) => e.status === 'APROVADO' && new Date(e.startsAt) > new Date() && e.sold < e.capacity;

const LIGAVEL = /^\/(servicos\/|(vagas|eventos|aprender)\?abrir=)/;
export const Cartao = ({ c }) => (
  <article className="sv-card sv-biz">
    <Link href={c.href} aria-label={c.titulo} style={{ position: 'relative', display: 'block', aspectRatio: '4 / 5', borderRadius: 16, overflow: 'hidden', background: 'linear-gradient(150deg,#0069B0,#06263d)', color: '#fff', textDecoration: 'none' }}>
      {c.imagem ? <img src={c.imagem} alt="" loading="lazy" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
        : <span style={{ display: 'grid', placeItems: 'center', height: '100%' }}><Icone n={c.icone} s={72} w={1.4} /></span>}
      <span style={{ position: 'absolute', left: 0, right: 0, bottom: 0, padding: '48px 14px 14px', background: 'linear-gradient(transparent,rgba(0,0,0,.85))' }}>
        <small style={{ fontWeight: 700 }}>{c.tipo}</small>
        <strong style={{ display: 'block', fontSize: 19, lineHeight: 1.25 }}>{c.titulo}</strong>
        {c.preco && <span style={{ fontWeight: 800 }}>{c.preco}</span>}
      </span>
    </Link>
    {c.factos?.length > 0 && <ul className="sv-biz-factos">{c.factos.map(([ico, v]) => <li key={ico}><Icone n={ico} s={15} w={2} />{v}</li>)}</ul>}
    <Link className="btn btn-primary btn-block" href={c.href}>{c.accao}</Link>
    {LIGAVEL.test(c.href) && <div style={{ display: 'flex', gap: 8, marginTop: 8 }}>
      {[['/anuncios/novo', 'Post'], ['/reels/novo', 'Reel'], ['/historias/nova', 'História']].map(([rota, t]) => <Link key={t} className="btn btn-ghost btn-sm" style={{ flex: 1 }} href={`${rota}?soko=${encodeURIComponent(c.href)}`}>+ {t}</Link>)}
    </div>}
    {c.mais && <Link className="sv-biz-mais" href={c.mais[0]}>{c.mais[1]} <Icone n="chevronRight" s={14} w={2.4} /></Link>}
  </article>
);

export function useServicosNoFeed(activo, logado) {
  const [lista, setLista] = useState([]);
  useEffect(() => {
    if (!activo) return undefined;
    let vivo = true;
    Promise.all([
      ler('/services', 'services', servico),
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

// Ritmo do feed: 3 publicações e depois 1 cartão especial. O primeiro lugar é do anúncio, os seguintes do Business.
// No fim aparecem no máximo 3 dos que sobrarem, para o feed não acabar numa fila de promoções.
export function intercalar(nos, servicos, acabou) {
  const cartao = (c) => <ErrorBoundary key={c.k} nome={`feed-${c.k}`} compacto><Cartao c={c} /></ErrorBoundary>;
  const especiais = [<ErrorBoundary key="anuncio" nome="feed-anuncio" compacto><AnuncioPatrocinado /></ErrorBoundary>, ...servicos.map(cartao)];
  const saida = []; let e = 0;
  nos.forEach((no, i) => {
    saida.push(no);
    if ((i + 1) % 3 === 0 && e < especiais.length) saida.push(especiais[e++]);
  });
  if (acabou) saida.push(...especiais.slice(e, e + 3));
  return saida;
}
