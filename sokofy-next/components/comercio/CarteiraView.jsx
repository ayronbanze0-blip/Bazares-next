'use client';
import { useEffect, useState } from 'react';
import { request, descarregar } from '@/lib/api';
import { mt, timeAgo } from '@/lib/format';
import CarteiraAcoes from '@/components/financeiro/CarteiraAcoes';
import { TX } from '@/lib/dinheiro';

export const LinhaMovimento = ({ t }) => {
  const sinal = t.direction === 'IN' ? '+' : t.direction === 'OUT' ? '−' : '';
  return (
    <button type="button" className="cart-sum-row" onClick={() => window.dispatchEvent(new CustomEvent('sokofy:recibo', { detail: t.id }))} style={{ width: '100%', background: 'none', border: 0, color: 'inherit', font: 'inherit', textAlign: 'left', cursor: 'pointer' }} aria-label={`Ver recibo: ${t.description || TX[t.type] || t.type}`}>
      <span style={{ minWidth: 0, overflowWrap: 'anywhere' }}>{t.description || TX[t.type] || t.type}<br /><small className="u-caption">{timeAgo(t.createdAt)}{t.status === 'PENDENTE' ? ' · Retido' : ''}</small></span>
      <b style={{ color: t.direction === 'IN' ? '#0a8f4e' : undefined }}>{sinal}{mt(t.amount ?? t.value ?? 0)}</b>
    </button>
  );
};

// Carteira completa: saldo, movimentos com recibo, e todos os fluxos de dinheiro (components/financeiro).
// O servidor valida PIN, limites e saldo; cada operação leva idempotencyKey.
export default function CarteiraView() {
  const [sum, setSum] = useState(null), [mov, setMov] = useState(null), [dir, setDir] = useState(''), [erro, setErro] = useState(''), [v, setV] = useState(0), [csv, setCsv] = useState(false);
  useEffect(() => { request('GET', '/wallet/summary').then((r) => { setSum(r?.data || {}); setErro(''); }).catch((e) => setErro(e?.message || 'Não foi possível carregar a carteira.')); }, [v]);
  useEffect(() => { setMov(null); request('GET', '/wallet/me', { params: { limit: 30, direction: dir || undefined } }).then((r) => setMov(r?.data?.transactions || [])).catch(() => setMov([])); }, [dir, v]);
  useEffect(() => { const f = () => setV((x) => x + 1); window.addEventListener('sokofy:online', f); return () => window.removeEventListener('sokofy:online', f); }, []);
  const saldo = sum?.balance ?? sum?.available ?? sum?.wallet?.balance;
  async function extrato() { setCsv(true); try { await descarregar('/wallet/statement/export', { direction: dir || undefined }, `extrato-sokofy-${new Date().toISOString().slice(0, 10)}.csv`); } catch (e) { setErro(e?.message || 'Não foi possível descarregar.'); } setCsv(false); }
  return (
    <>
      {erro && <p className="alert a-err" role="alert">{erro}</p>}
      <div className="cart-summary" style={{ marginBottom: 14 }}>
        <div className="u-caption">Saldo disponível</div>
        <div className="nx-price">{saldo == null ? '—' : mt(saldo)}</div>
        {sum?.pendingWithdrawals > 0 && <div className="u-caption">Retido em levantamentos: {mt(sum.pendingWithdrawals)}</div>}
      </div>
      <CarteiraAcoes aoMudar={() => setV((x) => x + 1)} />
      <div className="nx-chips">{[['', 'Tudo'], ['IN', 'Entradas'], ['OUT', 'Saídas']].map(([k, l]) => <a key={k} href="#" aria-current={dir === k} onClick={(e) => { e.preventDefault(); setDir(k); }}>{l}</a>)}</div>
      {mov === null ? <div className="nx-empty" aria-busy="true">A carregar…</div> : !mov.length ? <div className="nx-empty"><h3>Sem movimentos</h3></div> : <div style={{ display: 'grid', gap: 6 }}>{mov.map((t) => <LinhaMovimento key={t.id} t={t} />)}</div>}
      <p style={{ marginTop: 14 }}><button type="button" className="btn btn-outline" onClick={extrato} disabled={csv}>{csv ? 'A preparar…' : 'Descarregar extrato (CSV)'}</button></p>
    </>
  );
}
