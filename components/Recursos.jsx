'use client';
import { useState } from 'react';
import { request } from '@/lib/api';
import { Tela, Titulo } from '@/components/mk/Pecas';
import { Estado, Campo, Mensagem, useDados, useAccao } from '@/components/servicos/Base';

const ESTADOS = { REMOVIDO: 'Removido', RECURSO: 'Recurso em análise', REPOSTO: 'Reposto', MANTIDO: 'Remoção mantida' };
const PRAZO = 30 * 864e5;

function Recorrer({ id, depois }) {
  const [texto, setTexto] = useState('');
  const { ocupado, msg, correr } = useAccao(depois);
  const enviar = (e) => { e.preventDefault(); correr(() => request('POST', `/content-removals/${id}/appeal`, { body: { texto } }), 'Recurso enviado.'); };
  return (<form onSubmit={enviar}>
    <Mensagem m={msg} />
    <Campo rotulo="Porque discorda?" como="textarea" rows={3} value={texto} onChange={(e) => setTexto(e.target.value)} minLength={10} maxLength={1000} required />
    <button className="btn btn-primary btn-block" disabled={ocupado}>{ocupado ? 'A enviar…' : 'Enviar recurso'}</button>
  </form>);
}

export default function Recursos() {
  const { d, erro, carregar } = useDados('/content-removals');
  return (<Tela>
    <Titulo icone="clipboard" titulo="Conteúdo removido" frase="Veja o que foi retirado e peça revisão." />
    <Estado d={d} erro={erro} tentar={carregar} />
    {d && !d.remocoes?.length && <p className="u-caption">Nenhum conteúdo seu foi removido.</p>}
    {d?.remocoes?.map((x) => (
      <article key={x.id} className="sv-card">
        <h2>{x.excerto}</h2>
        <p className="u-meta">{ESTADOS[x.status]} · {new Date(x.createdAt).toLocaleDateString('pt-MZ')}</p>
        {x.status === 'REMOVIDO' && Date.now() - new Date(x.createdAt) < PRAZO && <Recorrer id={x.id} depois={carregar} />}
      </article>
    ))}
  </Tela>);
}
