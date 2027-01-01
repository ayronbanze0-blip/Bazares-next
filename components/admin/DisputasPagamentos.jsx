'use client';
import { request } from '@/lib/api';
import { mt } from '@/lib/format';
import { perguntar } from '@/lib/camadas';
import { Estado, Mensagem, useDados, useAccao } from '@/components/servicos/Base';

const TIPOS = { TICKET: 'Bilhete', LEARN: 'Curso', AD: 'Anúncio' };

export default function DisputasPagamentos() {
  const { d, erro, carregar } = useDados('/module-disputes?todas=1');
  const { ocupado, msg, correr } = useAccao(carregar);
  const resolver = async (x, aceitar) => {
    const valor = aceitar && x.type === 'AD' ? document.getElementById(`dv-${x.id}`)?.value : undefined;
    const texto = aceitar ? `Devolver ${mt(valor || x.valor)}?` : 'Recusar esta disputa?';
    if (await perguntar(texto, { perigo: true })) correr(() => request('POST', `/module-disputes/${x.id}/resolve`, { body: { aceitar, amount: valor } }), aceitar ? 'Devolvido.' : 'Recusada.');
  };
  return (<section aria-label="Disputas de bilhetes, cursos e anúncios">
    <h2>Bilhetes, cursos e anúncios</h2>
    <Mensagem m={msg} />
    <Estado d={d} erro={erro} tentar={carregar} />
    {d && !d.disputas.length && <p className="u-caption">Nada por resolver.</p>}
    {d?.disputas.map((x) => (
      <article key={x.id} className="sv-card">
        <h3>{TIPOS[x.type]}: {x.titulo}</h3>
        <p className="u-meta">{mt(x.valor)}</p>
        <p>{x.reason}</p>
        {x.type === 'AD' && <label>Valor a devolver <input id={`dv-${x.id}`} type="number" inputMode="decimal" min="1" max={x.valor} defaultValue={x.valor} /></label>}
        <button type="button" className="btn btn-danger btn-sm" disabled={ocupado} onClick={() => resolver(x, true)}>Aceitar e devolver</button>
        <button type="button" className="btn btn-ghost btn-sm" disabled={ocupado} onClick={() => resolver(x, false)}>Recusar</button>
      </article>
    ))}
  </section>);
}
