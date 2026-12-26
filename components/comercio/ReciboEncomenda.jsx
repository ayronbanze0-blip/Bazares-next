'use client';
import { useState } from 'react';
import { request } from '@/lib/api';
import { avisar } from '@/lib/avisos';
import { mt } from '@/lib/format';
import Icone from '@/components/Icone';
import Camada from '@/components/ui/Camada';

// Recibo da encomenda (porta de openOrderReceipt, order-detail.html): itens, desconto, entrega, total, pagamento e plano de prestações.
const dia = (d) => (d ? new Date(d).toLocaleDateString('pt-MZ', { day: '2-digit', month: 'short', year: 'numeric' }) : '');
const L = ({ a, b, forte, topo }) => <div style={{ display: 'flex', justifyContent: 'space-between', gap: 10, padding: '4px 0', ...(forte ? { fontWeight: 800, fontSize: 16 } : null), ...(topo ? { borderTop: '1px solid var(--brd)', marginTop: 6, paddingTop: 8 } : null) }}><span>{a}</span><span>{b}</span></div>;
const ESTADO_PARCELA = { PAID: 'Paga', PENDING: 'Por pagar', UPCOMING: 'Por pagar', OVERDUE: 'Em atraso', CANCELLED: 'Cancelada', REFUNDED: 'Reembolsada' };

export default function ReciboEncomenda({ id, plano }) {
  const [r, setR] = useState(null), [aberto, setAberto] = useState(false), [busy, setBusy] = useState(false);
  async function abrir() {
    if (busy) return; setBusy(true);
    try { const x = (await request('GET', `/orders/${encodeURIComponent(id)}/receipt`))?.data?.receipt; if (!x) throw new Error('Recibo indisponível.'); setR(x); setAberto(true); }
    catch (e) { avisar(e?.message || 'Recibo indisponível.', 'err'); }
    setBusy(false);
  }
  function imprimir() {
    const el = document.getElementById('recibo-conteudo'); if (!el) return;
    const w = window.open('', '_blank', 'width=480,height=700');
    if (!w) return avisar('Permita janelas para imprimir o recibo.', 'warn');
    w.document.write(`<!DOCTYPE html><html><head><title>Recibo #${String(r.number).replace(/[<>&]/g, '')}</title><style>body{font-family:sans-serif;padding:20px;max-width:420px;margin:auto;font-size:14px}</style></head><body>${el.innerHTML}</body></html>`);
    w.document.close(); w.onload = () => { w.focus(); setTimeout(() => w.print(), 300); };
  }
  const p = r?.payment?.plan || plano;
  return (
    <>
      {plano && <div className="card" style={{ padding: '10px 12px', margin: '10px 0' }}>
        <div style={{ fontWeight: 700, marginBottom: 4 }}>Pago em prestações</div>
        <div className="u-caption">{plano.count ? `${plano.count} parcelas · ` : ''}pago {mt(plano.paidAmount || 0)} de {mt(plano.totalAmount || 0)}</div>
      </div>}
      <p><button type="button" className="btn btn-sm btn-soft" onClick={abrir} disabled={busy}><Icone n="folder" s={14} w={2} /> Ver recibo</button></p>
      {aberto && r && <Camada variante="sheet" titulo="Recibo" fechar={() => setAberto(false)}>
        <div id="recibo-conteudo">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline' }}><b>Recibo #{r.number}</b><span className="u-caption">{dia(r.orderedAt)}</span></div>
          <div className="u-caption" style={{ margin: '4px 0 10px' }}>{r.seller?.name || ''} → {r.buyer?.name || ''}</div>
          <div style={{ borderTop: '1px solid var(--brd)', borderBottom: '1px solid var(--brd)', padding: '6px 0', marginBottom: 8 }}>{(r.items || []).map((i, k) => <L key={k} a={<>{i.name} <span className="u-caption">× {i.qty}</span></>} b={mt(i.lineTotal)} />)}</div>
          <L a="Subtotal" b={mt(r.subtotal)} />
          {r.discount ? <L a={`Desconto${r.coupon ? ` (${r.coupon})` : ''}`} b={`− ${mt(r.discount)}`} /> : null}
          {r.shipping ? <L a={`Entrega${r.deliveryZone ? ` (${r.deliveryZone})` : ''}`} b={mt(r.shipping)} /> : null}
          <L a="Total" b={mt(r.total)} forte topo />
          <div className="u-caption" style={{ marginTop: 8 }}>Pagamento: {r.payment?.label || '—'}{r.payment?.mode ? ` · ${r.payment.mode}` : ''}</div>
          {p?.installments?.length > 0 && <div style={{ marginTop: 8 }}><div style={{ fontWeight: 600, marginBottom: 4 }}>Prestações ({p.count || p.installments.length}) — pago {mt(p.paidAmount || 0)} de {mt(p.totalAmount || 0)}</div>
            {p.installments.map((x) => <L key={x.number} a={`#${x.number} · ${dia(x.dueDate)}`} b={<>{mt(x.amount)} <span className="u-caption">{ESTADO_PARCELA[x.status] || x.status}</span></>} />)}</div>}
        </div>
        <button type="button" className="btn btn-soft btn-block" style={{ marginTop: 12 }} onClick={imprimir}>Imprimir / guardar PDF</button>
      </Camada>}
    </>
  );
}
