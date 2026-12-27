'use client';
// Painel único: o que publicou em cada módulo e como está a correr.
import { useState } from 'react';
import Link from 'next/link';
import ResumoMes from '@/components/ecossistema/ResumoMes';
import Grafico from '@/components/ecossistema/Grafico';
import { mt } from '@/lib/format';
import { eServico } from '@/lib/categorias';
import { Pagina, Estado, Etiqueta, useDados } from '@/components/servicos/Base';

const Anunciar = ({ titulo, para }) => <Link className="btn btn-ghost btn-sm" href={`/ads?titulo=${encodeURIComponent(titulo)}&para=${encodeURIComponent(para)}`}>Anunciar</Link>;

function Bloco({ titulo, q, itens, criar, rotulo, linha, filtro }) {
  return (
    <section className="sv-card">
      <div className="sv-topo"><h2>{titulo}</h2>{q.d && <span className="sv-valor">{itens.length}</span>}</div>
      {filtro}
      <Estado d={q.d} erro={q.erro} tentar={q.carregar} />
      {q.d && !itens.length && <p>Ainda nada publicado.</p>}
      {itens.slice(0, 5).map((x) => { const [nome, info, accao] = linha(x); return (
        <div key={x.id} className="sv-topo"><div><h3>{nome}</h3><small>{info}</small></div>{accao}</div>
      ); })}
      <Link className="btn btn-outline btn-block" href={criar}>{rotulo}</Link>
    </section>
  );
}

export default function Painel() {
  const avisos = useDados('/notifications?limit=3');
  const ads = useDados('/ads'), jobs = useDados('/jobs/mine'), ev = useDados('/events'), prod = useDados('/products/mine?limit=100');
  const anuncios = ads.d?.mine || [];
  const [metrica, setMetrica] = useState('views'), [ver, setVer] = useState('');
  const soma = (k) => anuncios.reduce((t, a) => t + (a[k] || 0), 0);
  const estado = (a) => (a.status === 'PENDENTE' ? 'Em análise' : a.status === 'REJEITADA' ? 'Rejeitado' : new Date(a.endsAt) < new Date() ? 'Terminado' : 'No ar');
  const valor = (a) => (metrica === 'ctr' ? (a.views ? (a.clicks / a.views) * 100 : 0) : a[metrica] || 0);
  const pontos = [...anuncios].filter((a) => a.status !== 'PENDENTE' && a.status !== 'REJEITADA')
    .sort((a, b) => new Date(a.endsAt) - new Date(b.endsAt)).slice(-8).map((a) => ({ id: a.id, nome: a.title, v: valor(a) }));
  const modulos = [
    ['Anúncios', anuncios.length],
    ['Serviços', (prod.d?.products || []).filter((p) => eServico(p.category)).length],
    ['Vagas', (jobs.d?.jobs || []).filter((j) => j.status === 'ACTIVA').length],
    ['Eventos', (ev.d?.mine || []).length],
  ];
  const total = modulos.reduce((n, [, v]) => n + v, 0);
  return (
    <Pagina icone="pulse" titulo="O seu painel" frase="Anúncios, serviços, vagas e eventos num só lugar.">
      {ads.d && <div className="sv-metricas">
        <div><small>Visualizações dos anúncios</small><h2>{soma('views')}</h2></div>
        <div><small>Cliques</small><h2>{soma('clicks')}</h2></div>
        <div><small>CTR</small><h2>{soma('views') ? ((soma('clicks') / soma('views')) * 100).toFixed(1) : '0.0'}%</h2></div>
        <div><small>No ar</small><h2>{anuncios.filter((a) => estado(a) === 'No ar').length}</h2></div>
        <div><small>Investido</small><h2>{mt(anuncios.filter((a) => a.status !== 'REJEITADA').reduce((t, a) => t + a.paid, 0))}</h2></div>
      </div>}
      <ResumoMes daily={ads.d?.daily} />
      {pontos.length > 0 && <section className="sv-card">
        <h2>Desempenho dos anúncios</h2>
        <div className="sv-chips" role="group" aria-label="Métrica">{[['views', 'Visualizações'], ['clicks', 'Cliques'], ['ctr', 'CTR']].map(([k, n]) => <button key={k} type="button" aria-pressed={metrica === k} onClick={() => setMetrica(k)}>{n}</button>)}</div>
        <Grafico dados={pontos} formato={metrica === 'ctr' ? (v) => `${v.toFixed(1)}%` : undefined} />
        <small className="sv-meta">Cada ponto é um anúncio, ordenado pela data de fim.</small>
      </section>}
      {total > 0 && <section className="sv-card">
        <h2>O que publicou, por serviço</h2>
        {modulos.map(([n, v]) => <div key={n} className="sv-barra"><span>{n}</span><i><b style={{ width: `${(v / total) * 100}%` }} /></i><span>{v}</span></div>)}
      </section>}
      <Bloco titulo="Anúncios" q={ads} itens={anuncios.filter((a) => !ver || estado(a) === ver)}
        filtro={anuncios.length > 0 && <div className="sv-chips sv-chips--linha" role="group" aria-label="Estado">{['', 'No ar', 'Em análise', 'Terminado', 'Rejeitado'].map((e) => <button key={e} type="button" aria-pressed={ver === e} onClick={() => setVer(e)}>{e || 'Todos'}</button>)}</div>} criar="/ads" rotulo="Criar anúncio" linha={(a) => [a.title, `${a.zone || 'Todo o país'}: ${a.views} visualizações, ${a.clicks} cliques (${a.views ? Math.round((a.clicks / a.views) * 100) : 0}%)`, <Etiqueta key="e">{estado(a)}</Etiqueta>]} />
      <Bloco titulo="Serviços" q={prod} itens={(prod.d?.products || []).filter((p) => eServico(p.category))} criar="/servicos/novo" rotulo="Publicar serviço" linha={(p) => [p.name, `${mt(p.price)}, ${p.views || 0} visualizações`, <Anunciar key="i" titulo={p.name} para={`/produto/${p.slug || p.id}`} />]} />
      <Bloco titulo="Vagas" q={jobs} itens={(jobs.d?.jobs || []).filter((j) => j.status === 'ACTIVA')} criar="/vagas?aba=publicar" rotulo="Publicar vaga" linha={(j) => [j.title, `${j.applications?.length || 0} candidaturas`, <span key="i" style={{ display: 'flex', gap: 4 }}><Link className="btn btn-ghost btn-sm" href="/vagas?aba=minhas">Destacar</Link><Anunciar titulo={j.title} para={`/vagas?abrir=${j.id}`} /></span>]} />
      <Bloco titulo="Eventos" q={ev} itens={ev.d?.mine || []} criar="/eventos?aba=meus" rotulo="Organizar evento" linha={(e) => [e.title, `${e.sold} de ${e.capacity} bilhetes vendidos`, e.status === 'APROVADO' && new Date(e.startsAt) > new Date() ? <Anunciar key="i" titulo={e.title} para={`/eventos?abrir=${e.id}`} /> : null]} />
      {avisos.d?.notifications?.length > 0 && <section className="sv-card">
        <div className="sv-topo"><h2>Notificações recentes</h2><Link href="/notificacoes">Ver todas</Link></div>
        {avisos.d.notifications.slice(0, 3).map((n) => <div key={n.id} className="sv-topo"><div><h3>{n.title}</h3><small>{n.message}</small><small>{new Date(n.createdAt).toLocaleDateString('pt-MZ')}</small></div></div>)}
      </section>}
    </Pagina>
  );
}
