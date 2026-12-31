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
import { mt } from '@/lib/format';
import { Estado, useDados, usePagamento } from '@/components/servicos/Base';
import Icone from '@/components/Icone';
import { eServico } from '@/lib/categorias';
import { Tela, Pilulas, Titulo } from '@/components/mk/Pecas';

const PLANOS = [[1, 50], [3, 120], [7, 250]];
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
  const preco = dias === 1 && gratis > 0 ? 0 : PLANOS.find(([n]) => n === dias)[1];

  const promover = (p, days, preco) => pagar({
    titulo: 'Sokofy Promote', detalhe: `${p.name}, ${days} ${days === 1 ? 'dia' : 'dias'}`, preco,
    enviar: (pedidoId) => request('POST', '/boosts', { body: { productId: p.id, days, pedidoId } }),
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
          <span className="mk-caixinha"><select value={tipo} onChange={(ev) => { setTipo(ev.target.value); setEscolhido(''); }}><option value="produto">Produto</option><option value="servico">Serviço</option></select><Seta /></span>
        </label>
        <label className="mk-campo">{nome}
          <span className="mk-caixinha"><Icone n="search" s={15} w={2} /><select required value={escolhido} onChange={(ev) => setEscolhido(ev.target.value)}>
            <option value="">Selecionar {nome.toLowerCase()}</option>
            {lista.map((x) => <option key={x.id} value={x.id}>{x.name}</option>)}
          </select><Seta /></span>
        </label>
        <PlanosPromote planos={PLANOS} dias={dias} gratis={gratis} mudar={setDias} />
        {d && !lista.length && <p className="mk-sub">Ainda não tem nada deste tipo. <Link href={tipo === 'servico' ? '/servicos/novo' : '/novo-produto'}>Publicar agora</Link></p>}
        {p && activa(p) && <span className="mk-estado mk-estado--bom">Em destaque até {new Date(p.featuredUntil).toLocaleDateString('pt-MZ')}</span>}
        {p && <button type="button" className="mk-btn mk-btn--linha" onClick={() => setCartaz(cartazProduto(p, tipo === 'servico'))}>Criar cartaz para partilhar</button>}
        <label className="mk-campo">Duração
          <span className="mk-caixinha"><Icone n="clock" s={15} w={2} /><select value={dias} onChange={(ev) => setDias(Number(ev.target.value))}>{PLANOS.map(([n]) => <option key={n} value={n}>{n} {n === 1 ? 'dia' : 'dias'}</option>)}</select><Seta /></span>
        </label>
        <label className="mk-campo">Orçamento
          <span className="mk-caixinha"><Icone n="wallet" s={15} w={2} /><input readOnly value={preco ? mt(preco) : `Grátis com Pro (restam ${gratis})`} /></span>
        </label>
        <button type="submit" className="mk-btn" disabled={!p}>Criar promoção</button>
      </form>
      {hist.d?.boosts?.length > 0 && <section className="mk-caixa">
        <h3 className="mk-h">Histórico de promoções</h3>
        <Estatisticas itens={[['Activas', hist.d.boosts.filter((b) => new Date(b.endsAt) > new Date()).length], ['Total', hist.d.boosts.length], ['Investido', mt(hist.d.boosts.reduce((s, b) => s + Number(b.paid || 0), 0))]]} />
        <select className="input" value={ver} onChange={(ev) => setVer(ev.target.value)} aria-label="Filtrar promoções" style={{ width: '100%', marginBottom: 8 }}><option value="todas">Todas</option><option value="activas">Activas</option><option value="fim">Terminadas</option></select>
        <button type="button" className="btn btn-ghost btn-sm" onClick={() => baixarCsv('promocoes.csv', [['Publicação', 'Início', 'Fim', 'Dias', 'Pago (MT)'], ...hist.d.boosts.map((b) => [todos.find((x) => x.id === b.productId)?.name || 'Produto', String(b.createdAt).slice(0, 10), String(b.endsAt).slice(0, 10), b.days, b.paid || 0])])}>Exportar histórico (CSV)</button>
        {hist.d.boosts.filter((b) => ver === 'todas' || (new Date(b.endsAt) > new Date()) === (ver === 'activas')).map((b) => { const viva = new Date(b.endsAt) > new Date(); return <div key={b.id} className="mk-fila">
          <div className="mk-cresce"><b>{todos.find((x) => x.id === b.productId)?.name || 'Produto'}</b><span className="mk-sub">{b.days} {b.days === 1 ? 'dia' : 'dias'}, {b.paid ? mt(b.paid) : 'grátis'}, {new Date(b.createdAt).toLocaleDateString('pt-MZ')}</span></div>
          <span className={`mk-estado${viva ? ' mk-estado--bom' : ''}`}>{viva ? 'Activa' : 'Terminada'}</span>
          {!viva && todos.some((x) => x.id === b.productId) && <button type="button" className="btn btn-ghost btn-sm" onClick={() => { const x = todos.find((y) => y.id === b.productId); setTipo(eServico(x.category) ? 'servico' : 'produto'); setEscolhido(String(x.id)); if (PLANOS.some(([n]) => n === b.days)) setDias(b.days); window.scrollTo({ top: 0, behavior: 'smooth' }); }}>Repetir</button>}
        </div>; })}
      </section>}
      {cartaz && <Cartaz dados={cartaz} fechar={() => setCartaz(null)} />}
      {folha}
    </Tela>
  );
}
