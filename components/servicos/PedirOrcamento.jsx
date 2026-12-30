'use client';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { request } from '@/lib/api';
import { useSession } from '@/lib/session';
import { textoOrcamento } from '@/lib/orcamento';
import Camada from '@/components/ui/Camada';
import { Campo } from '@/components/servicos/Base';

export default function PedirOrcamento({ p }) {
  const router = useRouter();
  const { user, logado } = useSession();
  const [aberta, setAberta] = useState(false), [ocupado, setOcupado] = useState(false), [erro, setErro] = useState('');
  const [pedido] = useState(() => `orc-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`);
  const dono = p.sellerId || p.seller?.id || p.bazar?.sellerId;
  if (!dono || dono === user?.id) return null;
  const enviar = async (e) => {
    e.preventDefault(); setOcupado(true); setErro('');
    const text = textoOrcamento({ servico: p.name, ...Object.fromEntries(new FormData(e.currentTarget)) });
    try {
      const r = await request('GET', `/chat/with/${encodeURIComponent(dono)}`);
      const id = (r?.data?.chat || r?.data)?.id;
      if (!id) throw new Error('Conversa indisponível.');
      await request('POST', `/chat/${encodeURIComponent(id)}/messages`, { body: { text, clientMessageId: pedido } });
      router.push(`/conversas/${id}`);
    } catch (x) { setErro(x?.message || 'Não foi possível enviar.'); setOcupado(false); }
  };
  return (<>
    <button type="button" className="btn btn-ghost btn-sm" onClick={() => (logado ? setAberta(true) : router.push('/entrar?next=/servicos'))}>Pedir orçamento</button>
    {aberta && (
      <Camada titulo="Pedir orçamento" sub={p.name} fechar={() => setAberta(false)}>
        <form onSubmit={enviar}>
          <Campo rotulo="Tipo de serviço" name="tipo" maxLength={80} />
          <Campo rotulo="O que precisa" como="textarea" name="descricao" rows={3} required maxLength={600} />
          <Campo rotulo="Orçamento em MT (opcional)" name="orcamento" type="number" inputMode="numeric" min="1" />
          <Campo rotulo="Local (opcional)" name="local" maxLength={80} />
          <Campo rotulo="Data (opcional)" name="prazo" type="date" />
          <Campo rotulo="Horário (opcional)" name="horario" type="time" />
          {erro && <p className="alert a-err" role="alert">{erro}</p>}
          <button className="btn btn-primary btn-block" disabled={ocupado}>{ocupado ? 'A enviar…' : 'Enviar pedido'}</button>
        </form>
      </Camada>
    )}
  </>);
}
