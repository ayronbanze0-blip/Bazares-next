'use client';
import { useEffect, useRef, useState } from 'react';
import Icone from '@/components/Icone';
import { request } from '@/lib/api';
import { mt } from '@/lib/format';
import { uuid, digitos, metodoDe, dataLonga } from '@/lib/dinheiro';
import { CampoPin } from './Folha';
import { perguntar } from '@/lib/camadas';

const Erro = ({ t }) => (t ? <p className="alert a-err" role="alert">{t}</p> : null);

function Vendas({ lista }) {
  const meses = Object.entries(lista.reduce((a, o) => { const m = new Date(o.createdAt).toLocaleDateString('pt-MZ', { month: 'short', year: 'numeric' }); a[m] = (a[m] || 0) + (Number(o.total) || 0); return a; }, {})).slice(-4);
  const max = Math.max(...meses.map((x) => x[1]), 1);
  return (
    <>
      <section className="hm-card u-mb-24"><div className="hm-card-hd"><h2><Icone n="bars" s={16} /> Resumo mensal</h2></div>
        <div className="hm-card-bd">{meses.length ? <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>{meses.map(([m, v]) => (
          <div key={m}><div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13, marginBottom: 4 }}><span style={{ fontWeight: 500, textTransform: 'capitalize' }}>{m}</span><span style={{ fontWeight: 700, color: 'var(--b-600)' }}>{mt(v)}</span></div><div className="prog"><div className="prog-fill pf-dark" style={{ width: `${Math.round((v / max) * 100)}%` }} /></div></div>
        ))}</div> : <div className="empty" style={{ padding: 20 }}><p>Sem vendas ainda</p></div>}</div></section>
      <section className="hm-card u-mb-24"><div className="hm-card-hd"><h2>Histórico de vendas</h2><span className="hm-card-meta">{lista.length} {lista.length === 1 ? 'venda' : 'vendas'}</span></div>
        <div className="tbl-wrap"><table><thead><tr><th>Data</th><th>Produtos</th><th>Comprador</th><th>Total</th></tr></thead>
          <tbody>{lista.length ? lista.map((o) => <tr key={o.id}><td style={{ color: 'var(--t3)' }}>{new Date(o.createdAt).toLocaleDateString('pt-MZ')}</td><td>{o.items?.[0]?.name || o.items?.[0]?.product?.name || 'N/D'}</td><td>{o.buyer?.name || 'N/D'}</td><td style={{ fontWeight: 700, color: 'var(--b-600)' }}>{mt(o.total)}</td></tr>) : <tr><td colSpan="4" style={{ textAlign: 'center', color: 'var(--t4)', padding: 32 }}>Sem vendas ainda</td></tr>}</tbody>
        </table></div></section>
    </>
  );
}

// Contribuição (comissão) do vendedor: ver o que deve, pagar com a carteira ou por STK push, ou enviar comprovativo manual.
export default function FinancasVendedor() {
  const [d, setD] = useState(null), [pag, setPag] = useState([]), [erro, setErro] = useState(''), [msg, setMsg] = useState(''), [ocupado, setOcupado] = useState(false);
  const [modo, setModo] = useState('WALLET'), [tel, setTel] = useState(''), [ref, setRef] = useState('');
  const vivo = useRef(true);
  const [vendas, setVendas] = useState(null);
  useEffect(() => { request('GET', '/orders/received', { params: { limit: 200, status: 'ENTREGUE' } }).then((r) => setVendas(r?.data?.orders || [])).catch(() => setVendas([])); }, []);
  const ler = () => Promise.all([request('GET', '/finance/me', { params: { limit: 20 } }), request('GET', '/finance/payments', { params: { limit: 10 } })]).then(([a, b]) => { setD(a?.data || {}); setPag(b?.data?.payments || []); }).catch((e) => { setD((o) => o || {}); setErro(e?.message || 'Não foi possível carregar as finanças.'); });
  useEffect(() => { vivo.current = true; ler(); return () => { vivo.current = false; }; }, []);
  async function correr(fn) { if (ocupado) return; setOcupado(true); setErro(''); setMsg(''); try { await fn(); await ler(); } catch (e) { setErro(e?.message || 'Não foi possível concluir.'); } setOcupado(false); }
  if (!d) return <div className="empty" aria-busy="true">A carregar…</div>;
  const b = d.bazar || {}, dev = Number(b.pendingFees) || 0;
  const pagar = async (ev) => {
    ev.preventDefault();
    if (modo === 'ZUMBOPAY' && !metodoDe(tel)) return setErro('Use um número M-Pesa (84/85) ou e-Mola (86/87).');
    if (!await perguntar(`Pagar ${mt(dev)} de contribuição ${modo === 'WALLET' ? 'com o saldo da carteira' : 'por M-Pesa/e-Mola'}?`)) return;
    correr(async () => { const r = await request('POST', '/wallet/commission/pay', { body: { method: modo, ...(modo === 'ZUMBOPAY' ? { msisdn: digitos(tel) } : {}) } }); setMsg(r?.message || (modo === 'WALLET' ? 'Contribuição paga.' : 'Pedido enviado para o telemóvel. Introduza o PIN para confirmar.')); });
  };
  const comprovativo = (ev) => { ev.preventDefault(); if (!ref.trim()) return setErro('Indique a referência da transação.'); correr(async () => { const r = await request('POST', '/finance/me/submit-payment', { body: { reference: ref.trim() } }); setRef(''); setMsg(r?.message || 'Comprovativo enviado. Aguarde validação.'); }); };
  return (
    <>
      <Erro t={erro} />{msg && <p className="alert a-ok" role="status">{msg}</p>}
      <div className="stats-row">
        <div className="stat acc"><div className="stat-accent-bar" style={{ background: 'var(--g-gold)' }} /><div className="val">{vendas ? mt(vendas.reduce((n, o) => n + (Number(o.total) || 0), 0)) : '…'}</div><div className="lbl">Receita total</div></div>
        <div className="stat"><div className="stat-accent-bar" style={{ background: 'var(--g-green)' }} /><div className="val">{vendas ? vendas.length : '…'}</div><div className="lbl">Encomendas entregues</div></div>
      </div>
      <section className="hm-card u-mb-24">
        <div className="hm-card-hd"><h2>Contribuição da plataforma</h2></div>
        <div className="hm-card-bd">
          <div style={{ display: 'grid', gridTemplateColumns: 'minmax(0,1fr) minmax(0,1fr)', gap: 10 }}>
            <div className="stat"><div className="val" style={{ color: dev > 0 ? 'var(--r-500,#dc2626)' : 'inherit' }}>{mt(dev)}</div><div className="lbl">Pendente</div></div>
            <div className="stat"><div className="val">{mt(b.paidFees)}</div><div className="lbl">Já paga</div></div>
          </div>
          <p className="u-caption">{dev > 0 ? `Taxa ${b.feeRate ?? '—'}% sobre as vendas.` : 'Não tem contribuição pendente.'}</p>
          {d.feeLimitReached && <p className="alert a-err">Atingiu o limite de {mt(d.feeLimit)}. Pague a contribuição para continuar a vender.</p>}
        </div>
      </section>
      {vendas && <Vendas lista={vendas} />}
      {dev > 0 && (
        <>
          <h2 className="nx-sec">Pagar agora</h2>
          <form onSubmit={pagar}>
            <div className="nx-seg"><button type="button" aria-pressed={modo === 'WALLET'} onClick={() => setModo('WALLET')}>Saldo da carteira{d.walletBalance != null ? ` (${mt(d.walletBalance)})` : ''}</button><button type="button" aria-pressed={modo === 'ZUMBOPAY'} onClick={() => setModo('ZUMBOPAY')}>M-Pesa / e-Mola</button></div>
            {modo === 'ZUMBOPAY' && <div className="fg"><label htmlFor="f-t">Número M-Pesa ou e-Mola</label><input id="f-t" inputMode="tel" value={tel} onChange={(e) => setTel(e.target.value)} placeholder="84xxxxxxx ou 86xxxxxxx" /></div>}
            <button className="btn btn-primary" type="submit" disabled={ocupado}>{ocupado ? 'A processar…' : `Pagar ${mt(dev)}`}</button>
          </form>
          <h2 className="nx-sec">Já pagou fora da aplicação?</h2>
          {d.paymentInfo?.number && <p className="u-caption">Transfira para {d.paymentInfo.name} <b>{d.paymentInfo.number}</b> e envie o comprovativo abaixo. Um administrador confirma.</p>}
          <form className="nx-filtros" onSubmit={comprovativo}><input value={ref} onChange={(e) => setRef(e.target.value)} placeholder="Referência da transação" aria-label="Referência da transação" /><button className="btn btn-outline" type="submit" disabled={ocupado}>Enviar comprovativo</button></form>
        </>
      )}
      {pag.length > 0 && <><h2 className="nx-sec">Pagamentos confirmados</h2>{pag.map((p) => <div key={p.id} className="nx-lin"><span>{dataLonga(p.createdAt)}<br /><small className="u-caption">{p.description || 'Pagamento de contribuição'}</small></span><b>{mt(p.amount)}</b></div>)}</>}
      {(d.transactions || []).length > 0 && <><h2 className="nx-sec">Movimentos da loja</h2>{d.transactions.map((t) => <div key={t.id} className="nx-lin"><span>{t.description || t.type}<br /><small className="u-caption">{dataLonga(t.createdAt)}</small></span><b>{mt(t.amount)}</b></div>)}</>}
    </>
  );
}
