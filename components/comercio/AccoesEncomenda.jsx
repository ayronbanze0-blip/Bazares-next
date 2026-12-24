'use client';
import { useState } from 'react';
import { request } from '@/lib/api';
import { proximos, rotulo } from '@/lib/encomendas';
import { eSegura } from '@/lib/escrow';
import CompraSegura from './CompraSegura';
import { perguntar } from '@/lib/camadas';

// Botões de transição de estado. Cancelar e confirmar entrega pedem confirmação (não se desfazem).
export default function AccoesEncomenda({ ordem, papel, onMudou }) {
  if (eSegura(ordem)) return <CompraSegura ordem={ordem} papel={papel} onMudou={onMudou} compacto />;
  return <AccoesNormais ordem={ordem} papel={papel} onMudou={onMudou} />;
}

function AccoesNormais({ ordem, papel, onMudou }) {
  const [busy, setBusy] = useState(false);
  const [erro, setErro] = useState('');
  const lista = proximos(ordem, papel);
  if (!lista.length) return null;
  async function ir(ns) {
    const txt = ns === 'CANCELADA' ? 'Cancelar esta encomenda? Esta acção não pode ser desfeita.' : ns === 'ENTREGUE' ? (papel === 'comprador' ? 'Confirma que já recebeu a encomenda?' : 'Confirma que a encomenda foi entregue?') : null;
    if (txt && !await perguntar(txt)) return;
    setBusy(true); setErro('');
    try { await request('PATCH', `/orders/${encodeURIComponent(ordem.id)}/status`, { body: { status: ns } }); await onMudou?.(); }
    catch (e) { setErro(e?.message || 'Não foi possível actualizar.'); }
    setBusy(false);
  }
  return (
    <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, marginTop: 10 }}>
      {lista.map((ns) => <button key={ns} type="button" disabled={busy} className={ns === 'CANCELADA' ? 'btn btn-outline' : 'btn btn-primary'} onClick={() => ir(ns)}>{rotulo(ns, papel)}</button>)}
      {erro && <p className="u-caption" role="alert" style={{ flexBasis: '100%' }}>{erro}</p>}
    </div>
  );
}
