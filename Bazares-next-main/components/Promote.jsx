'use client';
// Promoção simples de um produto ou serviço que já existe. O preço e o pagamento são validados pelo servidor.
import { useState } from 'react';
import Link from 'next/link';
import { request } from '@/lib/api';
import { mt } from '@/lib/format';
import { Pagina, Estado, Vazio, Etiqueta, Campo, useDados, usePagamento } from '@/components/servicos/Base';

const PLANOS = [[1, 50], [3, 120], [7, 250]];
const activa = (p) => p.featured && p.featuredUntil && new Date(p.featuredUntil) > new Date();

export default function Promote() {
  const { d, erro, carregar } = useDados('/products/mine?limit=100');
  const pro = useDados('/pro/me');
  const hist = useDados('/boosts');
  const [pagar, folha] = usePagamento();
  const [escolhido, setEscolhido] = useState(''), [dias, setDias] = useState(7);
  const gratis = Number(pro.d?.freeLeft) || 0;
  const lista = d?.products || [];
  const p = lista.find((x) => String(x.id) === escolhido);
  const preco = dias === 1 && gratis > 0 ? 0 : PLANOS.find(([n]) => n === dias)[1];

  const promover = (p, days, preco) => pagar({
    titulo: 'Sokofy Promote', detalhe: `${p.name}, ${days} ${days === 1 ? 'dia' : 'dias'}`, preco,
    enviar: (pedidoId) => request('POST', '/boosts', { body: { productId: p.id, days, pedidoId } }),
    sucesso: 'A promoção está activa.', depois: () => { setEscolhido(''); carregar(); pro.carregar(); hist.carregar(); },
  });

  return (
    <Pagina icone="box" titulo="Sokofy Promote" frase="Promove os teus produtos e serviços.">
      <Estado d={d} erro={erro} tentar={carregar} />
      {d && !lista.length && <Vazio icone="box" titulo="Ainda não tens nada para promover" texto="Publica um produto e volta aqui."><Link className="btn btn-primary" href="/novo-produto">Publicar produto</Link></Vazio>}
      {lista.length > 0 && <form className="sv-card" onSubmit={(ev) => { ev.preventDefault(); if (p) promover(p, dias, preco); }}>
        <h2>Criar promoção</h2>
        <Campo rotulo="Produto" como="select" required value={escolhido} onChange={(ev) => setEscolhido(ev.target.value)}>
          <option value="">Selecionar produto</option>
          {lista.map((x) => <option key={x.id} value={x.id}>{x.name}</option>)}
        </Campo>
        <Campo rotulo="Duração" como="select" value={dias} onChange={(ev) => setDias(Number(ev.target.value))}>
          {PLANOS.map(([n, v]) => <option key={n} value={n}>{n} {n === 1 ? 'dia' : 'dias'}: {n === 1 && gratis > 0 ? `grátis com Pro (restam ${gratis})` : mt(v)}</option>)}
        </Campo>
        {p && activa(p) && <Etiqueta tom="bom">Em destaque até {new Date(p.featuredUntil).toLocaleDateString('pt-MZ')}</Etiqueta>}
        <button type="submit" className="btn btn-primary btn-block">Criar promoção</button>
      </form>}
      {hist.d?.boosts?.length > 0 && <section className="sv-card">
        <h2>Histórico de promoções</h2>
        {hist.d.boosts.map((b) => <div key={b.id} className="sv-topo">
          <div><h3>{lista.find((x) => x.id === b.productId)?.name || 'Produto'}</h3><small>{b.days} {b.days === 1 ? 'dia' : 'dias'}, {b.paid ? mt(b.paid) : 'grátis'}, {new Date(b.createdAt).toLocaleDateString('pt-MZ')}</small></div>
          <Etiqueta tom={new Date(b.endsAt) > new Date() ? 'bom' : 'neutro'}>{new Date(b.endsAt) > new Date() ? 'Activa' : 'Terminada'}</Etiqueta>
        </div>)}
      </section>}
      {folha}
    </Pagina>
  );
}
