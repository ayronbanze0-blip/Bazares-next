'use client';
import Link from 'next/link';
import { mt } from '@/lib/format';
import { Pagina, useDados } from '@/components/servicos/Base';

export default function Precos() {
  const ads = useDados('/ads'), jobs = useDados('/jobs'), pro = useDados('/pro/me');
  const vaga = Object.entries(jobs.d?.featurePrices || {}).map(([d, p]) => `${d} dias: ${mt(p)}`).join(', ');
  const linhas = [
    ['Ads', ads.d?.pricePerDay ? `${mt(ads.d.pricePerDay)} por dia` : '', '/ads'],
    ['Promote', `1 dia: ${mt(50)}, 3 dias: ${mt(120)}, 7 dias: ${mt(250)}`, '/meus-produtos?promover=1'],
    ['Vaga em destaque', vaga, '/vagas?aba=minhas'],
    ['Pro', pro.d?.price ? mt(pro.d.price) : '', '/pro'],
  ];
  return (
    <Pagina icone="wallet" titulo="Preços" repetido frase="Tudo se paga pela carteira. Procurar e candidatar-se a vagas é grátis.">
      {linhas.map(([t, v, href]) => (
        <article key={t} className="sv-card"><h2>Sokofy {t}</h2><p>{v || 'Ver o preço na página.'}</p><Link className="btn btn-primary btn-block" href={href}>Abrir</Link></article>
      ))}
    </Pagina>
  );
}
