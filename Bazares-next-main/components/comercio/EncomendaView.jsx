'use client';
import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { request } from '@/lib/api';
import { useSession } from '@/lib/session';
import ComprarDeNovo from './ComprarDeNovo';
import { FLUXO, ESTADOS } from '@/lib/encomendas';
import { cld, mt, plural } from '@/lib/format';
import { useRouter } from 'next/navigation';
import { avisar } from '@/lib/avisos';
import { PASSOS, indicePasso, fase } from '@/lib/escrow';
import { ouvirEventos, useTempoReal } from '@/lib/realtime';
import Camada from '@/components/ui/Camada';
import Icone from '@/components/Icone';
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
  const [erro, setErro] = useState(''), [verHist, setVerHist] = useState(false);
  const router = useRouter();
  const carregar = useCallback(async () => {
    try { const r = await request('GET', `/orders/${encodeURIComponent(id)}`); setO(r?.data?.order || r?.data || null); setErro(''); }
    catch (e) { setErro(e?.status === 404 ? 'Encomenda não encontrada.' : e?.message || 'Não foi possível carregar a encomenda.'); }
    try { const t = (await request('GET', `/orders/${encodeURIComponent(id)}/timeline`))?.data; setHist(Array.isArray(t) ? t : t?.timeline || t?.events || []); } catch {}
  }, [id]);
  useEffect(() => { carregar(); }, [carregar]);
  // Como o original: sem filtrar por estado (na compra segura o dinheiro muda de estado sem o status mudar).
  useEffect(() => { ouvirEventos(['order:updated']); }, []);
  useTempoReal((ev) => { if (ev?.type === 'app:event' && ev.nome === 'order:updated' && ev.data?.orderId === id) { carregar().then(() => avisar('Encomenda actualizada.', 'info')); } });

  if (erro) return <div id="view" className="pg-body hm"><div className="empty"><div className="empty-ico"><Icone n="box" s={28} w={1.6} /></div><h3>Encomenda não encontrada</h3><p>Pode ter sido removida ou o link está incorrecto.</p><Link className="btn btn-ghost btn-sm u-mt-14" href="/encomendas">Ver todas as encomendas</Link></div></div>;
  if (!o) return <div id="view" className="pg-body hm"><div className="loading-state-lg"><span className="spinner spinner-dark" /></div></div>;
  const papel = o.buyerId && user?.id && o.buyerId === user.id ? 'comprador' : 'vendedor';
  const seg = eSegura(o), idx = FLUXO.indexOf(o.status);
  const itens = o.items || [], n = itens.reduce((t, it) => t + (it.qty || 1), 0), sub = itens.reduce((t, it) => t + (it.qty || 1) * (it.price ?? it.unitPrice ?? 0), 0);
  const dt = (d) => { try { return new Date(d).toLocaleString('pt-MZ', { day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' }); } catch { return ''; } };
  const TL = { PENDENTE: 'clipboard', ACEITE: 'check', EM_PREPARACAO: 'box', EM_ENTREGA: 'cart', ENTREGUE: 'check' };
  let alertas = []; if (!seg) { try { alertas = Mente.analisar.encomenda(o, { papel: papel === 'vendedor' ? 'SELLER' : 'BUYER' }).slice(0, 2); } catch {} }
  let passo = ''; if (!seg) { try { passo = Mente.encomenda.explicar(o, papel === 'vendedor' ? 'SELLER' : 'BUYER'); } catch {} }
  const AL = { urgente: ['var(--red-bg)', 'var(--red)'], aviso: ['var(--amb-bg)', 'var(--amb)'], info: ['var(--surf3)', 'var(--t2)'] };
  const risco = papel === 'vendedor' && !['ENTREGUE', 'CANCELADA'].includes(o.status) ? (() => { try { return Mente.risco.encomenda({ total: o.total, itens: itens.length }); } catch { return null; } })() : null;
  const itemTl = (rotulo, k, feito, atual, ico) => (
    <div key={k} className={`od-tl-item${feito ? ' done' : ''}${atual ? ' current' : ''}`}>
      <div className="od-tl-dot">{feito ? <Icone n="check" s={12} w={2.4} /> : <Icone n={ico} s={11} w={2} />}</div>
      <div><div className="od-tl-label">{rotulo}</div>{atual ? <div style={{ fontSize: 12, color: 'var(--t3)' }}>Neste momento</div> : null}</div>
    </div>
  );
  async function falar() { try { const r = await request('GET', `/chat/with/${encodeURIComponent(o.sellerId)}`); router.push(`/conversas/${r?.data?.chat?.id || o.sellerId}`); } catch (e) { avisar(e?.message || 'Não foi possível abrir a conversa.', 'err'); } }
  const cancelada = o.status === 'CANCELADA';
  const pronto = (<>
    <div id="view" className="pg-body hm">
      <div className="hm-page">
        <header className="hm-head"><h1>Encomenda #{String(o.id).slice(0, 8).toUpperCase()}</h1><p>{dt(o.createdAt)}. {plural(n, 'artigo')}</p></header>

        <section className="hm-card">
          <div className="hm-card-hd"><h2>Estado</h2><EstadoBadge status={o.status} ordem={o} /></div>
          <div className="hm-card-bd">
            {cancelada ? <div className="hm-rows"><div className="hm-rows-in"><div className="hm-row hm-row--note">{seg ? (fase(o).sub || 'Esta encomenda foi cancelada.') : 'Esta encomenda foi cancelada.'}</div></div></div>
              : seg ? <div className="od-timeline">{PASSOS.map((p, k) => { const i = indicePasso(o); return itemTl(p.label, p.key, k < i, k === i, 'clipboard'); })}</div>
                : <div className="od-timeline">{FLUXO.map((st, k) => itemTl(ESTADOS[st], st, k < idx, k === idx, TL[st] || 'clipboard'))}</div>}
            {passo && !cancelada ? <div className="u-caption" style={{ marginTop: 10, lineHeight: 1.45 }}>{passo}</div> : null}
            {alertas.map((a, k) => { const [bg, fg] = AL[a.nivel] || AL.info; return <div key={k} role="note" style={{ marginTop: 10, padding: '10px 12px', borderRadius: 12, background: bg, color: fg, fontSize: 13, lineHeight: 1.45 }}><b style={{ fontWeight: 600 }}>{a.texto}</b>{a.porque ? <div style={{ opacity: 0.8, fontSize: 12, marginTop: 2 }}>{a.porque}</div> : null}</div>; })}
            {risco && risco.nivel !== 'baixo' ? <p role="note" className="u-caption" style={{ marginTop: 10 }}>{risco.texto || risco.motivo || ''}</p> : null}
          </div>
        </section>

        {seg ? <CompraSegura ordem={o} papel={papel} onMudou={carregar} /> : null}

        <section className="hm-card">
          <div className="hm-card-hd"><h2>Artigos</h2><span className="hm-row-value">{plural(n, 'artigo')}</span></div>
          <div className="hm-card-bd" style={{ paddingTop: 6, paddingBottom: 6 }}>
            <div className="hm-lines">
              {itens.map((it, k) => { const u = it.image || it.imageUrl || it.product?.images?.[0]?.url || ''; return (
                <div className="hm-line" key={it.id || k} style={it.productId ? { cursor: 'pointer' } : undefined} onClick={it.productId ? () => router.push(`/produto/${it.productId}`) : undefined}>
                  {u ? <span className="ol-thumb"><img loading="lazy" decoding="async" src={cld(u, 120)} alt="" /></span> : <div className="ol-thumb ol-thumb--ph is-none" aria-hidden="true"><Icone n="box" s={22} w={1.6} /></div>}
                  <div className="hm-line-main"><div className="hm-line-name">{it.name || it.product?.name || 'Produto'}</div><div className="hm-line-meta">{it.qty} × {mt(it.price ?? it.unitPrice ?? 0)}</div></div>
                  <div className="hm-line-sum">{mt((it.qty || 1) * (it.price ?? it.unitPrice ?? 0))}</div>
                </div>); })}
            </div>
          </div>
          <div className="hm-card-ft"><div className="od-summary" style={{ margin: 0, padding: 0, border: 0 }}><div className="od-summary-row"><span>Subtotal</span><span>{mt(sub)}</span></div><div className="od-summary-row od-summary-total"><span>Total</span><b>{mt(o.total)}</b></div></div></div>
        </section>

        {o.address ? <section className="hm-card"><div className="hm-card-hd"><h2>Entrega</h2></div><div className="hm-card-bd"><p className="hm-addr">{o.buyerName ? <>{o.buyerName}{o.buyerPhone ? ` · ${o.buyerPhone}` : ''}<br /></> : null}{o.address}{o.notes ? <><br /><i>{o.notes}</i></> : null}</p></div></section> : null}

        <div className="hm-actions">
          {!seg ? <AccoesEncomenda ordem={o} papel={papel} onMudou={carregar} /> : null}
          <button type="button" className="btn btn-soft btn-sm" onClick={() => setVerHist(true)}>Histórico</button>
          <ReciboEncomenda id={o.id || id} plano={o.installmentPlan || null} />
          {papel === 'comprador' && !cancelada ? <button type="button" className="btn btn-soft btn-sm" onClick={falar}>Falar com o vendedor</button> : null}
          {papel === 'comprador' && itens.some((it) => it.productId) ? <ComprarDeNovo itens={itens} /> : null}
          <button type="button" className="btn btn-soft btn-sm" onClick={() => navigator.clipboard?.writeText(o.id || id).then(() => avisar('Número da encomenda copiado.'), () => avisar('Não foi possível copiar.'))}>Copiar número</button>
        </div>
        {papel === 'comprador' && o.status === 'ENTREGUE' && !o.reviewed ? <AvaliarEncomenda ordem={o} /> : null}
        <DisputaEncomenda ordem={o} papel={papel} semAbrir={seg} />
      </div>
    </div>
    {verHist && (
      <Camada fechar={() => setVerHist(false)} titulo="Histórico da encomenda">
        {hist.length ? <div style={{ display: 'flex', flexDirection: 'column' }}>{hist.map((t, i) => (
          <div key={i} style={{ display: 'flex', gap: 12, position: 'relative', paddingBottom: i === hist.length - 1 ? 0 : 14 }}>
            {i === hist.length - 1 ? null : <span style={{ position: 'absolute', left: 5, top: 14, bottom: 0, width: 2, background: 'var(--brd)' }} />}
            <span style={{ width: 12, height: 12, borderRadius: '50%', marginTop: 4, flex: 'none', background: i === hist.length - 1 ? 'var(--b-500)' : 'var(--t4)' }} />
            <div style={{ minWidth: 0 }}><div style={{ fontWeight: 600 }}>{t.label || ESTADOS[t.status || t.to] || t.status || t.to || t.title}</div><div className="u-caption">{dt(t.at || t.createdAt)}{t.by ? ` · ${{ BUYER: 'Comprador', SELLER: 'Vendedor', ADMIN: 'Equipa Sokofy', SYSTEM: 'Sistema' }[t.by] || t.by}` : ''}</div>{t.note ? <div style={{ fontSize: 13, marginTop: 2 }}>{t.note}</div> : null}</div>
          </div>))}</div> : <div className="u-caption">Ainda sem registos.</div>}
      </Camada>
    )}
  </>);
  return pronto;
}
