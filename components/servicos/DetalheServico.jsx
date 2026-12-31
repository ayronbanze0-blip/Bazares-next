'use client';
import Link from 'next/link';
import { request } from '@/lib/api';
import { mt } from '@/lib/format';
import { useSession } from '@/lib/session';
import { partilharLigacao } from '@/lib/partilhar';
import Denunciar from '@/components/ui/Denunciar';
import { Estado, Mensagem, useDados, useAccao } from '@/components/servicos/Base';
import { Tela, Titulo } from '@/components/mk/Pecas';

export default function DetalheServico({ id }) {
  const { user, logado } = useSession();
  const { d, erro, carregar } = useDados(`/services/${encodeURIComponent(id)}`);
  const { ocupado, msg, correr } = useAccao(carregar);
  const s = d?.service;
  const meu = s && s.sellerId === user?.id;
  return (
    <Tela>
      <Titulo icone="tools" titulo={s?.name || 'Serviço'} frase={s?.provider || 'Soko Services'} />
      <Estado d={d} erro={erro} tentar={carregar} />
      <Mensagem m={msg} />
      {s && (
        <article className="mk-caixa">
          {s.images.map((i) => <img key={i.url} src={i.url} alt="" loading="lazy" style={{ width: '100%', borderRadius: 10 }} />)}
          <b>A partir de {mt(s.price)}</b>
          {s.deliveryTime && <span className="mk-sub">{s.deliveryTime}</span>}
          <p style={{ whiteSpace: 'pre-wrap' }}>{s.description}</p>
          {meu ? (<>
            <Link className="mk-btn" href={`/servicos/${s.id}/editar`}>Editar serviço</Link>
            <button type="button" className="mk-btn mk-btn--linha" disabled={ocupado} onClick={() => correr(() => request('PATCH', `/services/${s.id}/active`, { body: { active: !s.active } }), s.active ? 'Serviço retirado.' : 'Serviço publicado.')}>{s.active ? 'Retirar' : 'Publicar de novo'}</button>
          </>) : logado ? (<>
            <Link className="mk-btn" href={`/servicos/${s.id}/contratar`}>Contratar</Link>
            <Link className="mk-btn mk-btn--linha" href={`/conversas/com/${encodeURIComponent(s.sellerId)}`}>Conversar</Link>
            <Denunciar tipo="SERVICE" id={s.id} />
          </>) : <Link className="mk-btn" href={`/entrar?next=/servicos/${s.id}`}>Entrar para contratar</Link>}
          <button type="button" className="mk-perigo" onClick={() => partilharLigacao(s.name, `/servicos/${s.id}`)}>Partilhar</button>
        </article>
      )}
    </Tela>
  );
}
