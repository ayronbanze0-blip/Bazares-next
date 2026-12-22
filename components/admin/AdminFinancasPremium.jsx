'use client';
import { useCallback, useEffect, useState } from 'react';
import { request } from '@/lib/api';
import { mt } from '@/lib/format';
import { dataLonga } from '@/lib/dinheiro';
import { perguntar } from '@/lib/camadas';

const Erro = ({ t }) => (t ? <p className="alert a-err" role="alert">{t}</p> : null);
function useAcao() {
  const [ocupado, setOcupado] = useState(''), [erro, setErro] = useState(''), [msg, setMsg] = useState('');
  const correr = async (id, fn) => { if (ocupado) return; setOcupado(id); setErro(''); setMsg(''); try { const m = await fn(); if (m) setMsg(m); } catch (e) { setErro(e?.message || 'Não foi possível concluir.'); } setOcupado(''); };
  return { ocupado, erro, msg, correr, setErro };
}

// ── Finanças da plataforma ──
export function AdminFinancas() {
  const [o, setO] = useState(null), [tx, setTx] = useState([]), [taxa, setTaxa] = useState({}), [ajuste, setAjuste] = useState({}), [motivo, setMotivo] = useState({}), a = useAcao();
  const ler = useCallback(async () => { try { const [r, t] = await Promise.all([request('GET', '/finance/admin/overview'), request('GET', '/finance/admin/transactions', { params: { limit: 20 } })]); setO(r?.data || {}); setTx(t?.data?.transactions || []); } catch (e) { setO((x) => x || {}); a.setErro(e?.message || 'Não foi possível carregar.'); } // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  useEffect(() => { ler(); }, [ler]);
  if (!o) return <div className="nx-empty" aria-busy="true">A carregar…</div>;
  const confirmar = async (b) => { if (!await perguntar(`Confirmar que ${b.name} pagou ${mt(b.pendingFees)}? O contador de contribuição será reiniciado.`)) return; a.correr('c' + b.id, async () => { const r = await request('POST', `/finance/admin/${encodeURIComponent(b.id)}/confirm-payment`, { body: {} }); await ler(); return r?.message; }); };
  const definirTaxa = async (b) => { const v = parseFloat(String(taxa[b.id] ?? '').replace(',', '.')); if (!Number.isFinite(v)) return a.setErro('Indique a taxa em %.'); if (!await perguntar(`Definir a taxa de ${b.name} para ${v}%?`)) return; a.correr('t' + b.id, async () => { const r = await request('PATCH', `/finance/admin/${encodeURIComponent(b.id)}/fee-rate`, { body: { feeRate: v } }); setTaxa((x) => ({ ...x, [b.id]: '' })); await ler(); return r?.message; }); };
  // PATCH /finance/admin/:bazarId/adjust-fee { newPendingFee, reason }: corrige o valor pendente (só ADMIN, com confirmação).
  const ajustar = async (b) => { const v = parseFloat(String(ajuste[b.id] ?? '').replace(',', '.')); if (!Number.isFinite(v) || v < 0) return a.setErro('Indique o novo valor pendente em MT (0 ou mais).'); if (!await perguntar(`Ajustar a contribuição pendente de ${b.name} de ${mt(b.pendingFees)} para ${mt(v)}?`)) return; a.correr('j' + b.id, async () => { const r = await request('PATCH', `/finance/admin/${encodeURIComponent(b.id)}/adjust-fee`, { body: { newPendingFee: v, ...((motivo[b.id] || '').trim() && { reason: motivo[b.id].trim() }) } }); setAjuste((x) => ({ ...x, [b.id]: '' })); setMotivo((x) => ({ ...x, [b.id]: '' })); await ler(); return r?.message || 'Contribuição ajustada.'; }); };
  const K = ({ l, v }) => <div className="nx-loja" style={{ display: 'block' }}><div className="u-caption">{l}</div><b style={{ fontSize: 18 }}>{v}</b></div>;
  return (
    <>
      <Erro t={a.erro} />{a.msg && <p className="alert a-ok" role="status">{a.msg}</p>}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(160px,1fr))', gap: 8 }}><K l="Vendas entregues" v={mt(o.totalSales)} /><K l="Contribuições geradas" v={mt(o.totalFeesGenerated)} /><K l="Pagas" v={mt(o.totalPaid)} /><K l="Por pagar" v={mt(o.totalPending)} /><K l="Carteira da plataforma" v={mt(o.adminWalletBalance)} /></div>
      <h2 className="nx-sec">Lojas</h2>
      {(o.bazars || []).map((b) => (
        <div key={b.id} className="nx-loja" style={{ display: 'block', marginBottom: 8 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', gap: 8 }}><b>{b.name}</b><b style={{ color: b.limitReached ? 'var(--r-500,#c00)' : undefined }}>{mt(b.pendingFees)}</b></div>
          <div className="u-caption">{b.sellerName} · {b.sellerEmail} · vendas {mt(b.totalSales)} · pago {mt(b.paidFees)} · taxa {b.feeRate}%{b.limitReached ? ' · limite atingido' : ''}</div>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, marginTop: 8 }}>
            {b.pendingFees > 0 && <button className="btn btn-primary" disabled={!!a.ocupado} onClick={() => confirmar(b)}>Confirmar pagamento</button>}
            <input inputMode="decimal" style={{ width: 90 }} value={taxa[b.id] ?? ''} onChange={(e) => setTaxa((x) => ({ ...x, [b.id]: e.target.value }))} placeholder="Taxa %" aria-label={`Nova taxa de ${b.name}`} /><button className="btn btn-outline" disabled={!!a.ocupado} onClick={() => definirTaxa(b)}>Definir taxa</button>
            <input inputMode="decimal" style={{ width: 110 }} value={ajuste[b.id] ?? ''} onChange={(e) => setAjuste((x) => ({ ...x, [b.id]: e.target.value }))} placeholder="Pendente MT" aria-label={`Novo valor pendente de ${b.name}`} /><input style={{ width: 130 }} maxLength={200} value={motivo[b.id] ?? ''} onChange={(e) => setMotivo((x) => ({ ...x, [b.id]: e.target.value }))} placeholder="Motivo (opcional)" aria-label={`Motivo do ajuste de ${b.name}`} /><button className="btn btn-outline" disabled={!!a.ocupado} onClick={() => ajustar(b)}>Ajustar pendente</button>
          </div>
        </div>
      ))}
      {tx.length > 0 && <><h2 className="nx-sec">Últimas transações</h2>{tx.map((t) => <div key={t.id} className="nx-lin"><span>{t.description || t.type}<br /><small className="u-caption">{dataLonga(t.createdAt)}</small></span><b>{mt(t.amount)}</b></div>)}</>}
    </>
  );
}

// ── Premium (admin): subscrições, conceder/revogar, códigos ──
export function AdminPremium() {
  const [subs, setSubs] = useState(null), [codes, setCodes] = useState([]), [uid, setUid] = useState(''), [qtd, setQtd] = useState('1'), [meses, setMeses] = useState('1'), [novos, setNovos] = useState([]), a = useAcao();
  const ler = useCallback(async () => { try { const [s, c] = await Promise.all([request('GET', '/premium/admin/subscriptions', { params: { limit: 30 } }), request('GET', '/premium/admin/codes', { params: { limit: 30 } })]); setSubs(s?.data?.subscriptions || []); setCodes(c?.data?.codes || []); } catch (e) { setSubs((x) => x || []); a.setErro(e?.message || 'Não foi possível carregar.'); } // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  useEffect(() => { ler(); }, [ler]);
  const conceder = async (modo) => { if (!uid.trim()) return a.setErro('Indique o ID do utilizador.'); if (!await perguntar(modo === 'grant' ? 'Conceder Premium a este utilizador?' : 'Revogar o Premium deste utilizador?')) return; a.correr(modo, async () => { const r = await request('POST', `/premium/admin/${encodeURIComponent(uid.trim())}/${modo}`, { body: {} }); setUid(''); await ler(); return r?.message; }); };
  const gerar = (ev) => { ev.preventDefault(); const n = parseInt(qtd, 10), m = parseInt(meses, 10); if (!(n >= 1 && n <= 100) || !(m >= 1 && m <= 24)) return a.setErro('Quantidade 1–100 e meses 1–24.'); a.correr('gerar', async () => { const r = await request('POST', '/premium/admin/codes', { body: { quantity: n, months: m } }); setNovos(r?.data?.codes || []); await ler(); return r?.message; }); };
  const revogarCodigo = async (c) => { if (!await perguntar(`Revogar o código ${c.code}?`)) return; a.correr('r' + c.id, async () => { const r = await request('POST', `/premium/admin/codes/${encodeURIComponent(c.id)}/revoke`, { body: {} }); await ler(); return r?.message; }); };
  if (!subs) return <div className="nx-empty" aria-busy="true">A carregar…</div>;
  return (
    <>
      <Erro t={a.erro} />{a.msg && <p className="alert a-ok" role="status">{a.msg}</p>}
      <h2 className="nx-sec">Conceder ou revogar</h2>
      <div className="nx-filtros"><input value={uid} onChange={(e) => setUid(e.target.value)} placeholder="ID do utilizador" aria-label="ID do utilizador" /><button className="btn btn-primary" disabled={!!a.ocupado} onClick={() => conceder('grant')}>Conceder</button><button className="btn btn-outline" disabled={!!a.ocupado} onClick={() => conceder('revoke')}>Revogar</button></div>
      <h2 className="nx-sec">Gerar códigos</h2>
      <form className="nx-filtros" onSubmit={gerar}><input inputMode="numeric" value={qtd} onChange={(e) => setQtd(e.target.value)} aria-label="Quantidade" placeholder="Quantidade" /><input inputMode="numeric" value={meses} onChange={(e) => setMeses(e.target.value)} aria-label="Meses" placeholder="Meses" /><button className="btn btn-primary" type="submit" disabled={!!a.ocupado}>Gerar</button></form>
      {novos.length > 0 && <pre className="nx-fee" style={{ whiteSpace: 'pre-wrap', userSelect: 'all' }}>{novos.join('\n')}</pre>}
      {codes.length > 0 && <><h2 className="nx-sec">Códigos</h2>{codes.map((c) => <div key={c.id} className="nx-lin"><span><b>{c.code}</b><br /><small className="u-caption">{c.months} mês(es) · {c.redeemedAt || c.redeemedById ? 'usado' : c.revokedAt ? 'revogado' : 'disponível'}</small></span>{!c.redeemedAt && !c.redeemedById && !c.revokedAt && <button className="btn btn-outline" disabled={!!a.ocupado} onClick={() => revogarCodigo(c)}>Revogar</button>}</div>)}</>}
      <h2 className="nx-sec">Subscrições</h2>
      {!subs.length ? <div className="nx-empty"><h3>Sem subscrições</h3></div> : subs.map((s) => <div key={s.id} className="nx-lin"><span><b>{s.user?.name || '—'}</b><br /><small className="u-caption">{s.user?.email} · {dataLonga(s.createdAt)} · {s.status}</small></span><b>{mt(s.amount)}</b></div>)}
    </>
  );
}
