'use client';
import Link from 'next/link';
import { cld, mt } from '@/lib/format';
import { Pagina, Estado, Vazio, useDados } from '@/components/servicos/Base';

export default function Servicos() {
  const { d, erro, carregar } = useDados('/products?category=' + encodeURIComponent('Serviços') + '&limit=24');
  return (
    <Pagina icone="store" titulo="Sokofy Services" frase="Encontre quem faz o trabalho, ou mostre o que sabe fazer.">
      <Link className="btn btn-primary btn-block" href="/servicos/novo">Publicar o meu serviço</Link>
      <Estado d={d} erro={erro} tentar={carregar} />
      {d && !d.products?.length && <Vazio icone="store" titulo="Ainda não há serviços" texto="Seja o primeiro a publicar um." />}
      {d?.products?.map((p) => (
        <article key={p.id} className="sv-card">
          {p.images?.[0]?.url && <img className="sv-img sv-img--prod" src={cld(p.images[0].url, 800)} alt="" loading="lazy" />}
          <div className="sv-topo"><div><h2>{p.name}</h2><small>{p.bazar?.name}</small></div><span className="sv-valor">{mt(p.price)}</span></div>
          <Link className="btn btn-primary btn-block" href={`/produto/${p.slug || p.id}`}>Contratar</Link>
        </article>
      ))}
    </Pagina>
  );
}
