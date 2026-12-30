'use client';
import { useState } from 'react';
import { request } from '@/lib/api';
import { mt } from '@/lib/format';
import { perguntar } from '@/lib/camadas';
import { baixarCsv } from '@/lib/csv';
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
    {d?.participants?.length > 0 && <button type="button" className="btn btn-ghost btn-sm" onClick={() => baixarCsv('participantes.csv', [['Nome', 'Pagamento', 'Preço', 'Entrou'], ...d.participants.map((p) => [p.name, PAGAMENTO[p.payment], p.price, p.usedAt ? 'Sim' : 'Não'])])}>Exportar CSV</button>}
  </>);
}

export default function Participantes(props) {
  const [aberto, setAberto] = useState(false);
  return (
    <details onToggle={(e) => setAberto(e.currentTarget.open)}>
      <summary>Participantes</summary>
      {aberto && <Lista {...props} />}
    </details>
  );
}
