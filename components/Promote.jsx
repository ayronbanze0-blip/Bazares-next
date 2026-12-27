'use client';
// Promoção simples de um produto ou serviço que já existe. O preço e o pagamento são validados pelo servidor.
import { useState } from 'react';
import Link from 'next/link';
import { request } from '@/lib/api';
import { cld, mt } from '@/lib/format';
import { Pagina, Estado, Vazio, Etiqueta, useDados, usePagamento } from '@/components/servicos/Base';

const PLANOS = [[1, 50], [3, 120], [7, 250]];
const activa = (p) => p.featured && p.featuredUntil && new Date(p.featuredUntil) > new Date();

export default function Promote() {
  const { d, erro, carregar } = useDados('/products/mine?limit=100');
  const pro = useDados('/pro/me');
  const [pagar, folha] = usePagamento();
  const [escolhido, setEscolhido] = useState(null);
  const gratis = Number(pro.d?.freeLeft) || 0;
  const lista = d?.products || [];

  const promover = (p, days, preco) => pagar({
    titulo: 'Sokofy Promote', detalhe: `${p.name}, ${days} ${days === 1 ? 'dia' : 'dias'}`, preco,
    enviar: (pedidoId) => request('POST', '/boosts', { body: { productId: p.id, days, pedidoId } }),
    sucesso: 'A promoção está activa.', depois: () => { setEscolhido(null); carregar(); pro.carregar(); },
  });

  return (
    <Pagina icone="box" titulo="Sokofy Promote" frase="Aumenta a visibilidade das tuas publicações." passos={['Escolhe o produto', 'Escolhe a duração', 'Confirma o pagamento']}>
      <Estado d={d} erro={erro} tentar={carregar} />
      {d && !lista.length && <Vazio icone="box" titulo="Ainda não tens nada para promover" texto="Publica um produto e volta aqui."><Link className="btn btn-primary" href="/novo-produto">Publicar produto</Link></Vazio>}
      {lista.map((p) => (
        <article key={p.id} className="sv-card">
          <div className="sv-topo">
            {p.images?.[0]?.url && <img src={cld(p.images[0].url, 160)} alt="" width="52" height="52" loading="lazy" style={{ borderRadius: 10, objectFit: 'cover' }} />}
            <div style={{ flex: 1, minWidth: 0 }}><h3>{p.name}</h3><small>{mt(p.price)}, {p.views || 0} visualizações</small></div>
            {activa(p) && <Etiqueta tom="bom">Em destaque até {new Date(p.featuredUntil).toLocaleDateString('pt-MZ')}</Etiqueta>}
          </div>
          {escolhido === p.id
            ? PLANOS.map(([dias, preco]) => {
              const oferta = dias === 1 && gratis > 0;
              return <button key={dias} type="button" className="btn btn-outline btn-block" onClick={() => promover(p, dias, oferta ? 0 : preco)}>{dias} {dias === 1 ? 'dia' : 'dias'}: {oferta ? `grátis com Pro (restam ${gratis})` : mt(preco)}</button>;
            })
            : <button type="button" className="btn btn-primary btn-block" onClick={() => setEscolhido(p.id)}>Promover</button>}
        </article>
      ))}
      {folha}
    </Pagina>
  );
}
