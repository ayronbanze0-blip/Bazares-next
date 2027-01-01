'use client';
import Ajuda from '@/components/ecossistema/Ajuda';
import { request } from '@/lib/api';
import { mt } from '@/lib/format';
import Icone from '@/components/Icone';
import { Pagina, Estado, Etiqueta, useDados, usePagamento } from '@/components/servicos/Base';

const linha = { whiteSpace: 'normal', textTransform: 'none', letterSpacing: 0 };

function Historico() {
  const { d, erro, carregar } = useDados('/prices/history');
  return (<div className="sv-card">
    <h2>Os meus pagamentos à Sokofy</h2>
    <Estado d={d} erro={erro} tentar={carregar} />
    {d && !d.pagamentos?.length && <p className="sv-meta">Ainda não há pagamentos.</p>}
    {d?.pagamentos?.map((p) => <p key={p.id} className="sv-meta">{new Date(p.createdAt).toLocaleDateString('pt-MZ')} · {p.description} · <b>{p.type === 'ESTORNO' ? `+${mt(p.amount)}` : mt(p.amount)}</b></p>)}
  </div>);
}

function Uso({ rotulo, usado, limite }) {
  return <label className="sv-meta">{rotulo}: {usado} de {limite}<progress value={Math.min(usado, limite)} max={limite} style={{ width: '100%' }} /></label>;
}

export default function Pro() {
  const { d: s, erro, carregar } = useDados('/pro/me');
  const [pagar, folha] = usePagamento();
  const vagas = useDados('/jobs/mine');
  const activas = vagas.d?.jobs?.filter((j) => j.status === 'ACTIVA' && new Date(j.expiresAt) > new Date()).length;
  const gratisVagas = s?.vagasGratis ?? 5, proVagas = s?.vagasPro ?? 20, proDias = s?.proDiasPromote ?? 7;
  const vantagens = [`${proDias} dias de Sokofy Promote grátis em cada 30 dias`, `Até ${proVagas} vagas activas no Sokofy Jobs, em vez de ${gratisVagas}`];
  const assinar = () => pagar({
    titulo: 'Sokofy Pro', detalhe: '30 dias', preco: s.price, nota: 'Não renova sozinho: só volta a pagar quando quiser.',
    enviar: (pedidoId) => request('POST', '/pro/subscribe', { body: { pedidoId, preco: s.price } }), sucesso: 'O Sokofy Pro está activo.', depois: carregar,
  });
  return (
    <Pagina icone="sparkle" titulo="Venda mais com o Sokofy Pro" repetido frase="Mais visibilidade para os seus produtos." preco={s ? `${mt(s.price)} por 30 dias` : null}>
      <Estado d={s} erro={erro} tentar={carregar} />
      {s && (
        <div className="sv-card">
          {s.active && <><Etiqueta tom="bom">Activo até {new Date(s.proUntil).toLocaleDateString('pt-MZ')}</Etiqueta><p>Dias de Promote grátis por usar: {s.freeLeft}. Faltam {Math.max(0, Math.ceil((new Date(s.proUntil) - Date.now()) / 864e5))} dias.</p><a className="btn btn-ghost btn-block" href="/promote">Usar promoção grátis</a><a className="btn btn-ghost btn-block" href="/business">Abrir o centro do vendedor</a></>}
          <h2>Utilização</h2>
          {activas !== undefined && <Uso rotulo="Vagas activas" usado={activas} limite={s.active ? proVagas : gratisVagas} />}
          {s.active && <Uso rotulo="Dias de Promote usados" usado={Math.max(0, proDias - (Number(s.freeLeft) || 0))} limite={proDias} />}
          <h2>O que recebe</h2>
          <ul className="sv-lista">{vantagens.map((v) => <li key={v}><span className="sv-tag sv-tag--bom"><Icone n="check" s={13} w={2.6} /></span>{v}</li>)}</ul>
          <button type="button" className="btn btn-primary btn-block" onClick={assinar}>{s.active ? 'Renovar' : 'Assinar'} · {mt(s.price)}</button>
        </div>
      )}
      <div className="sv-card">
        <h2>Grátis ou Pro</h2>
        <table style={{ width: '100%', textAlign: 'left' }}>
          <thead><tr><th scope="col">Benefício</th><th scope="col">Grátis</th><th scope="col">Pro</th></tr></thead>
          <tbody>
            <tr><th scope="row" style={linha}>Vagas activas</th><td>{gratisVagas}</td><td>{proVagas}</td></tr>
            <tr><th scope="row" style={linha}>Dias de Promote grátis em 30 dias</th><td>0</td><td>{proDias}</td></tr>
          </tbody>
        </table>
      </div>
      <Historico />
      <div className="sv-card">
        <h2>Perguntas frequentes</h2>
        <details><summary>O Pro renova sozinho?</summary><p>Não. Só volta a pagar quando quiser.</p></details>
        <details><summary>Como pago?</summary><p>Com o saldo da carteira Sokofy.</p></details>
        <details><summary>Onde uso os dias grátis?</summary><p>Na página Sokofy Promote ou em Meus produtos.</p></details>
      </div>
      <Ajuda modulo="pro" />
      {folha}
    </Pagina>
  );
}
