'use client';
import { request } from '@/lib/api';
import { mt } from '@/lib/format';
import { perguntar } from '@/lib/camadas';
import { Estado, Mensagem, useDados, useAccao } from '@/components/servicos/Base';

// Serviços pagos na aplicação e contestados pelo cliente: o dinheiro está parado até esta decisão.
export default function DisputasServicos() {
  const { d, erro, carregar } = useDados('/service-requests/disputes');
  const { ocupado, msg, correr } = useAccao(carregar);
  const decidir = async (x, toProvider) => {
    if (!await perguntar(`${toProvider ? `Entregar o dinheiro a ${x.provider}` : `Devolver ${mt(x.amount)} a ${x.client}`}? Move dinheiro e não se desfaz.`, { perigo: true })) return;
    correr(() => request('POST', `/service-requests/${x.id}/resolve`, { body: { toProvider } }), 'Decidido.');
  };
  return (<section aria-label="Serviços contestados">
    <h2>Serviços contestados</h2>
    <Mensagem m={msg} />
    <Estado d={d} erro={erro} tentar={carregar} />
    {d && !d.items?.length && <p className="u-caption">Nenhum.</p>}
    {d?.items?.map((x) => (
      <div key={x.id} className="nx-loja" style={{ display: 'block', marginBottom: 8 }}>
        <b>{x.client} contra {x.provider}</b>
        <div className="u-caption">{mt(x.amount)} · pedido: {x.note}</div>
        <p style={{ overflowWrap: 'anywhere' }}>{x.reason}</p>
        <button type="button" className="btn btn-ghost btn-sm" disabled={ocupado} onClick={() => decidir(x, false)}>Devolver ao cliente</button>{' '}
        <button type="button" className="btn btn-ghost btn-sm" disabled={ocupado} onClick={() => decidir(x, true)}>Entregar ao prestador</button>
      </div>
    ))}
  </section>);
}
