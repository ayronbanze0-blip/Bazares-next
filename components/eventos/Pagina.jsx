'use client';
import { useState } from 'react';
import Link from 'next/link';
import { request } from '@/lib/api';
import { mt } from '@/lib/format';
import { useSession } from '@/lib/session';
import { Estado, useDados, usePagamento } from '@/components/servicos/Base';
import { Tela, Titulo } from '@/components/mk/Pecas';
import Partilhar from '@/components/ui/Partilhar';
import Denunciar from '@/components/ui/Denunciar';

export default function EventoPagina({ id }) {
  const { user } = useSession();
  const { d, erro, carregar } = useDados('/events');
  const [pagar, folha] = usePagamento();
  const [tipo, setTipo] = useState('');
  const e = d?.events?.find((x) => String(x.id) === id);
  const t = e?.ticketTypes?.find((x) => x.name === tipo) || e?.ticketTypes?.[0];
  const preco = t ? t.price : e?.price;
  const agora = new Date();
  const fechado = e && (new Date(e.startsAt) <= agora || (e.salesEndAt && new Date(e.salesEndAt) <= agora));
  const esgotado = e && e.sold >= e.capacity;
  const comprar = () => pagar({
    titulo: t ? `${e.title} · ${t.name}` : e.title, detalhe: e.place, preco, campo: { rotulo: 'Nome no bilhete', valor: user?.name || '' },
    enviar: (pedidoId, name) => request('POST', `/events/${e.id}/buy`, { body: { name, pedidoId, type: t?.name } }),
    sucesso: 'O bilhete está em "Meus eventos".', depois: carregar,
  });
  return (
    <Tela>
      <Titulo icone="calendar" titulo={e?.title || 'Evento'} frase={e?.publisherName ? `Por ${e.publisherName}` : 'Soko Events'} />
      <Estado d={d} erro={erro} tentar={carregar} />
      {d && !e && <div className="mk-caixa"><b>Evento indisponível</b><Link className="mk-btn" href="/eventos">Ver eventos</Link></div>}
      {e && (<>
        <article className="mk-caixa mk-evento">
          {e.imageUrl && <img className="mk-banner" src={e.imageUrl} alt="" />}
          <b>{new Date(e.startsAt).toLocaleString('pt-MZ', { dateStyle: 'long', timeStyle: 'short' })}</b>
          <span className="mk-sub">{e.place}</span>
          <p style={{ whiteSpace: 'pre-wrap' }}>{e.description}</p>
          <Partilhar titulo={e.title} caminho={`/eventos/${e.id}`} />
        </article>
        <div className="mk-caixa">
          {e.ticketTypes?.map((x) => (
            <label key={x.name} style={{ display: 'flex', gap: 10, alignItems: 'center', padding: '10px 0' }}>
              <input type="radio" name="tipo" checked={x.name === t.name} onChange={() => setTipo(x.name)} />
              <span style={{ flex: 1 }}>{x.name}</span><b>{x.price > 0 ? mt(x.price) : 'Grátis'}</b>
            </label>
          ))}
          {!e.ticketTypes && <b>{preco > 0 ? mt(preco) : 'Gratuito'}</b>}
          {fechado ? <p className="mk-sub">Vendas fechadas.</p> : esgotado ? <p className="mk-sub">Esgotado.</p>
            : <button type="button" className="mk-btn" onClick={comprar}>{preco > 0 ? 'Comprar bilhete' : 'Confirmar presença'}</button>}
          <Link className="mk-btn mk-btn--linha" href="/eventos?aba=meus">Meus bilhetes</Link>
        </div>
        {e.organizerId !== user?.id && <Denunciar tipo="EVENT" id={e.id} />}
      </>)}
      {folha}
    </Tela>
  );
}
