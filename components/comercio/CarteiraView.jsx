'use client';
import { useEffect, useState } from 'react';
import Link from 'next/link';
import { request, descarregar } from '@/lib/api';
import { mt, timeAgo, cld } from '@/lib/format';
import CarteiraAcoes from '@/components/financeiro/CarteiraAcoes';
import Cadeia from '@/components/descoberta/Cadeia';
import Folha from '@/components/financeiro/Folha';
import Icone from '@/components/Icone';
import { TX, TX_ESTADO, numero } from '@/lib/dinheiro';

// Porte de www/wallet.html (DOM .wx-* e .wl-*). CSS em app/carteira/vanilla.css.
const Seta = ({ d }) => <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{d === 'IN' ? <><line x1="12" y1="5" x2="12" y2="19" /><polyline points="19 12 12 19 5 12" /></> : <><line x1="12" y1="19" x2="12" y2="5" /><polyline points="5 12 12 5 19 12" /></>}</svg>;
const abrir = (k, inicial) => window.dispatchEvent(new CustomEvent('sokofy:carteira', { detail: { k, inicial } }));
const semUnidade = (v) => mt(v).replace(/\u00A0MT$/, '');
const dia = (d) => new Date(d).toDateString();
function nomeDia(iso) {
  const d = new Date(iso), ontem = new Date(); ontem.setDate(ontem.getDate() - 1);
  if (dia(d) === dia(new Date())) return 'Hoje';
  if (dia(d) === dia(ontem)) return 'Ontem';
  const t = d.toLocaleDateString('pt-MZ', { weekday: 'long', day: 'numeric', month: 'long', ...(d.getFullYear() !== new Date().getFullYear() && { year: 'numeric' }) });
  return t.charAt(0).toUpperCase() + t.slice(1);
}

export const LinhaMovimento = ({ t, oculto }) => {
  const dir = t.direction === 'IN' ? 'in' : t.direction === 'OUT' ? 'out' : 'neu';
  const nome = t.description || TX[t.type] || t.type;
  return (
    <button type="button" className="wl-row" onClick={() => window.dispatchEvent(new CustomEvent('sokofy:recibo', { detail: t.id }))} aria-label={`Ver recibo: ${nome}`}>
      <span className={`wl-ic ${dir}`}>{dir === 'neu' ? <Icone n="wallet" s={18} /> : <Seta d={t.direction} />}</span>
      <span className="wl-main"><b>{nome}</b><small>{timeAgo(t.createdAt)} · {TX[t.type] || t.type}{TX_ESTADO[t.status] ? ` · ${TX_ESTADO[t.status]}` : ''}</small></span>
      <span className={`wl-amt ${dir}`}>{oculto ? '••••' : <>{dir === 'out' ? '−' : dir === 'in' ? '+' : ''}{mt(Math.abs(Number(t.amount ?? t.value ?? 0)))}{t.balanceAfter != null && <small>{mt(t.balanceAfter)}</small>}</>}</span>
    </button>
  );
};

const Cab = ({ t, children }) => <div className="wx-h"><h2>{t}</h2>{children}</div>;
const Aviso = ({ cls = 'info', ic, t, sub, k }) => <button type="button" className={`wx-note ${cls}`} onClick={() => k && abrir(k)}><span className="wx-note-i"><Icone n={ic} s={18} /></span><span className="wx-note-t"><b>{t}</b><span>{sub}</span></span>{k && <span className="wx-chev"><Icone n="chevronRight" s={18} w={2} /></span>}</button>;

// O servidor valida PIN, limites e saldo; os fluxos de dinheiro continuam em components/financeiro.
export default function CarteiraView() {
  const [cadeia, setCadeia] = useState(false);
  const [sum, setSum] = useState(null), [recentes, setRecentes] = useState([]), [mov, setMov] = useState(null), [dir, setDir] = useState(''), [erro, setErro] = useState(''), [v, setV] = useState(0), [csv, setCsv] = useState(false);
  const [pessoas, setPessoas] = useState([]), [oculto, setOculto] = useState(false), [meta, setMeta] = useState(0), [editar, setEditar] = useState(null);
  useEffect(() => { try { setOculto(localStorage.getItem('bz_wl_hide') === '1'); setMeta(Number(localStorage.getItem('bz_wl_goal')) || 0); } catch {} }, []);
  useEffect(() => {
    request('GET', '/wallet/summary').then((r) => { setSum(r?.data || {}); setErro(''); }).catch((e) => setErro(e?.message || 'Não foi possível carregar a carteira.'));
    request('GET', '/wallet/me', { params: { limit: 60 } }).then((r) => setRecentes(r?.data?.transactions || [])).catch(() => {});
    request('GET', '/wallet/recipients/recent').then((r) => setPessoas((r?.data?.users || []).slice(0, 8))).catch(() => {});
  }, [v]);
  useEffect(() => {
    let vivo = true; setMov(null);
    request('GET', '/wallet/me', { params: { limit: 15, direction: dir || undefined } }).then((r) => vivo && setMov(r?.data?.transactions || [])).catch((e) => { if (vivo) { setMov([]); setErro(e?.message || 'Não foi possível carregar os movimentos.'); } });
    return () => { vivo = false; };
  }, [dir, v]);
  useEffect(() => { const f = () => setV((x) => x + 1); window.addEventListener('sokofy:online', f); return () => window.removeEventListener('sokofy:online', f); }, []);

  async function extrato() { setCsv(true); try { await descarregar('/wallet/statement/export', {}, `extrato-sokofy-${new Date().toISOString().slice(0, 10)}.csv`); } catch (e) { setErro(e?.message || 'Não foi possível descarregar.'); } setCsv(false); }
  const troca = () => { setOculto(!oculto); try { localStorage.setItem('bz_wl_hide', oculto ? '0' : '1'); } catch {} };
  const guardarMeta = (n) => { setMeta(n); setEditar(null); try { n ? localStorage.setItem('bz_wl_goal', String(n)) : localStorage.removeItem('bz_wl_goal'); } catch {} };
  const esconde = (x) => (oculto ? '••••' : x);

  const s = sum || {}, L = s.limits || {}, P = s.pending || {}, E = s.escrow || {};
  const saldo = s.available ?? s.balance;
  const entrou = Number(s.month?.in || 0), saiu = Number(s.month?.out || 0), retido = Number(s.held || 0) + Number(E.held || 0);
  const grupos = [];
  (mov || []).forEach((t) => { const k = dia(t.createdAt); const g = grupos[grupos.length - 1]; if (g?.k === k) g.l.push(t); else grupos.push({ k, l: [t] }); });
  const semana = [...Array(7)].map((_, i) => { const d = new Date(); d.setDate(d.getDate() - (6 - i)); return { d, in: 0, out: 0 }; });
  const validos = recentes.filter((t) => !['REJEITADA', 'REVERTIDA'].includes(t.status) && (t.direction === 'IN' || t.direction === 'OUT'));
  validos.forEach((t) => { const x = semana.find((a) => dia(a.d) === dia(t.createdAt)); if (x) x[t.direction === 'IN' ? 'in' : 'out'] += Math.abs(Number(t.amount) || 0); });
  const max = Math.max(1, ...semana.map((x) => Math.max(x.in, x.out)));
  const sIn = semana.reduce((a, x) => a + x.in, 0), sOut = semana.reduce((a, x) => a + x.out, 0);
  const limites = [['Levantar hoje', L.dailyWithdraw, L.withdrawRemainingToday], ['Enviar hoje', L.dailyTransfer ?? L.dailySend, L.transferRemainingToday]].filter(([, l, r]) => Number(l) > 0 && Number.isFinite(Number(r)));
  const pct = meta > 0 ? Math.min(100, Math.round((Number(s.balance || 0) / meta) * 100)) : 0;
  const avisos = [];
  if (s.pinLockedMinutes > 0) avisos.push(<Aviso key="bloq" cls="err" ic="lock" t="PIN bloqueado" sub={`Demasiadas tentativas falhadas. Tente daqui a ${s.pinLockedMinutes} min.`} />);
  else if (s.hasPin === false) avisos.push(<Aviso key="pin" cls="warn" ic="lock" t="Defina o PIN da carteira" sub="É necessário para levantar, enviar e pagar pedidos." k="pin" />);
  if (P.moneyRequestsToPay > 0) avisos.push(<Aviso key="ped" ic="users" t={`Pedidos de dinheiro para pagar: ${P.moneyRequestsToPay}`} sub="Toque para ver e pagar" k="pedidos" />);
  if (P.withdrawals > 0) avisos.push(<Aviso key="lev" ic="clock" t={`Levantamentos à espera: ${P.withdrawals} (${mt(P.withdrawalsAmount)})`} sub="Valor retido até ser pago" k="levantamentos" />);
  if (P.deposits > 0) avisos.push(<Aviso key="dep" ic="clock" t={`Depósitos a processar: ${P.deposits}`} sub="Ainda não creditado" k="depositos" />);

  return (
    <div className="wx">
      <h1 className="wx-sr">A minha Carteira</h1>
      {erro && <p className="alert a-err" role="alert">{erro}</p>}
      <section className="wx-card" aria-label="Saldo">
        <div className="wx-top">
          <span className="wx-brand"><i><Icone n="wallet" s={15} w={2} /></i>Carteira Sokofy</span>
          <span style={{ display: 'flex', alignItems: 'center', gap: 8 }}>{s.hasPin && <span className="wx-chip"><Icone n="lock" s={12} w={2.2} />Protegida</span>}<button type="button" className="wx-eye" onClick={troca} aria-pressed={oculto} aria-label="Mostrar ou esconder valores"><Icone n={oculto ? 'eyeOff' : 'eye'} s={20} /></button></span>
        </div>
        <span className="wx-label">Saldo disponível</span>
        <div className="wx-bal"><span className="wx-bal-n">{saldo == null ? (erro ? '—' : '…') : esconde(semUnidade(saldo))}</span><span className="wx-cur">MT</span></div>
        {Number(E.toRelease) > 0 && <div style={{ marginTop: 8, fontSize: 'var(--fs-sm)', color: 'rgba(255,255,255,.9)' }}><Icone n="clock" s={13} /> <b style={{ color: '#fff' }}>{esconde(mt(E.toRelease))}</b> a libertar nas suas vendas, quando o comprador der o código</div>}
        <div className="wx-flow">
          {entrou + saiu > 0 && <div className="wx-bar" role="img" aria-label="Entradas e saídas deste mês">{entrou > 0 && <i className="wx-b-in" style={{ flex: entrou }} />}{saiu > 0 && <i className="wx-b-out" style={{ flex: saiu }} />}</div>}
          <div className="wx-nums">{[['held', 'Retido', retido, ''], ['in', 'Entrou', entrou, '+'], ['out', 'Saiu', saiu, '−']].map(([c, l, n, sinal]) => <div key={c}><small><span className={`wx-dot ${c}`} />{l}</small><b>{sum ? esconde(`${n > 0 ? sinal : ''}${mt(n)}`) : '—'}</b></div>)}</div>
        </div>
      </section>
      <div className="wx-acts">{[['deposito', 'Carregar', <Icone key="i" n="plus" s={21} w={2.2} />], ['levantamento', 'Levantar', <Seta key="i" d="OUT" />], ['enviar', 'Enviar', <Icone key="i" n="send" s={21} w={2} />], ['pedir', 'Pedir', <Seta key="i" d="IN" />]].map(([k, l, ic], i) => <button type="button" key={k} className={`wx-act ${i ? '' : 'main'}`} onClick={() => abrir(k)}><span className="wx-act-i">{ic}</span>{l}</button>)}</div>
      {cadeia && <Cadeia inicio={{ t: 'movimentos', id: '', nome: 'Movimentos' }} fechar={() => setCadeia(false)} />}
      <CarteiraAcoes soRecibo aoMudar={() => setV((x) => x + 1)} />
      {avisos.length > 0 && <section><Cab t="Requer atenção" /><div className="wx-stack">{avisos}</div></section>}
      {pessoas.length > 0 && <section><Cab t="Enviar a" /><div className="wl-recents">{pessoas.map((u) => <button type="button" key={u.id} onClick={() => abrir('enviar', u)} aria-label={`Enviar dinheiro a ${u.name}`}>{u.avatarUrl ? <img src={cld(u.avatarUrl, 96)} alt="" width="48" height="48" style={{ borderRadius: '50%', objectFit: 'cover' }} /> : <span className="st-ic">{String(u.name || '?').charAt(0).toUpperCase()}</span>}<small>{String(u.name || '').split(' ')[0]}</small></button>)}</div></section>}
      <section>
        <Cab t="Movimentos"><button type="button" className="wx-link" onClick={() => setCadeia(true)}>Ver tudo</button></Cab>
        <div className="wx-seg" role="group" aria-label="Filtrar movimentos">{[['', 'Tudo'], ['IN', 'Entradas'], ['OUT', 'Saídas']].map(([k, l]) => <button type="button" key={k} className={dir === k ? 'on' : ''} aria-pressed={dir === k} onClick={() => setDir(k)}>{l}</button>)}</div>
        {mov === null ? <div className="wx-sk" style={{ height: 220 }} aria-busy="true" />
          : !mov.length ? <div className="wx-empty"><div className="wx-empty-i"><Icone n="wallet" s={24} /></div><p>{dir ? 'Sem movimentos neste filtro.' : 'Ainda não tem movimentos. Carregue a carteira para começar.'}</p>{!dir && <button type="button" className="btn btn-primary" onClick={() => abrir('deposito')}>+ Carregar carteira</button>}</div>
            : grupos.map((g) => <section className="wx-day" key={g.k + g.l[0].id}><h3>{nomeDia(g.l[0].createdAt)}</h3><div className="wx-box"><div className="wl-list">{g.l.map((t) => <LinhaMovimento key={t.id} t={t} oculto={oculto} />)}</div></div></section>)}
      </section>
      {(sIn > 0 || sOut > 0) && <section><Cab t="Últimos 7 dias" /><div className="wx-panel">
        <div className="wx-week">{semana.map((x, i) => <div key={i} className={`wx-wd ${i === 6 ? 'today' : ''}`}><div className="wx-wbars" title={nomeDia(x.d)}><i className="in" style={{ height: `${Math.max(3, Math.round((x.in / max) * 100))}%` }} /><i className="out" style={{ height: `${Math.max(3, Math.round((x.out / max) * 100))}%` }} /></div><span>{'DSTQQSS'[x.d.getDay()]}</span></div>)}</div>
        <div className="wx-kpis"><div><small>Entrou</small><b>{esconde(`+${mt(sIn)}`)}</b></div><div><small>Saiu</small><b>{esconde(`−${mt(sOut)}`)}</b></div></div>
      </div></section>}
      {limites.length > 0 && <section><Cab t="Limites de hoje" /><div className="wx-panel">{limites.map(([l, lim, resta]) => { const usado = Math.max(0, lim - resta), p = Math.min(100, Math.round((usado / lim) * 100)); return <div className="wx-lim-row" key={l}><div><span>{l}</span><span>{esconde(`${mt(usado)} de ${mt(lim)}`)}</span></div><div className={`wx-meter ${p >= 80 ? 'warn' : ''}`}><i style={{ width: `${p}%` }} /></div></div>; })}</div></section>}
      {sum && <section><Cab t="Meta de poupança" /><div className="wx-panel">
        <div className="wx-goal-h">{meta > 0 ? <b>{esconde(`${mt(s.balance || 0)} de ${mt(meta)}`)}</b> : <span>Defina um valor e acompanhe o saldo até lá.</span>}<button type="button" className="wx-sm" onClick={() => setEditar(meta ? String(meta) : '')}>{meta > 0 ? 'Editar' : 'Definir meta'}</button></div>
        {meta > 0 && <><div className="wx-meter"><i style={{ width: `${pct}%` }} /></div><div className="wx-mrow"><span>{pct >= 100 ? 'Meta atingida' : 'Em progresso'}</span><b>{pct}%</b></div></>}
      </div></section>}
      <section><Cab t="Mais" /><div className="wx-grid">
        {[['pedidos', 'users', 'Pedidos de dinheiro', 'Os que recebeu e os que fez'], ['depositos', 'wallet', 'Os meus depósitos', 'Estado de cada carregamento'], ['levantamentos', 'clock', 'Os meus levantamentos', 'Acompanhe e cancele pendentes'], ['pin', 'lock', s.hasPin ? 'Alterar PIN' : 'Definir PIN', 'Protege levantamentos e envios']].map(([k, ic, t, sub]) => <button type="button" key={k} className="wx-tile" onClick={() => abrir(k)}><span className="st-ic"><Icone n={ic} s={18} /></span><span style={{ minWidth: 0 }}><b>{t}</b><small>{sub}</small></span></button>)}
        <button type="button" className="wx-tile" onClick={extrato} disabled={csv}><span className="st-ic"><Icone n="clipboard" s={18} /></span><span style={{ minWidth: 0 }}><b>{csv ? 'A preparar…' : 'Exportar extracto (CSV)'}</b><small>Todos os movimentos</small></span></button>
      </div></section>
      {editar !== null && <Folha titulo="Meta de poupança" fechar={() => setEditar(null)}>
        <div className="fg"><label htmlFor="wg-amt">Valor da meta (MT)</label><input id="wg-amt" inputMode="numeric" placeholder="Ex.: 5000" value={editar} onChange={(e) => setEditar(e.target.value)} /></div>
        <button type="button" className="btn btn-primary btn-block u-mb-8" disabled={!(numero(editar) >= 1)} onClick={() => guardarMeta(Math.round(numero(editar)))}>Guardar meta</button>
        {meta > 0 && <button type="button" className="btn btn-ghost btn-block" onClick={() => guardarMeta(0)}>Remover meta</button>}
      </Folha>}
    </div>
  );
}
