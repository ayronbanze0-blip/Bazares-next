'use client';
import { partilharLigacao } from '@/lib/partilhar';
import { useState } from 'react';
import Link from 'next/link';
import Icone from '@/components/Icone';
import { cld, mt } from '@/lib/format';
import { Pagina, Estado, Vazio, Campo, useDados } from '@/components/servicos/Base';

export default function Servicos() {
  const { d, erro, carregar } = useDados('/products?category=' + encodeURIComponent('Serviços') + '&limit=24');
  const [q, setQ] = useState(''), [ordem, setOrdem] = useState('');
  const limpo = (t) => String(t || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
  const lista = (d?.products || []).filter((p) => limpo(`${p.name} ${p.bazar?.name || ''}`).includes(limpo(q.trim())));
  if (ordem) lista.sort((a, b) => (ordem === 'nota' ? (b.rating || 0) - (a.rating || 0) : ordem === 'menor' ? a.price - b.price : b.price - a.price));
  return (
    <Pagina icone="store" titulo="Soko Services" frase="Contrate serviços de qualidade.">
      <Link className="btn btn-primary btn-block" href="/servicos/novo">Publicar o meu serviço</Link>
      <Estado d={d} erro={erro} tentar={carregar} />
      {!!d?.products?.length && <>
        <Campo rotulo="Procurar serviço" type="search" value={q} onChange={(e) => setQ(e.target.value)} />
        <Campo rotulo="Ordenar" como="select" value={ordem} onChange={(e) => setOrdem(e.target.value)}>
          <option value="">Sem ordem</option><option value="menor">Mais barato primeiro</option><option value="maior">Mais caro primeiro</option><option value="nota">Melhor avaliados</option>
        </Campo>
        {!lista.length && <Vazio icone="store" titulo="Nenhum serviço encontrado" texto="Experimente outra palavra." />}
      </>}
      {d && !d.products?.length && <Vazio icone="store" titulo="Ainda não há serviços" texto="Seja o primeiro a publicar um." />}
      {lista.map((p) => (
        <article key={p.id} className="sv-card">
          {p.images?.[0]?.url && <img className="sv-img sv-img--prod" src={cld(p.images[0].url, 800)} alt="" loading="lazy" />}
          <div className="sv-topo"><div><h2>{p.name}</h2><small>{p.bazar?.name}</small>{p.ratingCount > 0 && <small><Icone n="star" s={13} /> {Number(p.rating || 0).toFixed(1)} ({p.ratingCount} {p.ratingCount === 1 ? 'avaliação' : 'avaliações'})</small>}</div><span className="sv-valor">{mt(p.price)}</span></div>
          <Link className="btn btn-primary btn-block" href={`/produto/${p.slug || p.id}`}>Contratar</Link>
          <button type="button" className="btn btn-ghost btn-sm" onClick={() => partilharLigacao(p.name, `/produto/${p.slug || p.id}`)}>Partilhar</button>
        </article>
      ))}
    </Pagina>
  );
}
