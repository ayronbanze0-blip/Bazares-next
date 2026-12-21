'use client';
import { useEffect, useRef, useState } from 'react';
import { request } from '@/lib/api';
import { mt } from '@/lib/format';
import { uuid, digitos, metodoDe, dataLonga } from '@/lib/dinheiro';
import { CampoPin } from './Folha';
import { perguntar } from '@/lib/camadas';

const Erro = ({ t }) => (t ? <p className="alert a-err" role="alert">{t}</p> : null);

// Contribuição (comissão) do vendedor: ver o que deve, pagar com a carteira ou por STK push, ou enviar comprovativo manual.
export default function FinancasVendedor() {
  const [d, setD] = useState(null), [pag, setPag] = useState([]), [erro, setErro] = useState(''), [msg, setMsg] = useState(''), [ocupado, setOcupado] = useState(false);
  const [modo, setModo] = useState('WALLET'), [tel, setTel] = useState(''), [ref, setRef] = useState('');
  const vivo = useRef(true);
  const ler = () => Promise.all([request('GET', '/finance/me', { params: { limit: 20 } }), request('GET', '/finance/payments', { params: { limit: 10 } })]).then(([a, b]) => { setD(a?.data || {}); setPag(b?.data?.payments || []); }).catch((e) => { setD((o) => o || {}); setErro(e?.message || 'Não foi possível carregar as finanças.'); });
  useEffect(() => { vivo.current = true; ler(); return () => { vivo.current = false; }; }, []);
  async function correr(fn) { if (ocupado) return; setOcupado(true); setErro(''); setMsg(''); try { await fn(); await ler(); } catch (e) { setErro(e?.message || 'Não foi possível concluir.'); } setOcupado(false); }
  if (!d) return <div className="nx-empty" aria-busy="true">A carregar…</div>;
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
      <div className="cart-summary">
        <div className="u-caption">Contribuição pendente</div><div className="nx-price">{mt(dev)}</div>
        <div className="u-caption">Taxa {b.feeRate ?? '—'}% · vendas {mt(b.totalSales)} · já pago {mt(b.paidFees)}</div>
        {d.feeLimitReached && <p className="alert a-err">Atingiu o limite de {mt(d.feeLimit)}. Pague a contribuição para continuar a vender.</p>}
      </div>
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
