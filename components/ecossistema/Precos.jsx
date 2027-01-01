'use client';
import { useState } from 'react';
import { mt } from '@/lib/format';
import { Pagina, useDados } from '@/components/servicos/Base';
import Folha from '@/components/financeiro/Folha';
import ItemFolha from '@/components/ui/ItemFolha';

const PROMOTE = [[1, 50], [3, 120], [7, 250]];
const numero = { fontSize: 26, fontWeight: 800, letterSpacing: '-0.02em', fontVariantNumeric: 'tabular-nums' };

export default function Precos() {
  const ads = useDados('/ads'), jobs = useDados('/jobs'), pro = useDados('/pro/me'), ev = useDados('/events'), wal = useDados('/wallet/summary');
  const [aberto, setAberto] = useState(null), [dias, setDias] = useState(7);
  const dia = ads.d?.pricePerDay, vagas = Object.entries(jobs.d?.featurePrices || {});
  const pc = (v) => (v === undefined || v === null ? '—' : `${v}%`);
  // Só valores que o servidor devolve; sem resposta mostra-se um traço, nunca um preço inventado.
  const planos = [
    { id: 'ads', ico: 'bell', nome: 'Sokofy Ads', para: 'Anúncio no feed e no Explorar', preco: dia ? mt(dia) : '—', un: 'por dia', href: '/ads', cta: 'Criar campanha', inclui: ['Analisado antes de ir para o ar', 'Se for rejeitado, o dinheiro volta à carteira'] },
    { id: 'promote', ico: 'pulse', nome: 'Sokofy Promote', para: 'Destacar um produto ou serviço', preco: mt(50), un: 'desde, por 1 dia', href: '/promote', cta: 'Promover', inclui: PROMOTE.map(([d, p]) => `${d} ${d === 1 ? 'dia' : 'dias'}: ${mt(p)}`) },
    { id: 'vaga', ico: 'tools', nome: 'Vaga em destaque', para: 'Mais visibilidade para recrutar', preco: vagas.length ? mt(Math.min(...vagas.map(([, p]) => Number(p)))) : '—', un: 'desde', href: '/vagas?aba=minhas', cta: 'Destacar vaga', inclui: vagas.map(([d, p]) => `${d} dias: ${mt(p)}`) },
    { id: 'pro', ico: 'check', nome: 'Sokofy Pro', para: 'Para quem vende e recruta com frequência', preco: pro.d?.price ? mt(pro.d.price) : '—', un: 'por 30 dias', href: '/pro', cta: 'Conhecer o Pro', inclui: ['7 dias de Sokofy Promote grátis em cada 30 dias', 'Até 20 vagas activas, em vez de 5', 'Não renova sozinho'] },
  ];
  const p = planos.find((x) => x.id === aberto);
  return (
    <Pagina icone="wallet" titulo="Preços" repetido frase="Publique de graça. Pague só quando quiser chegar a mais pessoas.">
      {planos.map((x) => (
        <article key={x.id} className="sv-card">
          <h2 style={{ margin: 0 }}>{x.nome}</h2>
          <p className="u-caption" style={{ margin: '2px 0 10px' }}>{x.para}</p>
          <p style={{ margin: '0 0 12px' }}><span style={numero}>{x.preco}</span> <span className="u-caption">{x.un}</span></p>
          <button type="button" className="btn btn-primary btn-block" onClick={() => setAberto(x.id)}>Ver o que inclui</button>
        </article>
      ))}
      <article className="sv-card">
        <h2>Taxas</h2>
        <ItemFolha ico="wallet" titulo={`Levantamento: ${pc(wal.d?.withdrawFeePct)}`} texto={wal.d?.withdrawOperatorFeePct > 0 ? `Mais ${wal.d.withdrawOperatorFeePct}% da operadora` : 'Cobrada quando retira dinheiro'} href="/carteira" />
        <ItemFolha ico="users" titulo={`Venda de bilhetes: ${pc(ev.d?.feePct)}`} texto="Comissão sobre eventos pagos" href="/eventos" />
        <ItemFolha ico="compass" titulo="Procurar e candidatar-se a vagas" texto="Sempre grátis" href="/vagas" />
      </article>
      {p && <Folha titulo={p.nome} sub={p.para} fechar={() => setAberto(null)}>
        <ul className="sv-lista">{p.inclui.map((t) => <li key={t}>{t}</li>)}</ul>
        {p.id === 'ads' && dia > 0 && <div className="sv-recibo">
          <label>Duração: <b>{dias} {dias === 1 ? 'dia' : 'dias'}</b><input type="range" min="1" max="30" value={dias} onChange={(e) => setDias(Number(e.target.value))} style={{ width: '100%' }} /></label>
          <div><span>Total estimado</span><strong>{mt(dia * dias)}</strong></div>
        </div>}
        <ItemFolha ico="plus" titulo={p.cta} texto="O pagamento é feito pela carteira" href={p.href} />
      </Folha>}
    </Pagina>
  );
}
