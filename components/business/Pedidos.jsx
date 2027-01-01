'use client';
// Reservas e orçamentos de serviços. Quando o pagamento na aplicação está ligado, o dinheiro fica retido até à conclusão.
import { useState } from 'react';
import { request } from '@/lib/api';
import { useDados } from '@/components/servicos/Base';
import { mt } from '@/lib/format';
import { useRascunho } from '@/lib/rascunho-folha';
import { baixarIcs } from '@/lib/ics';
import { baixarCsv } from '@/lib/csv';
import Estatisticas from '@/components/ui/Estatisticas';
import { perguntar } from '@/lib/camadas';
import { usePagamento } from '@/components/servicos/Base';

const PAGOS = { RETIDO: 'Pago, retido', LIBERTADO: 'Entregue ao prestador', REEMBOLSADO: 'Reembolsado', CONTESTADO: 'Contestado, em análise' };
const ESTADOS = { PENDENTE: 'À espera de resposta', PROPOSTA: 'Orçamento recebido', CONFIRMADO: 'Confirmado', RECUSADO: 'Recusado', CANCELADO: 'Cancelado', CONCLUIDO: 'Concluído' };

export function NovoPedido({ p: { p } }) {
  const [r, mudar, limpar] = useRascunho(`pedido:${p.id}`, { kind: 'RESERVA', date: '', note: '' });
  const { kind, date, note } = r;
  const setKind = (v) => mudar({ kind: v }), setDate = (v) => mudar({ date: v }), setNote = (v) => mudar({ note: v });
  const [estado, setEstado] = useState(''), [aEnviar, setAEnviar] = useState(false), [feito, setFeito] = useState(false);
  const enviar = async () => {
    setAEnviar(true); setEstado('');
    try {
      await request('POST', '/service-requests', { body: { serviceId: p.id, kind, note, date: date ? new Date(date).toISOString() : undefined } });
      limpar(); setFeito(true); setEstado('Pedido enviado. Acompanhe em Business, Reservas e orçamentos.');
    } catch (e) { setEstado(e?.message || 'Não foi possível enviar.'); }
    setAEnviar(false);
  };
  return (<>
    <Notas id={p.id} />
    <div className="fg"><label htmlFor="pd-tipo">Tipo de pedido</label><select id="pd-tipo" value={kind} onChange={(e) => setKind(e.target.value)}><option value="RESERVA">Reserva</option><option value="ORCAMENTO">Orçamento</option></select></div>
    <div className="fg"><label htmlFor="pd-data">Data e hora{kind === 'ORCAMENTO' ? ' (opcional)' : ''}</label><input id="pd-data" type="datetime-local" value={date} onChange={(e) => setDate(e.target.value)} /></div>
    <div className="fg"><label htmlFor="pd-nota">O que precisa</label><textarea id="pd-nota" rows={4} maxLength={500} value={note} onChange={(e) => setNote(e.target.value)} /></div>
    {estado && <p className="u-caption" role="status">{estado}</p>}
    <button type="button" className="btn btn-primary btn-block" disabled={aEnviar || feito || note.trim().length < 3 || (kind === 'RESERVA' && !date)} onClick={enviar}>{aEnviar ? 'A enviar…' : 'Enviar pedido'}</button>
  </>);
}

function Notas({ id }) {
  const { d } = useDados(`/service-requests/service/${id}/reviews`);
  if (!d?.count) return null;
  return (<details><summary>{Number(d.average).toFixed(1)} de 5 · {d.count} avaliação(ões)</summary>{d.items.map((r) => <p key={r.id} className="u-caption">{r.rating} de 5{r.review ? ` · ${r.review}` : ''}</p>)}</details>);
}

function Avaliar({ x, feito }) {
  const [rating, setRating] = useState(5), [review, setReview] = useState(''), [erro, setErro] = useState(''), [ocupado, setOcupado] = useState(false);
  const enviar = async () => {
    setOcupado(true); setErro('');
    try { await request('POST', `/service-requests/${x.id}/review`, { body: { rating, review } }); await feito(); }
    catch (e) { setErro(e?.message || 'Não foi possível avaliar.'); setOcupado(false); }
  };
  return (<div style={{ flex: '1 1 100%' }}>
    <select className="input" aria-label="Nota" value={rating} onChange={(e) => setRating(Number(e.target.value))}>{[5, 4, 3, 2, 1].map((n) => <option key={n} value={n}>{n} de 5</option>)}</select>
    <input className="input" aria-label="Comentário" placeholder="Comentário (opcional)" maxLength={500} value={review} onChange={(e) => setReview(e.target.value)} />
    <button type="button" className="btn btn-ghost btn-sm" disabled={ocupado} onClick={enviar}>Avaliar</button>
    {erro && <p className="alert a-err" role="alert">{erro}</p>}
  </div>);
}

function Contestar({ x, feito }) {
  const [reason, setReason] = useState(''), [erro, setErro] = useState(''), [ocupado, setOcupado] = useState(false);
  const enviar = async () => {
    setOcupado(true); setErro('');
    try { await request('POST', `/service-requests/${x.id}/dispute`, { body: { reason } }); await feito(); }
    catch (e) { setErro(e?.message || 'Não foi possível contestar.'); setOcupado(false); }
  };
  return (<details style={{ flex: '1 1 100%' }}><summary>Contestar</summary>
    <textarea className="input" rows={3} maxLength={500} aria-label="O que aconteceu" placeholder="O que aconteceu?" value={reason} onChange={(e) => setReason(e.target.value)} />
    <button type="button" className="btn btn-ghost btn-sm" disabled={ocupado || reason.trim().length < 10} onClick={enviar}>Enviar contestação</button>
    {erro && <p className="alert a-err" role="alert">{erro}</p>}
  </details>);
}

function Lista() {
  const { d, erro, carregar } = useDados('/service-requests/mine');
  const [aviso, setAviso] = useState(''), [precos, setPrecos] = useState({}), [ocupado, setOcupado] = useState(false);
  const [quem, setQuem] = useState(''), [ver, setVer] = useState(''), [q, setQ] = useState('');
  const [pagar, folha] = usePagamento();
  const todos = d?.items || [];
  const opc = d?.pagamentos;
  const cobrar = (x) => pagar({
    titulo: x.service, detalhe: `Serviço de ${x.other}`, preco: x.price,
    nota: `O dinheiro fica retido. Passa ao prestador quando confirmar a conclusão, ou ${opc.diasAuto} dias depois de ele marcar o serviço como concluído.`,
    enviar: () => request('POST', `/service-requests/${x.id}/pay`, { body: { preco: x.price } }), sucesso: 'Pago. O dinheiro está retido.', depois: carregar,
  });
  const libertar = async (x) => {
    if (!await perguntar(`Confirma que o serviço foi prestado? ${x.other} recebe o pagamento e não se desfaz.`)) return;
    setOcupado(true); setAviso('');
    try { await request('POST', `/service-requests/${x.id}/release`, { body: {} }); await carregar(); }
    catch (e) { setAviso(e?.message || 'Não foi possível confirmar.'); }
    setOcupado(false);
  };
  const lista = todos.filter((x) => (!quem || x.mine === quem) && (!ver || x.status === ver) && `${x.service} ${x.other} ${x.note}`.toLowerCase().includes(q.trim().toLowerCase()));
  const agir = async (x, action) => {
    setOcupado(true); setAviso('');
    try { await request('PATCH', `/service-requests/${x.id}`, { body: { action, price: precos[x.id] } }); await carregar(); }
    catch (e) { setAviso(e?.message || 'Não foi possível actualizar.'); }
    setOcupado(false);
  };
  const Botao = ({ x, a, t }) => <button type="button" className="btn btn-ghost btn-sm" disabled={ocupado} onClick={() => agir(x, a)}>{t}</button>;
  return (<>
    {(erro || aviso) && <p className="alert a-err" role="alert">{aviso || String(erro)}</p>}
    {!d && !erro && <p className="u-caption" aria-busy="true">A carregar…</p>}
    {d && !todos.length && <p className="u-caption">Ainda não há pedidos.</p>}
    {todos.length > 0 && <>
      <Estatisticas itens={[['Por responder', todos.filter((x) => x.status === 'PENDENTE').length], ['Confirmados', todos.filter((x) => x.status === 'CONFIRMADO').length], ['Concluídos', todos.filter((x) => x.status === 'CONCLUIDO').length]]} />
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, marginBottom: 8 }}>
        <input type="search" className="input" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Pesquisar pedidos" aria-label="Pesquisar pedidos" style={{ flex: '1 1 100%' }} />
        <select className="input" value={quem} onChange={(e) => setQuem(e.target.value)} aria-label="Feitos ou recebidos" style={{ flex: '1 1 130px' }}><option value="">Todos</option><option value="provider">Recebidos</option><option value="client">Feitos</option></select>
        <select className="input" value={ver} onChange={(e) => setVer(e.target.value)} aria-label="Estado" style={{ flex: '1 1 130px' }}><option value="">Qualquer estado</option>{Object.entries(ESTADOS).map(([k, t]) => <option key={k} value={k}>{t}</option>)}</select>
      </div>
      {todos.some((x) => x.mine === 'provider' && x.status === 'CONCLUIDO') && <p className="u-caption">Valor acordado nos serviços concluídos: {mt(todos.filter((x) => x.mine === 'provider' && x.status === 'CONCLUIDO').reduce((t, x) => t + Number(x.price || 0), 0))} (inclui o que foi pago fora da aplicação; últimos 100 pedidos).</p>}
      {(d.rendimentos?.recebido > 0 || d.rendimentos?.retido > 0) && <Estatisticas itens={[['Recebido pela aplicação', mt(d.rendimentos.recebido)], ['Retido', mt(d.rendimentos.retido)]]} />}
      {!lista.length && <p className="u-caption" role="status">Nenhum pedido com estes filtros.</p>}
      {lista.length > 0 && <button type="button" className="btn btn-ghost btn-sm" onClick={() => baixarCsv('pedidos.csv', [['Serviço', 'Tipo', 'Com', 'Estado', 'Data', 'Preço (MT)'], ...lista.map((x) => [x.service, x.kind, x.other, ESTADOS[x.status], x.date, x.price])])}>Exportar CSV</button>}
    </>}
    {lista.map((x) => {
      const prestador = x.mine === 'provider', pendente = x.status === 'PENDENTE';
      return (<div key={x.id} style={{ padding: '12px 0', borderBottom: '1px solid var(--surf2)' }}>
        <b>{x.service}</b>
        <div className="u-caption">{x.kind === 'RESERVA' ? 'Reserva' : 'Orçamento'} {prestador ? 'de' : 'a'} {x.other} · {ESTADOS[x.status]}{x.date ? ` · ${new Date(x.date).toLocaleString('pt-MZ', { dateStyle: 'medium', timeStyle: 'short' })}` : ''}{x.price ? ` · ${mt(x.price)}` : ''}{x.payStatus ? ` · ${PAGOS[x.payStatus]}` : ''}</div>
        <p style={{ margin: '6px 0', overflowWrap: 'anywhere' }}>{x.note}</p>
        {x.rating && <p className="u-caption">Avaliação: {x.rating} de 5{x.review ? ` · ${x.review}` : ''}</p>}
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
          {prestador && pendente && x.kind === 'RESERVA' && (!x.date || new Date(x.date) > new Date()) && <Botao x={x} a="confirmar" t="Confirmar" />}
          {pendente && x.date && new Date(x.date) <= new Date() && <span className="u-caption">A hora pedida já passou.</span>}
          {prestador && pendente && x.kind === 'ORCAMENTO' && <><input className="input" inputMode="decimal" aria-label="Preço em MT" placeholder="Preço (MT)" value={precos[x.id] || ''} onChange={(e) => setPrecos({ ...precos, [x.id]: e.target.value })} style={{ width: 130 }} /><Botao x={x} a="propor" t="Enviar preço" /></>}
          {prestador && pendente && <Botao x={x} a="recusar" t="Recusar" />}
          {x.status === 'CONFIRMADO' && x.date && <button type="button" className="btn btn-ghost btn-sm" onClick={() => baixarIcs({ id: x.id, titulo: `${x.service} (${x.other})`, inicio: x.date, nota: x.note })}>Juntar ao calendário</button>}
          {prestador && x.status === 'CONFIRMADO' && <Botao x={x} a="concluir" t="Marcar concluído" />}
          {prestador && x.status === 'CONFIRMADO' && <Botao x={x} a="desistir" t="Não posso fazer" />}
          {!prestador && x.status === 'CONCLUIDO' && !x.rating && <Avaliar x={x} feito={carregar} />}
          {!prestador && opc?.ligado && x.status === 'CONFIRMADO' && x.price > 0 && !x.payStatus && <button type="button" className="btn btn-primary btn-sm" onClick={() => cobrar(x)}>Pagar {mt(x.price)}</button>}
          {!prestador && x.payStatus === 'RETIDO' && <><button type="button" className="btn btn-primary btn-sm" disabled={ocupado} onClick={() => libertar(x)}>Confirmar conclusão e pagar</button><Contestar x={x} feito={carregar} /></>}
          {!prestador && x.status === 'PROPOSTA' && <Botao x={x} a="aceitar" t="Aceitar preço" />}
          {!prestador && ['PENDENTE', 'PROPOSTA', 'CONFIRMADO'].includes(x.status) && x.payStatus !== 'CONTESTADO' && !(x.payStatus === 'RETIDO' && x.date && new Date(x.date) <= new Date()) && <Botao x={x} a="cancelar" t="Cancelar pedido" />}
        </div>
      </div>);
    })}
    {folha}
  </>);
}

export const PEDIDOS = { pedidos: { titulo: 'Reservas e orçamentos', C: Lista } };
