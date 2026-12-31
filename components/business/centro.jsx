'use client';
// Vendas, dinheiro e análise. Reutiliza as secções de /mais, os fluxos da carteira e a disputa da encomenda:
// aqui só se junta o que já existe e se fazem contas sobre dados que o servidor devolve.
import { useCallback, useEffect, useState } from 'react';
import { request, descarregar } from '@/lib/api';
import { avisar } from '@/lib/avisos';
import { mt, plural } from '@/lib/format';
import { TX, TX_ESTADO, dataLonga } from '@/lib/dinheiro';
import { baixarCsv } from '@/lib/csv';
import { useSession } from '@/lib/session';
import { useDados } from '@/components/servicos/Base';
import { Secao, Kv } from '@/components/mais/Mais';
import { SECOES } from '@/lib/mais-cfg';
import { ListaOperacoes, Recibo } from '@/components/financeiro/fluxos';
import FinancasVendedor from '@/components/financeiro/FinancasVendedor';
import DisputaEncomenda from '@/components/comercio/DisputaEncomenda';
import { Grupo, Item, Numeros, Texto, Nada, Botoes, Chips, Dados } from './Folhas';

const dia = (d) => (d ? new Date(d).toLocaleDateString('pt-MZ', { day: 'numeric', month: 'short', year: 'numeric' }) : '—');
const n = (v) => Number(v || 0);
const soma = (l, k = 'total') => l.reduce((s, x) => s + n(x[k]), 0);
const pct = (a, b) => (b ? `${Math.round((a / b) * 100)}%` : '—');

/* ── Secções de /mais dentro de uma folha ── */
const seccao = (id) => function Seccao() { return <Secao sec={SECOES.find((x) => x.id === id)} semCabecalho />; };
const Saude = () => <Dados de="/seller/products/health">{(d) => <Kv o={d} />}</Dados>;
const Visitas = () => <Dados de="/seller/views/summary?days=30">{(d) => <><Texto>Últimos 30 dias.</Texto><Kv o={d} /></>}</Dados>;

/* ── Desempenho do negócio ── */
function Desempenho({ abrir }) {
  return <Dados de="/orders/received?limit=200">{(d) => <Dados de="/products/mine?limit=100">{(q) => {
    const l = d.orders || [], prods = q.products || [];
    if (!l.length) return <Nada>Os números aparecem com a primeira encomenda.</Nada>;
    const idade = (o) => (Date.now() - new Date(o.createdAt)) / 864e5;
    const ent = l.filter((o) => o.status === 'ENTREGUE'), mes = ent.filter((o) => idade(o) < 30), antes = ent.filter((o) => idade(o) >= 30 && idade(o) < 60);
    const var30 = l.length < 200 && soma(antes) > 0 ? Math.round((soma(mes) / soma(antes) - 1) * 100) : null;
    // Cliente novo: a primeira encomenda (das carregadas) foi nos últimos 30 dias.
    const primeira = new Map();
    l.filter((o) => o.status !== 'CANCELADA').forEach((o) => { const k = o.buyerId || o.buyer?.id; if (k) primeira.set(k, Math.max(primeira.get(k) ?? 0, idade(o))); });
    const novos = [...primeira.values()].filter((i) => i < 30).length;
    const views = soma(prods, 'views');
    return <>
      <Numeros n={[[mt(soma(mes)), 'Vendas (30 dias)'], [var30 == null ? '—' : `${var30 > 0 ? '+' : ''}${var30}%`, 'Contra os 30 anteriores'], [mt(ent.length ? Math.round(soma(ent) / ent.length) : 0), 'Valor médio']]} />
      <Grupo t="Vendas">
        <Item ico="box" t="Encomendas entregues" v={ent.length} onClick={() => abrir('vendas')} />
        <Item ico="alertTriangle" t="Taxa de cancelamento" v={pct(l.filter((o) => o.status === 'CANCELADA').length, l.length)} />
        <Item ico="grid" t="Produtos que mais rendem" onClick={() => abrir('por-produto')} />
      </Grupo>
      <Grupo t="Clientes">
        <Item ico="users" t="Novos nos últimos 30 dias" v={novos} />
        <Item ico="users" t="Segmentos" d="Elevado valor, recorrentes e inactivos" onClick={() => abrir('segmentos')} />
      </Grupo>
      <Grupo t="Alcance">
        <Item ico="pulse" t="Visualizações dos produtos" d="Desde a publicação" v={views} />
        <Item ico="sparkle" t="Encomendas por cada 100 visualizações" d="Aproximado: junta períodos diferentes" v={views ? ((l.length / views) * 100).toFixed(1).replace('.', ',') : '—'} />
      </Grupo>
      {l.length >= 200 && <Texto>Contam as 200 encomendas mais recentes.</Texto>}
    </>;
  }}</Dados>}</Dados>;
}

/* ── Disputas ── */
const DISPUTA = { OPEN: 'Aberta', SELLER_RESPONDED: 'Respondida', RESOLVED_REFUND: 'Reembolso', RESOLVED_REJECTED: 'Rejeitada', CANCELLED: 'Cancelada' };
const lista = (d) => d.items || d.disputes || [];
function Disputas({ abrir }) {
  const [so, setSo] = useState('abertas');
  return <><Chips opcoes={[['abertas', 'Abertas'], ['fechadas', 'Fechadas']]} valor={so} mudar={setSo} /><Dados de="/disputes/received?limit=50">{(d) => {
    const l = lista(d).filter((x) => ['OPEN', 'SELLER_RESPONDED'].includes(x.status) === (so === 'abertas'));
    return l.length ? <Grupo>{l.map((x) => <Item key={x.id} ico="alertTriangle" t={`Encomenda #${String(x.orderId).slice(0, 8).toUpperCase()}`} d={dia(x.createdAt)} v={DISPUTA[x.status] || x.status} onClick={() => abrir('disputa', { orderId: x.orderId })} />)}</Grupo> : <Nada>Nenhuma disputa aqui.</Nada>;
  }}</Dados></>;
}
const Disputa = ({ p: { orderId } }) => <><DisputaEncomenda ordem={{ id: orderId }} papel="vendedor" /><Botoes><a className="btn btn-ghost" href={`/encomendas/${orderId}`}>Abrir a encomenda</a></Botoes></>;

/* ── Dinheiro ── */
function Carteira({ abrir }) {
  return <Dados de="/wallet/summary">{(s) => <>
    <Numeros n={[[mt(s.available ?? s.balance), 'Disponível'], [mt(n(s.held) + n(s.escrow?.held)), 'Retido'], [mt(s.escrow?.toRelease), 'A libertar']]} />
    <Numeros n={[[mt(s.month?.in), 'Entrou este mês'], [mt(s.month?.out), 'Saiu este mês']]} />
    <Grupo t="Operações">
      <Item ico="wallet" t="Carregar, levantar e enviar" d="Na carteira, com PIN" href="/carteira" />
      <Item ico="download" t="Depósitos" d="Estado e cancelamento" onClick={() => abrir('depositos')} />
      <Item ico="arrowUpRight" t="Levantamentos" d="Estado e cancelamento" onClick={() => abrir('levantamentos')} />
    </Grupo>
    <Grupo t="Registos">
      <Item ico="pulse" t="Movimentos e recibos" onClick={() => abrir('saldo')} />
      <Item ico="bars" t="Relatório financeiro" d="Entradas e saídas por mês" onClick={() => abrir('relatorio-financeiro')} />
      <Item ico="briefcase" t="Comissões da plataforma" d="O que deve e o que já pagou" onClick={() => abrir('comissoes')} />
    </Grupo>
  </>}</Dados>;
}
const Depositos = () => <ListaOperacoes tipo="deposits" />;
const Levantamentos = () => <ListaOperacoes tipo="withdrawals" />;
const ReciboFolha = ({ p: { id } }) => <Recibo id={id} />;
const Comissoes = () => <FinancasVendedor />;

// Um mês inteiro da carteira (até 5 páginas de 100); avisa quando fica incompleto.
function useMes(mes) {
  const [r, setR] = useState({});
  const carregar = useCallback(async () => {
    setR({});
    const [a, m] = mes.split('-').map(Number);
    const params = { from: `${mes}-01`, to: `${mes}-${new Date(a, m, 0).getDate()}`, limit: 100 };
    try {
      let l = [], pags = 1, p = 1;
      do { const x = await request('GET', '/wallet/me', { params: { ...params, page: p } }); l = l.concat(x?.data?.transactions || []); pags = x?.data?.meta?.pages || 1; p += 1; } while (p <= pags && p <= 5);
      setR({ l, cortado: pags > 5 });
    } catch (e) { setR({ erro: e?.message || 'Não foi possível carregar.' }); }
  }, [mes]);
  useEffect(() => { if (/^\d{4}-\d{2}$/.test(mes)) carregar(); }, [carregar, mes]);
  return { ...r, carregar };
}
function Financeiro({ abrir }) {
  const [mes, setMes] = useState(() => new Date().toLocaleDateString('en-CA').slice(0, 7));
  const { l, cortado, erro, carregar } = useMes(mes);
  const [aDescarregar, setA] = useState(false);
  const validos = (l || []).filter((t) => !['REJEITADA', 'REVERTIDA'].includes(t.status));
  const valor = (dir) => validos.filter((t) => t.direction === dir).reduce((s, t) => s + Math.abs(n(t.amount ?? t.value)), 0);
  const tipos = Object.entries(validos.reduce((a, t) => { const k = `${t.direction}|${t.type}`; a[k] = (a[k] || 0) + Math.abs(n(t.amount ?? t.value)); return a; }, {})).sort((a, b) => b[1] - a[1]);
  const extrato = async () => {
    setA(true);
    try { await descarregar('/wallet/statement/export', {}, `extrato-sokofy-${new Date().toLocaleDateString('en-CA')}.csv`); } catch (e) { avisar(e?.message || 'Não foi possível descarregar.', 'err'); }
    setA(false);
  };
  return <>
    <label className="fl-campo" data-sem-aviso="">Mês<input type="month" value={mes} onChange={(e) => setMes(e.target.value)} /></label>
    {erro ? <><Nada>{erro}</Nada><Botoes><button type="button" className="btn btn-ghost" onClick={carregar}>Tentar de novo</button></Botoes></> : !l ? <Nada>A carregar…</Nada> : <>
      <Numeros n={[[mt(valor('IN')), 'Entradas'], [mt(valor('OUT')), 'Saídas'], [mt(valor('IN') - valor('OUT')), 'Diferença']]} />
      {tipos.length ? <Grupo t="Por tipo">{tipos.map(([k, v]) => { const [dir, tipo] = k.split('|'); return <Item key={k} ico="wallet" t={TX[tipo] || tipo} d={dir === 'IN' ? 'Entrada' : dir === 'OUT' ? 'Saída' : 'Sem sentido definido'} v={mt(v)} />; })}</Grupo> : <Nada>Sem movimentos neste mês.</Nada>}
      {validos.length > 0 && <Botoes><button type="button" className="btn btn-primary" onClick={() => baixarCsv(`carteira-${mes}.csv`, [['Data', 'Tipo', 'Descrição', 'Sentido', 'Valor (MT)', 'Estado'], ...l.map((t) => [dataLonga(t.createdAt), TX[t.type] || t.type, t.description, t.direction, t.amount ?? t.value, TX_ESTADO[t.status] || t.status || ''])])}>Exportar o mês</button></Botoes>}
      {cortado && <Texto>Este mês tem mais de 500 movimentos; contam os 500 mais recentes.</Texto>}
    </>}
    <Botoes><button type="button" className="btn btn-ghost" disabled={aDescarregar} onClick={extrato}>Descarregar extrato completo</button></Botoes>
    <Grupo><Item ico="bars" t="Relatório de vendas" onClick={() => abrir('relatorio-vendas')} /></Grupo>
  </>;
}

/* ── Contas dos eventos ── */
const ContasEventos = ({ abrir }) => <Dados de="/events">{(d) => {
  const m = d.mine || [], fee = n(d.feePct), bruto = (e) => n(e.sold) * n(e.price), liquido = (l) => Math.round(l.reduce((s, e) => s + bruto(e), 0) * (100 - fee) / 100);
  const vivos = m.filter((e) => e.status !== 'CANCELADO'), pagos = m.filter((e) => e.status === 'LIQUIDADO'), porPagar = m.filter((e) => e.status === 'APROVADO' && bruto(e) > 0);
  const total = vivos.reduce((s, e) => s + bruto(e), 0);
  if (!m.length) return <Nada>Ainda não criou eventos.</Nada>;
  return <>
    <Numeros n={[[mt(total), 'Bruto'], [mt(total - liquido(vivos)), `Comissão (${fee}%)`], [mt(liquido(vivos)), 'Líquido']]} />
    <Numeros n={[[mt(liquido(porPagar)), 'Por receber'], [mt(liquido(pagos)), 'Já repassado']]} />
    <Grupo t="Por evento">{m.map((e) => <Item key={e.id} ico="calendar" t={e.title} d={e.status === 'CANCELADO' ? 'Cancelado: compradores reembolsados' : `${plural(e.sold || 0, 'bilhete')} · ${dia(e.startsAt)}`} v={mt(e.status === 'CANCELADO' ? 0 : bruto(e))} onClick={() => abrir('evento', { e, fee })} />)}</Grupo>
    <Texto>Contas feitas com o preço actual e os bilhetes vendidos. O valor final é o que aparecer na carteira.</Texto>
  </>;
}}</Dados>;

/* ── Serviços: resumo de reservas e clientes ── */
const ServicosResumo = ({ abrir }) => <Dados de="/service-requests/mine">{(d) => {
  const l = (d.items || []).filter((x) => x.mine === 'provider');
  if (!l.length) return <Nada>Ainda não recebeu pedidos de serviço.</Nada>;
  const com = (s) => l.filter((x) => x.status === s), fechados = [...com('CONFIRMADO'), ...com('CONCLUIDO')];
  const clientes = Object.entries(l.reduce((a, x) => { (a[x.other] ||= []).push(x); return a; }, {})).sort((a, b) => b[1].length - a[1].length);
  return <>
    <Numeros n={[[l.length, 'Recebidos'], [pct(fechados.length, l.length), 'Aceites'], [mt(soma(fechados, 'price')), 'Valor combinado']]} />
    <Grupo><Item ico="clipboard" t="Por responder" v={com('PENDENTE').length} onClick={() => abrir('pedidos')} /><Item ico="check" t="Concluídos" v={com('CONCLUIDO').length} /></Grupo>
    <Grupo t="Histórico por cliente">{clientes.map(([nome, ps]) => <Item key={nome} ico="users" t={nome} d={ps.map((x) => x.service).filter((v, i, a) => a.indexOf(v) === i).join(', ')} v={ps.length} />)}</Grupo>
    <Texto>O valor combinado não passa pela carteira: confirme o que recebeu.</Texto>
  </>;
}}</Dados>;

/* ── Conta de anunciante ── */
function Anunciante() {
  const { user } = useSession(), chave = `sokofy:campos:${user?.id || ''}:limite-ads:`;
  const [limite, setLimite] = useState(() => { try { return localStorage.getItem(chave) || ''; } catch { return ''; } });
  const { d: w } = useDados('/wallet/summary');
  const guardar = (v) => { setLimite(v); try { localStorage.setItem(chave, v); } catch { avisar('Não foi possível guardar neste aparelho.', 'err'); } };
  return <Dados de="/ads">{(a) => {
    const l = (a.mine || []).filter((c) => !['REJEITADA', 'CANCELADA'].includes(c.status));
    const mes = new Date().toLocaleDateString('en-CA').slice(0, 7);
    const doMes = soma(l.filter((c) => c.createdAt && new Date(c.createdAt).toLocaleDateString('en-CA').startsWith(mes)), 'paid');
    return <>
      <Numeros n={[[w ? mt(w.available ?? w.balance) : '—', 'Saldo na carteira'], [mt(doMes), 'Este mês'], [mt(soma(l, 'paid')), 'Total']]} />
      <label className="fl-campo" data-sem-aviso="">Limite mensal (MT)<input type="number" inputMode="decimal" min="0" value={limite} onChange={(e) => guardar(e.target.value)} /></label>
      {n(limite) > 0 && <><div className="fl-barra"><i style={{ width: `${Math.min(100, (doMes / n(limite)) * 100)}%` }} /></div><Texto>{doMes > n(limite) ? `Passou o limite em ${mt(doMes - n(limite))}.` : `Restam ${mt(n(limite) - doMes)}.`} É um aviso neste telemóvel: não bloqueia pagamentos.</Texto></>}
      <Botoes><a className="btn btn-primary" href="/carteira">Carregar saldo</a></Botoes>
      {l.length ? <Grupo t="Cobranças">{l.map((c) => <Item key={c.id} ico="megaphone" t={c.title} d={dia(c.createdAt)} v={mt(c.paid)} />)}</Grupo> : <Nada>Sem cobranças.</Nada>}
    </>;
  }}</Dados>;
}

/* ── Antes de pedir o selo ── */
function Elegibilidade() {
  const { user } = useSession();
  return <Dados de="/soko-verification/me">{(d) => {
    const meses = user?.createdAt ? Math.floor((Date.now() - new Date(user.createdAt)) / (30 * 864e5)) : null;
    const pontos = [['Nome no perfil', user?.name], ['Fotografia de perfil', user?.avatarUrl], ['Telefone', user?.phone], ['Localização', user?.location]];
    return <>
      <Numeros n={[[pct(pontos.filter(([, v]) => v).length, pontos.length), 'Perfil preenchido'], [meses == null ? '—' : plural(meses, 'mês', 'meses'), 'Idade da conta'], [d.contaVerificada ? 'Sim' : 'Não', 'Conta verificada']]} />
      <Grupo t="Perfil">{pontos.map(([t, v]) => <Item key={t} ico={v ? 'check' : 'close'} t={t} d={v ? 'Preenchido' : 'Por preencher'} href={v ? undefined : '/perfil'} />)}</Grupo>
      {!d.contaVerificada && <Botoes><a className="btn btn-primary" href="/verificacao">Pedir a análise da conta</a></Botoes>}
      <Texto>Um perfil completo ajuda, mas não garante aprovação: quem decide é a equipa. O selo também não é garantia de confiança numa compra.</Texto>
    </>;
  }}</Dados>;
}

export const CENTRO = {
  desempenho: { titulo: 'Desempenho do negócio', C: Desempenho },
  cupoes: { titulo: 'Cupões', C: seccao('scoup') }, 'precos-promocionais': { titulo: 'Preços promocionais', C: seccao('promo') },
  zonas: { titulo: 'Zonas de entrega', C: seccao('zones') }, prestacoes: { titulo: 'Venda em prestações', C: seccao('isett') },
  'painel-loja': { titulo: 'Painel da loja', C: seccao('sdash') }, saude: { titulo: 'Saúde dos produtos', C: Saude }, visitas: { titulo: 'Visitas', C: Visitas },
  disputas: { titulo: 'Disputas', C: Disputas }, disputa: { titulo: 'Disputa', C: Disputa },
  carteira: { titulo: 'Carteira', C: Carteira }, depositos: { titulo: 'Depósitos', C: Depositos }, levantamentos: { titulo: 'Levantamentos', C: Levantamentos },
  recibo: { titulo: 'Recibo', C: ReciboFolha }, comissoes: { titulo: 'Comissões', C: Comissoes }, 'relatorio-financeiro': { titulo: 'Relatório financeiro', C: Financeiro },
  'eventos-contas': { titulo: 'Contas dos eventos', C: ContasEventos }, 'servicos-resumo': { titulo: 'Reservas e clientes', C: ServicosResumo },
  anunciante: { titulo: 'Conta de anunciante', C: Anunciante }, elegibilidade: { titulo: 'Antes de pedir o selo', C: Elegibilidade },
};
