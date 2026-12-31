'use client';
import CampoData from '@/components/ui/CampoData';
import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { request, descarregar } from '@/lib/api';
import Estatisticas from '@/components/ui/Estatisticas';
import { mt } from '@/lib/format';
import Icone from '@/components/Icone';
import CarteiraAcoes from '@/components/financeiro/CarteiraAcoes';
import { LinhaMovimento } from './CarteiraView';

const TIPOS = [['', 'Todos os tipos'], ['CREDITO_DEPOSITO', 'Depósito'], ['DEBITO_LEVANTAMENTO', 'Levantamento'], ['TRANSFERENCIA_ENVIADA', 'Enviado'], ['TRANSFERENCIA_RECEBIDA', 'Recebido'], ['ESTORNO', 'Valor devolvido'], ['DEBITO_COMISSAO', 'Comissão paga']];

// Histórico com "carregar mais"; cada linha abre o recibo.
export default function HistoricoCarteira() {
  const [dir, setDir] = useState('');
  const [lista, setLista] = useState(null);
  const [pag, setPag] = useState(1);
  const [pags, setPags] = useState(1);
  const [erro, setErro] = useState('');
  const [busy, setBusy] = useState(false);
  const [f, setF] = useState({ q: '', type: '', from: '', to: '' });
  const [per, setPer] = useState('');
  const [total, setTotal] = useState(0);
  const [q, setQ] = useState('');
  useEffect(() => { const t = setTimeout(() => setF((o) => (o.q === q.trim() ? o : { ...o, q: q.trim() })), 400); return () => clearTimeout(t); }, [q]);
  const periodo = (k) => {
    if (per === k) { setPer(''); setF((o) => ({ ...o, from: '', to: '' })); return; }
    const hoje = new Date(), de = new Date(hoje);
    if (k === '7d') de.setDate(de.getDate() - 6); else if (k === '30d') de.setDate(de.getDate() - 29); else if (k === 'mes') de.setDate(1);
    const iso = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
    setPer(k); setF((o) => ({ ...o, from: iso(de), to: iso(hoje) }));
  };
  const [aExportar, setAExportar] = useState(false);
  const exportar = async () => {
    setAExportar(true); setErro('');
    try { await descarregar('/wallet/statement/export', { direction: dir || undefined, q: f.q || undefined, type: f.type || undefined, from: f.from || undefined, to: f.to || undefined }, 'extrato-sokofy.csv'); }
    catch (e) { setErro(e?.message || 'Não foi possível exportar.'); }
    setAExportar(false);
  };
  const porTipo = Object.entries((lista || []).reduce((m, t) => ({ ...m, [t.type]: (m[t.type] || 0) + Math.abs(Number(t.amount) || 0) }), {}));
  const limpar = () => { setDir(''); setPer(''); setQ(''); setF({ q: '', type: '', from: '', to: '' }); };

  const carregar = useCallback(async (page, reset) => {
    setBusy(true); setErro('');
    try {
      const r = await request('GET', '/wallet/me', { params: { page, limit: 30, direction: dir || undefined, q: f.q || undefined, type: f.type || undefined, from: f.from || undefined, to: f.to || undefined } });
      setTotal(r?.data?.meta?.total || 0);
      const t = r?.data?.transactions || [];
      setLista((o) => (reset || !o ? t : [...o, ...t]));
      setPag(page); setPags(r?.data?.meta?.pages || 1);
    } catch (e) { setErro(e?.message || 'Não foi possível carregar os movimentos.'); setLista((o) => o || []); }
    setBusy(false);
  }, [dir, f]);
  useEffect(() => { setLista(null); carregar(1, true); }, [carregar]);

  return (
    <>
      <div className="hm-head hm-head--row"><div className="hm-head-main"><h1>Histórico da carteira</h1><p>Todos os movimentos, com filtros.</p></div><div className="hm-head-act"><Link href="/carteira" className="wl-link"><Icone n="undo" s={14} /> Voltar à carteira</Link></div></div>
      <CarteiraAcoes soRecibo />
      <div className="wl-chips">{[['', 'Tudo'], ['IN', 'Entradas'], ['OUT', 'Saídas']].map(([k, l]) => <button key={k} type="button" className={`wl-chip${dir === k ? ' on' : ''}`} onClick={() => setDir(k)}>{l}</button>)}</div>
      <div className="wl-chips" role="group" aria-label="Período">{[['hoje', 'Hoje'], ['7d', '7 dias'], ['30d', '30 dias'], ['mes', 'Este mês']].map(([k, l]) => <button key={k} type="button" className={`wl-chip${per === k ? ' on' : ''}`} aria-pressed={per === k} onClick={() => periodo(k)}>{l}</button>)}</div>
      <div className="wl-filters">
        <div className="fg wl-span"><input type="search" placeholder="Pesquisar na descrição" aria-label="Pesquisar na descrição" value={q} onChange={(e) => setQ(e.target.value)} /></div>
        <div className="fg wl-span"><select aria-label="Tipo" value={f.type} onChange={(e) => setF((o) => ({ ...o, type: e.target.value }))}>{TIPOS.map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select></div>
        {[['from', 'De'], ['to', 'Até']].map(([k, l]) => <div key={k} className="fg"><label htmlFor={`f-${k}`}>{l}</label><CampoData id={`f-${k}`} value={f[k]} onChange={(v) => { setPer(''); setF((o) => ({ ...o, [k]: v })); }} /></div>)}
      </div>
      <div className="wl-toolbar"><span className="wl-sub">{total ? `${total} movimento${total > 1 ? 's' : ''}` : ''}</span><span><button type="button" className="wl-link" onClick={limpar}>Limpar filtros</button></span></div>
      {porTipo.length > 0 && <><p className="u-caption">Totais dos {lista.length} movimentos carregados</p><Estatisticas itens={porTipo.map(([k, v]) => [TIPOS.find(([x]) => x === k)?.[1] || k, mt(v)])} />
        <button type="button" className="btn btn-ghost btn-sm" disabled={aExportar} onClick={exportar}>{aExportar ? 'A exportar…' : 'Exportar extrato (com os filtros)'}</button></>}
      {erro && <p className="alert a-err" role="alert">{erro}</p>}
      {lista === null ? <div className="empty" aria-busy="true">A carregar…</div> : !lista.length ? <div className="empty"><h3>Sem movimentos</h3></div> : (
        <div className="card" style={{ padding: '4px 14px' }}>
          {lista.map((t) => <LinhaMovimento key={t.id} t={t} />)}
        </div>
      )}
      {lista?.length > 0 && pag < pags && <p style={{ textAlign: 'center', marginTop: 14 }}><button className="btn btn-outline" disabled={busy} onClick={() => carregar(pag + 1, false)}>{busy ? 'A carregar…' : 'Carregar mais'}</button></p>}
    </>
  );
}
