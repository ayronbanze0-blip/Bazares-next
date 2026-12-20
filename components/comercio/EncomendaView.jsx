'use client';
import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { request } from '@/lib/api';
import { useSession } from '@/lib/session';
import { FLUXO, ESTADOS } from '@/lib/encomendas';
import { mt, timeAgo } from '@/lib/format';
import EstadoBadge from './EstadoBadge';
import AccoesEncomenda from './AccoesEncomenda';
import CompraSegura from './CompraSegura';
import { eSegura } from '@/lib/escrow';
import AvaliarEncomenda from './AvaliarEncomenda';
import DisputaEncomenda from './DisputaEncomenda';
import ReciboEncomenda from './ReciboEncomenda';
import Mente from '@/lib/mente';

export default function EncomendaView({ id }) {
  const { user } = useSession();
  const [o, setO] = useState(null);
  const [hist, setHist] = useState([]);
  const [erro, setErro] = useState('');
  const carregar = useCallback(async () => {
    try { const r = await request('GET', `/orders/${encodeURIComponent(id)}`); setO(r?.data?.order || r?.data || null); setErro(''); }
    catch (e) { setErro(e?.status === 404 ? 'Encomenda não encontrada.' : e?.message || 'Não foi possível carregar a encomenda.'); }
    try { const t = (await request('GET', `/orders/${encodeURIComponent(id)}/timeline`))?.data; setHist(Array.isArray(t) ? t : t?.timeline || t?.events || []); } catch {}
  }, [id]);
  useEffect(() => { carregar(); }, [carregar]);

  if (erro) return <div className="nx-empty"><h3>{erro}</h3><Link className="btn btn-primary" href="/encomendas">Voltar às encomendas</Link></div>;
  if (!o) return <div className="nx-empty" aria-busy="true">A carregar…</div>;
  const papel = o.buyerId && user?.id && o.buyerId === user.id ? 'comprador' : 'vendedor';
  const idx = FLUXO.indexOf(o.status);
  return (
    <>
      <p><Link href={`/encomendas?vista=${papel === 'comprador' ? 'compras' : 'vendas'}`}>‹ Encomendas</Link></p>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}><h1 className="nx-h" style={{ fontSize: 20 }}>Encomenda</h1><EstadoBadge status={o.status} ordem={o} /></div>
      <p className="u-caption">{timeAgo(o.createdAt)}</p>
      {o.status !== 'CANCELADA' && !eSegura(o) && <div style={{ display: 'flex', gap: 4, margin: '10px 0' }} aria-hidden="true">{FLUXO.map((s, k) => <div key={s} title={ESTADOS[s]} style={{ flex: 1, height: 6, borderRadius: 3, background: k <= idx ? 'var(--b-500,#00B4FF)' : 'var(--brd)' }} />)}</div>}
      {papel === 'vendedor' && !['ENTREGUE', 'CANCELADA'].includes(o.status) && (() => { let r = null; try { r = Mente.risco.encomenda({ total: o.total, itens: (o.items || []).length }); } catch {} return r && r.nivel !== 'baixo' ? <p role="note" style={{ margin: '8px 0', padding: '7px 9px', borderRadius: 10, background: 'var(--amb-bg)', color: 'var(--amb)', fontSize: 12, fontWeight: 600 }}>⚠ {r.motivos.join(' ')} Confirme os dados com o comprador antes de entregar.</p> : null; })()}
      {eSegura(o) ? <CompraSegura ordem={o} papel={papel} onMudou={carregar} /> : <AccoesEncomenda ordem={o} papel={papel} onMudou={carregar} />}
      <h2 className="nx-sec">Itens</h2>
      {(o.items || []).map((i, k) => <div key={k} className="cart-sum-row"><span>{i.qty}× {i.name || i.product?.name}</span><b>{mt((i.unitPrice ?? i.price ?? 0) * i.qty)}</b></div>)}
      <div className="cart-sum-total"><span>Total</span><b>{mt(o.total)}</b></div>
      <ReciboEncomenda id={o.id || id} plano={o.installmentPlan || null} />
      {papel === 'comprador' && o.status === 'ENTREGUE' && <AvaliarEncomenda ordem={o} />}
      <DisputaEncomenda ordem={o} papel={papel} semAbrir={eSegura(o)} />
      <h2 className="nx-sec">Entrega</h2>
      <p style={{ overflowWrap: 'anywhere' }}>{o.buyerName}{o.buyerPhone ? ` · ${o.buyerPhone}` : ''}<br />{o.address}{o.notes ? <><br /><i>{o.notes}</i></> : null}</p>
      {hist.length > 0 && <><h2 className="nx-sec">Histórico</h2><div style={{ display: 'grid', gap: 6 }}>{hist.map((h, k) => <div key={k} className="cart-sum-row"><span>{ESTADOS[h.status || h.to] || h.status || h.to || h.title}</span><span className="u-caption">{timeAgo(h.createdAt || h.at)}</span></div>)}</div></>}
    </>
  );
}
