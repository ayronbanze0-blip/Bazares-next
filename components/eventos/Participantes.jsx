'use client';
import { useState } from 'react';
import { createPortal } from 'react-dom';
import './imprimir.css';
import { request } from '@/lib/api';
import { mt } from '@/lib/format';
import { perguntar } from '@/lib/camadas';
import { baixarCsv } from '@/lib/csv';
import Folha from '@/components/financeiro/Folha';
import { Estado, Mensagem, useDados, useAccao } from '@/components/servicos/Base';

const PAGAMENTO = { PAGO: 'Pago', GRATIS: 'Grátis', REEMBOLSADO: 'Reembolsado' };

function Lista({ evento, mudou }) {
  const { d, erro, carregar } = useDados(`/events/${evento.id}/participants`);
  const { ocupado, msg, correr } = useAccao(async () => { await carregar(); await mudou?.(); });
  const reembolsar = async (p) => { if (await perguntar(`Reembolsar o bilhete de ${p.name}?`, { perigo: true })) correr(() => request('POST', `/events/${evento.id}/tickets/${p.id}/refund`, { body: {} }), 'Bilhete reembolsado.'); };
  return (<>
    <Estado d={d} erro={erro} tentar={carregar} />
    <Mensagem m={msg} />
    {d?.totals && <p className="mk-sub">Vendas {mt(d.totals.gross)} · Comissão {mt(d.totals.fee)} · {d.totals.settled ? 'Recebido' : 'A receber'} {mt(d.totals.net)} · Reembolsado {mt(d.totals.refunded)}</p>}
    {d?.participants && !d.participants.length && <p className="mk-vazio">Ainda não há participantes.</p>}
    {d?.participants?.map((p) => (
      <p key={p.id}>{p.name}{p.type ? ` (${p.type})` : ''} · {PAGAMENTO[p.payment]}{p.usedAt ? ' · entrou' : ''}{' '}
        {evento.status === 'APROVADO' && p.payment !== 'REEMBOLSADO' && !p.usedAt && <button type="button" className="mk-perigo" disabled={ocupado} onClick={() => reembolsar(p)}>Reembolsar</button>}
      </p>
    ))}
    {d?.participants?.length > 0 && <>
      <button type="button" className="btn btn-primary btn-sm" onClick={() => window.print()}>Imprimir lista</button>
      {createPortal(<div className="lista-impressa">
        <h1>{evento.title}</h1>
        <p>{new Date(evento.startsAt).toLocaleString('pt-MZ', { dateStyle: 'long', timeStyle: 'short' })} · {evento.place}</p>
        <table><thead><tr><th>N.º</th><th>Nome</th><th>Bilhete</th><th>Pagamento</th><th>Entrou</th></tr></thead>
          <tbody>{d.participants.filter((p) => p.payment !== 'REEMBOLSADO').sort((a, b) => a.name.localeCompare(b.name, 'pt')).map((p, i) => <tr key={p.id}><td>{i + 1}</td><td>{p.name}</td><td>{p.type || 'Normal'}</td><td>{PAGAMENTO[p.payment]}</td><td>{p.usedAt ? '✓' : ''}</td></tr>)}</tbody>
        </table>
      </div>, document.body)}
    </>}
    {d?.participants?.length > 0 && <button type="button" className="btn btn-ghost btn-sm" onClick={() => baixarCsv('participantes.csv', [['Nome', 'Pagamento', 'Preço', 'Entrou'], ...d.participants.map((p) => [p.name, PAGAMENTO[p.payment], p.price, p.usedAt ? 'Sim' : 'Não'])])}>Exportar CSV</button>}
  </>);
}

export default function Participantes(props) {
  const [aberto, setAberto] = useState(false);
  return (<>
    <button type="button" className="btn btn-ghost btn-sm" onClick={() => setAberto(true)}>Ver compradores</button>
    {aberto && <Folha titulo="Compradores" sub={props.evento.title} fechar={() => setAberto(false)}><Lista {...props} /></Folha>}
  </>);
}
