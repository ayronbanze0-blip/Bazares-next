'use client';
import { useState } from 'react';
import Link from 'next/link';
import { request } from '@/lib/api';
import { mt } from '@/lib/format';
import { useSession } from '@/lib/session';
import { Campo, Estado, useDados } from '@/components/servicos/Base';
import { Tela, Titulo } from '@/components/mk/Pecas';

export default function Contratar({ id }) {
  const { user } = useSession();
  const { d, erro, carregar } = useDados(`/services/${encodeURIComponent(id)}`);
  const [ocupado, setOcupado] = useState(false), [falha, setFalha] = useState(''), [feito, setFeito] = useState(false);
  const s = d?.service;
  const enviar = async (e) => {
    e.preventDefault(); setOcupado(true); setFalha('');
    const v = Object.fromEntries(new FormData(e.currentTarget));
    const note = [v.descricao.trim(), v.local && `Local: ${v.local}`, v.orcamento && `Orçamento: ${v.orcamento} MT`, v.contacto && `Contacto: ${v.contacto}`].filter(Boolean).join('\n').slice(0, 500);
    try {
      // Só data marcada é uma reserva; com orçamento ou sem data, o prestador responde com um preço.
      await request('POST', '/service-requests', { body: { serviceId: s.id, kind: v.data && !v.orcamento ? 'RESERVA' : 'ORCAMENTO', note, date: v.data ? new Date(v.data).toISOString() : undefined } });
      setFeito(true);
    } catch (x) { setFalha(x?.message || 'Não foi possível enviar o pedido.'); }
    setOcupado(false);
  };
  return (
    <Tela>
      <Titulo icone="tools" titulo="Contratar" frase={s?.name || 'Soko Services'} />
      <Estado d={d} erro={erro} tentar={carregar} />
      {s && s.sellerId === user?.id && <p className="mk-caixa">Este serviço é seu.</p>}
      {s && s.sellerId !== user?.id && (feito ? (
        <div className="mk-caixa">
          <b>Pedido enviado</b>
          <p>O prestador vai aceitar, propor um preço ou recusar. Acompanhe em Business, Reservas e orçamentos.</p>
          <Link className="mk-btn" href={`/servicos/${s.id}`}>Voltar ao serviço</Link>
        </div>
      ) : (
        <form className="mk-caixa" onSubmit={enviar}>
          <b>{s.name}</b><span className="mk-sub">A partir de {mt(s.price)}</span>
          <Campo rotulo="O que precisa" como="textarea" name="descricao" rows={4} required minLength={3} maxLength={350} />
          <Campo rotulo="Data e hora (opcional)" name="data" type="datetime-local" />
          <Campo rotulo="Local (opcional)" name="local" maxLength={60} />
          <Campo rotulo="O seu orçamento em MT (opcional)" name="orcamento" type="number" min="1" />
          <Campo rotulo="Contacto (opcional)" name="contacto" type="tel" maxLength={20} />
          {falha && <p className="alert a-err" role="alert">{falha}</p>}
          <button className="mk-btn" disabled={ocupado}>{ocupado ? 'A enviar…' : 'Enviar pedido'}</button>
        </form>
      ))}
    </Tela>
  );
}
