'use client';
import { useState } from 'react';
import { request } from '@/lib/api';
import Camada from '@/components/ui/Camada';
import { Campo, Mensagem, useAccao } from '@/components/servicos/Base';

// Abre uma disputa sobre um pagamento (bilhete, curso ou anúncio).
export default function ProblemaPagamento({ tipo, id, titulo }) {
  const [aberto, setAberto] = useState(false), [motivo, setMotivo] = useState('');
  const { ocupado, msg, correr, limpar } = useAccao();
  const enviar = async (e) => {
    e.preventDefault();
    if (await correr(() => request('POST', '/module-disputes', { body: { type: tipo, refId: id, reason: motivo } }), 'Disputa aberta. Avisamos quando houver decisão.')) setMotivo('');
  };
  return (<>
    <button type="button" className="btn btn-ghost btn-sm" onClick={() => { limpar(); setAberto(true); }}>Reportar problema no pagamento</button>
    {aberto && <Camada titulo="Reportar problema" sub={titulo} fechar={() => setAberto(false)}>
      <Mensagem m={msg} />
      {!msg?.ok && <form onSubmit={enviar}>
        <Campo rotulo="O que aconteceu?" como="textarea" rows={4} value={motivo} onChange={(e) => setMotivo(e.target.value)} minLength={10} maxLength={1000} required />
        <button className="btn btn-primary btn-block" disabled={ocupado}>{ocupado ? 'A enviar…' : 'Abrir disputa'}</button>
      </form>}
    </Camada>}
  </>);
}
