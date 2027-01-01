'use client';
import { useState } from 'react';
import { request } from '@/lib/api';
import { perguntar } from '@/lib/camadas';
import { Estado, Mensagem, useDados, useAccao } from '@/components/servicos/Base';

// Preços, limites e benefícios que o administrador muda sem publicar nova versão.
export default function AdminPrecos() {
  const { d, erro, carregar } = useDados('/prices/admin');
  const { ocupado, msg, correr } = useAccao(carregar);
  const [novos, setNovos] = useState({});
  const guardar = async (i) => {
    const valor = Number(novos[i.chave]);
    if (!await perguntar(`Mudar «${i.rotulo}» de ${i.valor} para ${valor}? Vale para as próximas compras.`)) return;
    if (await correr(() => request('PUT', '/prices/admin', { body: { chave: i.chave, valor } }), 'Guardado.')) setNovos((n) => ({ ...n, [i.chave]: '' }));
  };
  return (<>
    <Mensagem m={msg} />
    <Estado d={d} erro={erro} tentar={carregar} />
    {d?.itens?.map((i) => (
      <form key={i.chave} className="nx-loja" style={{ display: 'block', marginBottom: 8 }} onSubmit={(e) => { e.preventDefault(); guardar(i); }}>
        <label htmlFor={`pr-${i.chave}`}><b>{i.rotulo}</b></label>
        <div className="u-caption">Agora: {i.valor}{i.valor !== i.omissao ? ` (de origem: ${i.omissao})` : ''}</div>
        <div style={{ display: 'flex', gap: 8 }}>
          <input id={`pr-${i.chave}`} className="input" type="number" inputMode="decimal" step="any" min={i.min} max={i.max} value={novos[i.chave] ?? ''} onChange={(e) => setNovos((n) => ({ ...n, [i.chave]: e.target.value }))} style={{ flex: 1, minWidth: 0 }} />
          <button className="btn btn-ghost btn-sm" disabled={ocupado || !novos[i.chave] && novos[i.chave] !== '0'}>Guardar</button>
        </div>
      </form>
    ))}
  </>);
}
