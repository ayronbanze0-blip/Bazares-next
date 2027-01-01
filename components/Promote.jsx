'use client';
import { PlanosPromote } from '@/components/FolhasLote2';
import Ajuda from '@/components/ecossistema/Ajuda';
import { baixarCsv } from '@/lib/csv';
import Cartaz from '@/components/criacao/Cartaz';
import { cartazProduto } from '@/lib/cartazes';
import Estatisticas from '@/components/ui/Estatisticas';
// Promoção simples de um produto ou serviço que já existe. O preço e o pagamento são validados pelo servidor.
import { useState } from 'react';
import Link from 'next/link';
import { request } from '@/lib/api';
import { cld, mt } from '@/lib/format';
import './promote.css';
import { Estado, useDados, usePagamento } from '@/components/servicos/Base';
import Icone from '@/components/Icone';
import { eServico } from '@/lib/categorias';
import { Tela, Pilulas, Titulo } from '@/components/mk/Pecas';

const PLANOS = [[1, 50], [3, 120], [7, 250]];
const PLANOS_SERVICO = [[7, 300], [14, 600], [28, 1200]]; // 300 MT por semana
const activa = (p) => p.featured && p.featuredUntil && new Date(p.featuredUntil) > new Date();

export default function Promote() {
  const { d, erro, carregar } = useDados('/products/mine?limit=100');
  const serv = useDados('/services/mine');
  const pro = useDados('/pro/me');
  const hist = useDados('/boosts');
  const [pagar, folha] = usePagamento();
  const [escolhido, setEscolhido] = useState(''), [dias, setDias] = useState(7);
  const [tipo, setTipo] = useState('produto');
  const gratis = Number(pro.d?.freeLeft) || 0;
  const [ver, setVer] = useState('todas');
  const [cartaz, setCartaz] = useState(null);
  const todos = [...(d?.products || []).filter((x) => !eServico(x.category)), ...(serv.d?.services || []).map((x) => ({ ...x, category: 'Serviços' }))];
  const lista = todos.filter((x) => eServico(x.category) === (tipo === 'servico'));
  const p = lista.find((x) => String(x.id) === escolhido);
  // A tabela vem do servidor; os valores fixos só valem para um servidor ainda não actualizado.
  const tabela = (t) => (hist.d?.precos ? Object.entries(hist.d.precos[t]).map(([n, v]) => [Number(n), v]) : t === 'servico' ? PLANOS_SERVICO : PLANOS);
  const planos = tabela(tipo === 'servico' ? 'servico' : 'produto');
  const [objectivo, setObjectivo] = useState('VISITAS');
  const preco = dias <= gratis ? 0 : planos.find(([n]) => n === dias)[1];

  const promover = (p, days, preco) => pagar({
    titulo: 'Sokofy Promote', detalhe: `${p.name}, ${days} ${days === 1 ? 'dia' : 'dias'}`, preco,
    enviar: (pedidoId) => request('POST', '/boosts', { body: { productId: p.id, days, pedidoId, preco: planos.find(([n]) => n === days)[1], objective: objectivo } }),
    sucesso: 'A promoção está activa.', depois: () => { setEscolhido(''); carregar(); serv.carregar(); pro.carregar(); hist.carregar(); },
  });

  const Seta = () => <Icone n="chevronDown" s={15} w={2.2} />;
  const nome = tipo === 'servico' ? 'Serviço' : 'Produto';
  return (
    <Tela>
      <Pilulas itens={[['i', 'Início', '/business'], ['p', 'Painel', '/ecossistema/painel'], ['promote', 'Promote'], ['a', 'Ads', '/ads']]} valor="promote" />
      <Titulo icone="arrowUpRight" titulo="Sokofy Promote" frase="Promova os seus produtos e serviços." />
      <Ajuda modulo="promote" />
      <Estado d={d} erro={erro} tentar={carregar} />
      <form onSubmit={(ev) => { ev.preventDefault(); if (p) promover(p, dias, preco); }}>
        <h3 className="mk-h">Criar promoção</h3>
        <label className="mk-campo">Tipo
          <span className="mk-caixinha"><select value={tipo} onChange={(ev) => { setTipo(ev.target.value); setEscolhido(''); setDias(7); setObjectivo('VISITAS'); }}><option value="produto">Produto</option><option value="servico">Serviço</option></select><Seta /></span>
        </label>
        <fieldset className="pm-lista">
          <legend>Escolha o {nome.toLowerCase()}</legend>
          {lista.map((x) => (
            <label key={x.id} className={`pm-item${String(x.id) === escolhido ? ' on' : ''}`}>
              <input type="radio" name="item" value={x.id} checked={String(x.id) === escolhido} onChange={() => setEscolhido(String(x.id))} />
              {x.images?.[0]?.url ? <img src={cld(x.images[0].url, 120)} alt="" loading="lazy" /> : <span className="pm-vazio" />}
              <span><b>{x.name}</b><small>{mt(x.price)}{activa(x) ? ' · em destaque' : ''}</small></span>
            </label>
          ))}
        </fieldset>
        <label className="mk-campo">Objectivo
          <span className="mk-caixinha"><select value={objectivo} onChange={(ev) => setObjectivo(ev.target.value)}><option value="VISITAS">Mais visitas</option>{tipo === 'produto' && <option value="ENCOMENDAS">Mais encomendas</option>}</select><Seta /></span>
        </label>
        <PlanosPromote planos={planos} dias={dias} gratis={gratis} mudar={setDias} />
        {d && !lista.length && <p className="mk-sub">Ainda não tem nada deste tipo. <Link href={tipo === 'servico' ? '/servicos/novo' : '/novo-produto'}>Publicar agora</Link></p>}
        {p && activa(p) && <span className="mk-estado mk-estado--bom">Em destaque até {new Date(p.featuredUntil).toLocaleDateString('pt-MZ')}</span>}
        {p && <button type="button" className="mk-btn mk-btn--linha" onClick={() => setCartaz(cartazProduto(p, tipo === 'servico'))}>Criar cartaz para partilhar</button>}
        <button type="submit" className="mk-btn" disabled={!p}>Promover {dias} {dias === 1 ? 'dia' : 'dias'} · {preco ? mt(preco) : `grátis (restam ${gratis} ${gratis === 1 ? 'dia' : 'dias'})`}</button>
      </form>
      {hist.d?.boosts?.length > 0 && <section className="mk-caixa">
        <h3 className="mk-h">Histórico de promoções</h3>
        <Estatisticas itens={[['Activas', hist.d.boosts.filter((b) => new Date(b.endsAt) > new Date()).length], ['Total', hist.d.boosts.length], ['Investido', mt(hist.d.boosts.reduce((s, b) => s + Number(b.paid || 0), 0))]]} />
        <select className="input" value={ver} onChange={(ev) => setVer(ev.target.value)} aria-label="Filtrar promoções" style={{ width: '100%', marginBottom: 8 }}><option value="todas">Todas</option><option value="activas">Activas</option><option value="fim">Terminadas</option></select>
        <button type="button" className="btn btn-ghost btn-sm" onClick={() => baixarCsv('promocoes.csv', [['Publicação', 'Início', 'Fim', 'Dias', 'Pago (MT)'], ...hist.d.boosts.map((b) => [todos.find((x) => x.id === b.productId)?.name || 'Produto', String(b.createdAt).slice(0, 10), String(b.endsAt).slice(0, 10), b.days, b.paid || 0])])}>Exportar histórico (CSV)</button>
        {hist.d.boosts.filter((b) => ver === 'todas' || (new Date(b.endsAt) > new Date()) === (ver === 'activas')).map((b) => { const viva = new Date(b.endsAt) > new Date(); return <div key={b.id} className="mk-fila">
          <div className="mk-cresce"><b>{todos.find((x) => x.id === b.productId)?.name || 'Produto'}</b><span className="mk-sub">{b.days} {b.days === 1 ? 'dia' : 'dias'}, {b.paid ? mt(b.paid) : 'grátis'}, {new Date(b.createdAt).toLocaleDateString('pt-MZ')}</span>{(b.views != null || b.orders != null) && <span className="mk-sub">{[b.views != null && `${b.views} visitas`, b.orders != null && `${b.orders} encomendas`].filter(Boolean).join(' · ')}{b.objective ? ` · objectivo: ${b.objective === 'ENCOMENDAS' ? 'encomendas' : 'visitas'}` : ''}</span>}</div>
          <span className={`mk-estado${viva ? ' mk-estado--bom' : ''}`}>{viva ? 'Activa' : 'Terminada'}</span>
          {!viva && todos.some((x) => x.id === b.productId) && <button type="button" className="btn btn-ghost btn-sm" onClick={() => { const x = todos.find((y) => y.id === b.productId); setTipo(eServico(x.category) ? 'servico' : 'produto'); setEscolhido(String(x.id)); setDias(tabela(eServico(x.category) ? 'servico' : 'produto').some(([n]) => n === b.days) ? b.days : 7); window.scrollTo({ top: 0, behavior: 'smooth' }); }}>Repetir</button>}
        </div>; })}
      </section>}
      {cartaz && <Cartaz dados={cartaz} fechar={() => setCartaz(null)} />}
      {folha}
    </Tela>
  );
}
