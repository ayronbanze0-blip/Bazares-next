'use client';
import { request } from '@/lib/api';
import { perguntar } from '@/lib/camadas';
import { Estado, Mensagem, useDados, useAccao } from '@/components/servicos/Base';

export default function RecursosRemocao() {
  const { d, erro, carregar } = useDados('/content-removals?recursos=1');
  const { ocupado, msg, correr } = useAccao(carregar);
  const decidir = async (x, repor) => {
    if (await perguntar(repor ? 'Repor este conteúdo?' : 'Manter a remoção?', { perigo: !repor })) correr(() => request('POST', `/content-removals/${x.id}/decide`, { body: { repor } }), repor ? 'Reposto.' : 'Remoção mantida.');
  };
  return (<section aria-label="Recursos de remoção">
    <h2>Recursos de remoção</h2>
    <Mensagem m={msg} />
    <Estado d={d} erro={erro} tentar={carregar} />
    {d && !d.remocoes?.length && <p className="u-caption">Nada por decidir.</p>}
    {d?.remocoes?.map((x) => (
      <article key={x.id} className="sv-card">
        <h3>{x.excerto}</h3>
        <p>{x.appeal}</p>
        <button type="button" className="btn btn-primary btn-sm" disabled={ocupado} onClick={() => decidir(x, true)}>Repor</button>
        <button type="button" className="btn btn-ghost btn-sm" disabled={ocupado} onClick={() => decidir(x, false)}>Manter removido</button>
      </article>
    ))}
  </section>);
}
