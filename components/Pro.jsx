'use client';
import Ajuda from '@/components/ecossistema/Ajuda';
import { request } from '@/lib/api';
import { mt } from '@/lib/format';
import Icone from '@/components/Icone';
import { Pagina, Estado, Etiqueta, useDados, usePagamento } from '@/components/servicos/Base';

const VANTAGENS = ['4 promoções de produto de 1 dia, grátis, em cada 30 dias', 'Até 20 vagas activas no Sokofy Jobs, em vez de 5'];

function Uso({ rotulo, usado, limite }) {
  return <label className="sv-meta">{rotulo}: {usado} de {limite}<progress value={Math.min(usado, limite)} max={limite} style={{ width: '100%' }} /></label>;
}

export default function Pro() {
  const { d: s, erro, carregar } = useDados('/pro/me');
  const [pagar, folha] = usePagamento();
  const vagas = useDados('/jobs/mine');
  const activas = vagas.d?.jobs?.filter((j) => j.status === 'ACTIVA' && new Date(j.expiresAt) > new Date()).length;
  const assinar = () => pagar({
    titulo: 'Sokofy Pro', detalhe: '30 dias', preco: s.price, nota: 'Não renova sozinho: só volta a pagar quando quiser.',
    enviar: (pedidoId) => request('POST', '/pro/subscribe', { body: { pedidoId } }), sucesso: 'O Sokofy Pro está activo.', depois: carregar,
  });
  return (
    <Pagina icone="sparkle" titulo="Venda mais com o Sokofy Pro" repetido frase="Mais visibilidade para os seus produtos." preco={s ? `${mt(s.price)} por 30 dias` : null}>
      <Estado d={s} erro={erro} tentar={carregar} />
      {s && (
        <div className="sv-card">
          {s.active && <><Etiqueta tom="bom">Activo até {new Date(s.proUntil).toLocaleDateString('pt-MZ')}</Etiqueta><p>Promoções grátis por usar: {s.freeLeft}. Faltam {Math.max(0, Math.ceil((new Date(s.proUntil) - Date.now()) / 864e5))} dias.</p><a className="btn btn-ghost btn-block" href="/promote">Usar promoção grátis</a><a className="btn btn-ghost btn-block" href="/business">Abrir o centro do vendedor</a></>}
          <h2>Utilização</h2>
          {activas !== undefined && <Uso rotulo="Vagas activas" usado={activas} limite={s.active ? 20 : 5} />}
          {s.active && <Uso rotulo="Promoções grátis usadas" usado={Math.max(0, 4 - (Number(s.freeLeft) || 0))} limite={4} />}
          <h2>O que recebe</h2>
          <ul className="sv-lista">{VANTAGENS.map((v) => <li key={v}><span className="sv-tag sv-tag--bom"><Icone n="check" s={13} w={2.6} /></span>{v}</li>)}</ul>
          <button type="button" className="btn btn-primary btn-block" onClick={assinar}>{s.active ? 'Renovar' : 'Assinar'} · {mt(s.price)}</button>
        </div>
      )}
      <div className="sv-card">
        <h2>Grátis ou Pro</h2>
        <table style={{ width: '100%', textAlign: 'left' }}>
          <thead><tr><th scope="col">Benefício</th><th scope="col">Grátis</th><th scope="col">Pro</th></tr></thead>
          <tbody>
            <tr><th scope="row">Vagas activas</th><td>5</td><td>20</td></tr>
            <tr><th scope="row">Promoções de 1 dia grátis em 30 dias</th><td>0</td><td>4</td></tr>
          </tbody>
        </table>
      </div>
      <div className="sv-card">
        <h2>Perguntas frequentes</h2>
        <details><summary>O Pro renova sozinho?</summary><p>Não. Só volta a pagar quando quiser.</p></details>
        <details><summary>Como pago?</summary><p>Com o saldo da carteira Sokofy.</p></details>
        <details><summary>Onde uso as promoções grátis?</summary><p>Na página Sokofy Promote ou em Meus produtos.</p></details>
      </div>
      <Ajuda modulo="pro" />
      {folha}
    </Pagina>
  );
}
