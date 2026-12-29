'use client';
// Relatório de vendas e gastos. Clientes vive em gestao.jsx e os alertas de stock em locais.jsx (um só ecrã para cada coisa).
import { useState } from 'react';
import { request } from '@/lib/api';
import { Grupo, Item } from '@/components/business/Folhas';
import { useDados } from '@/components/servicos/Base';
import Estatisticas from '@/components/ui/Estatisticas';
import { mt } from '@/lib/format';
import { baixarCsv } from '@/lib/csv';

const Estado = ({ d, erro, carregar }) => erro ? <><p className="alert a-err" role="alert">{String(erro.message || erro)}</p><button type="button" className="btn btn-primary" onClick={carregar}>Tentar novamente</button></> : !d ? <p className="u-caption" aria-busy="true">A carregar…</p> : null;
const useEntregues = () => { const r = useDados('/orders/received?limit=200'); return { ...r, l: (r.d?.orders || []).filter((o) => o.status === 'ENTREGUE') }; };
const soma = (l) => l.reduce((s, o) => s + Number(o.total || 0), 0);
function Relatorio() {
  const r = useEntregues();
  const [dias, setDias] = useState(30);
  const l = r.l.filter((o) => !dias || Date.now() - new Date(o.createdAt).getTime() <= dias * 864e5);
  const meses = {}, artigos = {};
  for (const o of l) {
    const m = String(o.createdAt).slice(0, 7); meses[m] = (meses[m] || 0) + Number(o.total || 0);
    for (const i of o.items || []) { const n = i.name || 'Artigo'; artigos[n] = (artigos[n] || 0) + Number(i.qty || 1); }
  }
  const linhas = Object.entries(meses).sort(), max = Math.max(1, ...linhas.map((x) => x[1]));
  const topo = Object.entries(artigos).sort((a, b) => b[1] - a[1]).slice(0, 5);
  return (<>
    <Estado {...r} />
    {r.d && <>
      <select className="input" value={dias} onChange={(e) => setDias(Number(e.target.value))} aria-label="Período" style={{ width: '100%', marginBottom: 10 }}><option value={7}>7 dias</option><option value={30}>30 dias</option><option value={90}>90 dias</option><option value={0}>Tudo o que está carregado</option></select>
      <Estatisticas itens={[['Vendas entregues', l.length], ['Valor', mt(soma(l))], ['Média', mt(l.length ? soma(l) / l.length : 0)]]} />
      {linhas.map(([m, v]) => <div key={m} style={{ marginBottom: 8 }}><div className="u-caption">{m}: {mt(v)}</div><div style={{ height: 8, borderRadius: 4, background: 'var(--b-600)', width: `${(v / max) * 100}%` }} /></div>)}
      {topo.length > 0 && <Grupo t="Mais vendidos">{topo.map(([n, q]) => <Item key={n} ico="box" t={n} v={`${q} un.`} />)}</Grupo>}
      {l.length > 0 && <button type="button" className="btn btn-ghost btn-block" onClick={() => baixarCsv('relatorio-vendas.csv', [['Data', 'Total (MT)'], ...l.map((o) => [String(o.createdAt).slice(0, 10), o.total])])}>Exportar CSV</button>}
    </>}
  </>);
}

function Gastos() {
  const pro = useDados('/pro/me'), selo = useDados('/soko-verification/me'), ads = useDados('/ads');
  const data = (x) => new Date(x).toLocaleDateString('pt-MZ');
  const campanhas = (ads.d?.mine || []).filter((c) => !String(c.status).startsWith('REJ'));
  return (<>
    {[pro, selo, ads].some((r) => r.erro) && <p className="alert a-err" role="alert">Parte dos dados não carregou.</p>}
    <Grupo t="Subscrições">
      <Item ico="box" t="Sokofy Pro" d={!pro.d ? 'A carregar…' : pro.d.active ? `Activo até ${data(pro.d.proUntil)}` : 'Inactivo'} v={pro.d?.price ? mt(pro.d.price) : ''} href="/pro" />
      <Item ico="user" t="Selo de verificação" d={!selo.d ? 'A carregar…' : selo.d.permanente ? 'Permanente' : selo.d.active ? `Activo até ${data(selo.d.until)}` : 'Inactivo'} v={selo.d?.price && !selo.d.permanente ? mt(selo.d.price) : ''} href="/soko-verification" />
    </Grupo>
    {ads.d && <Estatisticas itens={[['Campanhas', campanhas.length], ['Investido em Ads', mt(campanhas.reduce((s, c) => s + Number(c.paid || 0), 0))]]} />}
    {campanhas.length > 0 && <button type="button" className="btn btn-ghost btn-block" onClick={() => baixarCsv('gastos-anuncios.csv', [['Campanha', 'Data', 'Valor (MT)'], ...campanhas.map((c) => [c.title, String(c.createdAt || '').slice(0, 10), c.paid])])}>Exportar gastos em anúncios</button>}
    <Grupo t="Documentos">
      <Item ico="bars" t="Histórico da carteira" d="Recibos e extrato CSV" href="/carteira/historico" />
    </Grupo>
  </>);
}

export const VENDEDOR = {
  gastos: { titulo: 'Subscrições e gastos', C: Gastos },
  'relatorio-vendas': { titulo: 'Relatório de vendas', C: Relatorio },
};
