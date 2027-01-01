'use client';
import { baixarCsv } from '@/lib/csv';
import Estatisticas from '@/components/ui/Estatisticas';
import { useCallback, useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { request } from '@/lib/api';
import { ESTADOS, FLUXO } from '@/lib/encomendas';
import { eSegura, fase, PASSOS, indicePasso } from '@/lib/escrow';
import { cld, mt, plural } from '@/lib/format';
import { avisar } from '@/lib/avisos';
import Mente from '@/lib/mente';
import { ouvirEventos, useTempoReal } from '@/lib/realtime';
import Icone from '@/components/Icone';
import EstadoBadge from './EstadoBadge';
import AccoesEncomenda from './AccoesEncomenda';

// Encomendas = my-orders.html do www (ronda 208c): título por vista, separadores Vendas|Compras, resumo ("N em curso, N entregues. Vendeu/Gastou X"),
// filtros por estado com contagem e cartões `hm-order` (cabeçalho, morada, progresso em passos, aviso da Mente, linhas com miniatura, total e acções).
const CHAVES = ['', 'PENDENTE', 'ACEITE', 'EM_PREPARACAO', 'EM_ENTREGA', 'ENTREGUE', 'CANCELADA'];
const pt = (d) => { try { return new Date(d).toLocaleString('pt-MZ', { day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' }); } catch { return ''; } };
const imgDe = (it) => it.image || it.imageUrl || it.product?.images?.[0]?.url || it.product?.image || '';
const Miniatura = ({ it }) => { const u = imgDe(it); return u ? <span className="ol-thumb"><img loading="lazy" decoding="async" src={cld(u, 120)} alt="" /></span> : <div className="ol-thumb ol-thumb--ph is-none" aria-hidden="true"><Icone n="box" s={22} w={1.6} /></div>; };

function Passos({ o }) {
  if (o.status === 'CANCELADA') return <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 12, color: 'var(--red)', fontWeight: 700 }}><span><Icone n="close" s={14} w={2.4} /></span> Encomenda cancelada</div>;
  if (eSegura(o)) { const i = indicePasso(o); return <><div className="order-steps">{PASSOS.map((s, k) => <div key={s.key} className={`order-step${k <= i ? ' done' : ''}`} title={s.label} />)}</div><div className="u-caption" style={{ marginTop: 6 }}>{fase(o).sub}</div></>; }
  const i = FLUXO.indexOf(o.status);
  return <div className="order-steps">{FLUXO.map((s, k) => <div key={s} className={`order-step${k <= i ? ' done' : ''}`} title={ESTADOS[s]} />)}</div>;
}

function Cartao({ o, papel, recarregar }) {
  const router = useRouter();
  const itens = o.items || [], n = itens.reduce((s, it) => s + (it.qty || 1), 0);
  let alerta = null;
  if (!eSegura(o)) { try { alerta = Mente.analisar.maisGrave(Mente.analisar.encomenda(o, { papel: papel === 'vendedor' ? 'SELLER' : 'BUYER' })); } catch {} }
  async function falar() { try { const r = await request('GET', `/chat/with/${encodeURIComponent(o.sellerId)}`); router.push(`/conversas/${r?.data?.chat?.id || o.sellerId}`); } catch (e) { avisar(e?.message || 'Não foi possível abrir a conversa.', 'err'); } }
  const podeAvaliar = papel === 'comprador' && o.status === 'ENTREGUE' && !o.reviewed;
  return (
    <article className="hm-order anim-item">
      <div className="hm-order-hd">
        <div><div className="hm-order-id">Encomenda #{String(o.id).slice(0, 8).toUpperCase()}</div><div className="hm-order-when">{pt(o.createdAt)} · {plural(n, 'artigo')}</div></div>
        <EstadoBadge status={o.status} ordem={o} />
      </div>
      <div className="hm-order-bd">
        {o.address ? <div className="hm-order-addr" style={{ marginTop: 10 }}>Entrega: {o.address}</div> : null}
        <Passos o={o} />
        {alerta ? <div role="note" title={alerta.porque || ''} style={{ marginTop: 10, fontSize: 13, lineHeight: 1.4, fontWeight: 600, color: alerta.nivel === 'urgente' ? 'var(--red)' : alerta.nivel === 'aviso' ? 'var(--amb)' : 'var(--t2)' }}>{alerta.texto}</div> : null}
        <div className="hm-lines">
          {itens.map((it, i) => (
            <div className="hm-line" key={it.id || i}>
              <Miniatura it={it} />
              <div className="hm-line-main"><div className="hm-line-name">{it.name || it.product?.name || 'Produto'}</div><div className="hm-line-meta">{it.qty} × {mt(it.price || 0)}</div></div>
              <div className="hm-line-sum">{mt((it.qty || 1) * (it.price || 0))}</div>
            </div>
          ))}
        </div>
      </div>
      <div className="hm-order-ft">
        <div className="hm-order-total"><span>Total</span><b>{mt(o.total)}</b></div>
        <div className="order-actions">
          <Link className="btn btn-ghost btn-sm" href={`/encomendas/${o.id}`}>Ver detalhes</Link>
          <AccoesEncomenda ordem={o} papel={papel} onMudou={recarregar} />
          {podeAvaliar ? <Link className="btn btn-soft btn-sm" href={`/encomendas/${o.id}`}>Avaliar</Link> : null}
          {papel === 'comprador' && o.status !== 'CANCELADA' ? <button type="button" className="btn btn-soft btn-sm" onClick={falar}>Falar com o vendedor</button> : null}
        </div>
      </div>
    </article>
  );
}

export default function EncomendasView({ vistaInicial }) {
  const [vista, setVista] = useState(vistaInicial === 'compras' ? 'compras' : 'vendas');
  const [filtro, setFiltro] = useState(''), [lista, setLista] = useState(null), [erro, setErro] = useState('');
  const vendas = vista === 'vendas', papel = vendas ? 'vendedor' : 'comprador';
  const carregar = useCallback(async () => {
    try { const r = await request('GET', vendas ? '/orders/received' : '/orders/mine', { params: { limit: 100 } }); setLista(r?.data?.orders || []); setErro(''); }
    catch (e) { setErro(e?.message || 'Não foi possível carregar as encomendas.'); setLista([]); }
  }, [vendas]);
  useEffect(() => { setLista(null); carregar(); }, [carregar]);
  // Como o original (Realtime 'order:updated'): recarrega a lista, com 400 ms de intervalo para agrupar avisos seguidos.
  useEffect(() => { ouvirEventos(['order:updated']); }, []);
  const rt = useRef(null);
  useTempoReal((ev) => { if (ev?.type === 'app:event' && ev.nome === 'order:updated') { clearTimeout(rt.current); rt.current = setTimeout(carregar, 400); } });
  useEffect(() => () => clearTimeout(rt.current), []);

  const [q, setQ] = useState(''), [dias, setDias] = useState(0);
  const todas = lista || [], vis = todas.filter((o) => (!filtro || o.status === filtro)
    && (!dias || Date.now() - new Date(o.createdAt).getTime() <= dias * 864e5)
    && (!q.trim() || `${String(o.id).slice(0, 8)} ${(o.items || []).map((i) => i.name || i.product?.name || '').join(' ')}`.toLowerCase().includes(q.trim().toLowerCase())));
  const feitas = vis.filter((o) => o.status === 'ENTREGUE'), valor = feitas.reduce((s, o) => s + Number(o.total || 0), 0);
  // Exporta o que está no ecrã (filtro incluído), sem dados pessoais.
  const exportar = () => {
    const linhas = [['Encomenda', 'Data', 'Estado', 'Total (MT)'], ...vis.map((o) => [String(o.id).slice(0, 8).toUpperCase(), String(o.createdAt || '').slice(0, 10), o.status, o.total ?? ''])];
    baixarCsv(`encomendas-${vista}.csv`, linhas);
  };
  const emCurso = todas.filter((o) => ['PENDENTE', 'ACEITE', 'EM_PREPARACAO', 'EM_ENTREGA'].includes(o.status)).length;
  const entregues = todas.filter((o) => o.status === 'ENTREGUE'), total = entregues.reduce((s, o) => s + (o.total || 0), 0);
  const resumo = [];
  if (emCurso) resumo.push(<span key="c"><b>{emCurso}</b> em curso</span>);
  if (entregues.length) resumo.push(<span key="e"><b>{entregues.length}</b> {entregues.length === 1 ? 'entregue' : 'entregues'}</span>);
  return (
    <div id="view" className="pg-body hm">
      <header className="hm-head"><h1>{vendas ? 'Encomendas recebidas' : 'As minhas compras'}</h1><p>{vendas ? 'Do pedido à entrega, uma encomenda de cada vez.' : 'Acompanhe as suas compras até à entrega.'}</p></header>
      <div className="hm-tabs" role="tablist" style={{ marginBottom: 8 }}>
        <button className={`hm-tab${vendas ? ' on' : ''}`} role="tab" onClick={() => { if (!vendas) { setVista('vendas'); setFiltro(''); } }}>Vendas</button>
        <button className={`hm-tab${!vendas ? ' on' : ''}`} role="tab" onClick={() => { if (vendas) { setVista('compras'); setFiltro(''); } }}>Compras</button>
      </div>
      <p id="orders-stats" className="hm-summary">
        {resumo.map((x, i) => <span key={i}>{i ? ', ' : ''}{x}</span>)}{total ? <>{resumo.length ? '. ' : ''}{vendas ? 'Vendeu' : 'Gastou'} <b>{mt(total)}</b>.</> : null}
      </p>
      <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', margin: '0 0 10px' }}>
        <input type="search" className="input" value={q} onChange={(ev) => setQ(ev.target.value)} placeholder="Número ou artigo" aria-label="Pesquisar encomendas" style={{ flex: '1 1 160px' }} />
        <select className="input" value={dias} onChange={(ev) => setDias(Number(ev.target.value))} aria-label="Período" style={{ flex: '1 1 130px' }}><option value={0}>Todo o período</option><option value={7}>7 dias</option><option value={30}>30 dias</option><option value={90}>90 dias</option></select>
      </div>
      {vis.length > 0 && <Estatisticas itens={[['Encomendas', vis.length], ['Entregues', feitas.length], ['Valor entregue', mt(valor)], ['Média por entrega', mt(feitas.length ? valor / feitas.length : 0)]]} />}
      {vis.length > 0 && <button type="button" className="btn btn-ghost btn-sm" onClick={exportar}>Exportar CSV</button>}
      <div className="hm-tabs" role="tablist">
        {CHAVES.map((s) => { const n = s ? todas.filter((o) => o.status === s).length : todas.length; return <button key={s || 'ALL'} className={`hm-tab${filtro === s ? ' on' : ''}`} role="tab" id={`ftb-${s || 'ALL'}`} onClick={() => setFiltro(s)}>{s ? ESTADOS[s] : 'Todas'}<small id={`ftc-${s || 'ALL'}`}>{n ? n : ''}</small></button>; })}
      </div>
      <div id="orders-list" className="hm-orders">
        {erro ? <div className="empty"><h3>Algo correu mal</h3><p>{erro}</p><button className="btn btn-secondary btn-sm u-mt-14" onClick={carregar}>Tentar novamente</button></div>
          : lista === null ? [0, 1, 2].map((i) => <div className="skel-card" key={i}><div className="skel skel-img" /><div style={{ padding: '10px 0 4px' }}><div className="skel skel-text" style={{ width: '55%' }} /><div className="skel skel-title" style={{ width: '80%' }} /></div></div>)
            : !vis.length ? <div className="empty"><div className="empty-ico"><Icone n="box" s={28} w={1.6} /></div><h3>Sem encomendas por aqui</h3><p>{vendas ? 'Assim que alguém encomendar na sua loja, aparece aqui.' : 'As suas próximas compras vão aparecer aqui.'}</p></div>
              : vis.map((o) => <Cartao key={o.id} o={o} papel={papel} recarregar={carregar} />)}
      </div>
    </div>
  );
}
