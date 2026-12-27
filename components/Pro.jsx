'use client';
import { request } from '@/lib/api';
import { mt } from '@/lib/format';
import Icone from '@/components/Icone';
import { Pagina, Estado, Etiqueta, useDados, usePagamento } from '@/components/servicos/Base';

const VANTAGENS = ['4 promoções de produto de 1 dia, grátis, em cada 30 dias', 'Até 20 vagas activas no Sokofy Jobs, em vez de 5'];

export default function Pro() {
  const { d: s, erro, carregar } = useDados('/pro/me');
  const [pagar, folha] = usePagamento();
  const assinar = () => pagar({
    titulo: 'Sokofy Pro', detalhe: '30 dias', preco: s.price, nota: 'Não renova sozinho: só volta a pagar quando quiser.',
    enviar: () => request('POST', '/pro/subscribe', { body: {} }), sucesso: 'O Sokofy Pro está activo.', depois: carregar,
  });
  return (
    <Pagina icone="sparkle" titulo="Venda mais com o Sokofy Pro" frase="Mais visibilidade para os seus produtos." preco={s ? `${mt(s.price)} por 30 dias` : null}>
      <Estado d={s} erro={erro} tentar={carregar} />
      {s && (
        <div className="sv-card">
          {s.active && <><Etiqueta tom="bom">Activo até {new Date(s.proUntil).toLocaleDateString('pt-MZ')}</Etiqueta><p>Promoções grátis por usar: {s.freeLeft}. Use-as em Meus produtos.</p></>}
          <h2>O que recebe</h2>
          <ul className="sv-lista">{VANTAGENS.map((v) => <li key={v}><span className="sv-tag sv-tag--bom"><Icone n="check" s={13} w={2.6} /></span>{v}</li>)}</ul>
          <button type="button" className="btn btn-primary btn-block" onClick={assinar}>{s.active ? 'Renovar' : 'Assinar'} · {mt(s.price)}</button>
        </div>
      )}
      {folha}
    </Pagina>
  );
}
