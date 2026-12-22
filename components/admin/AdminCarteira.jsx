'use client';
import { useCallback, useEffect, useState } from 'react';
import { request } from '@/lib/api';
import { mt } from '@/lib/format';
import { dataLonga, nomeMetodo, DEP_ESTADO, LEV_ESTADO } from '@/lib/dinheiro';
import { perguntar } from '@/lib/camadas';

const ESTADOS = { deposits: ['PENDENTE', 'PROCESSANDO', 'APROVADO', 'REJEITADO', 'FALHADA', ''], withdrawals: ['PENDENTE', 'PAGO', 'REJEITADO', 'CANCELADO', ''] };
// ZumboPay: GET /wallet/admin/gateway/validate — avisa se faltam variáveis de ambiente (carregamentos e comissões por STK não funcionam).
function EstadoGateway() {
  const [g, setG] = useState(null);
  useEffect(() => { request('GET', '/wallet/admin/gateway/validate').then((r) => setG(r?.data || null)).catch(() => {}); }, []);
  if (!g) return null;
  return g.configured
    ? <p className="alert a-info" role="status">ZumboPay configurada e {g.ready ? 'pronta para uso.' : 'com configuração incompleta: verifique as carteiras no painel.'}</p>
    : <p className="alert a-err" role="alert">ZumboPay ainda não está configurada (variáveis de ambiente em falta). Carregamentos automáticos e comissões por STK não vão funcionar até isso ser feito.</p>;
}
const Erro = ({ t }) => (t ? <p className="alert a-err" role="alert">{t}</p> : null);

function Resumo() {
  const [o, setO] = useState(null), [erro, setErro] = useState(''), [rec, setRec] = useState(null), [uid, setUid] = useState(''), [msg, setMsg] = useState(''), [oc, setOc] = useState(false);
  useEffect(() => { request('GET', '/wallet/admin/overview').then((r) => setO(r?.data || {})).catch((e) => setErro(e?.message || 'Não foi possível carregar.')); }, []);
  async function reconciliar() { setOc(true); setErro(''); try { setRec((await request('GET', '/wallet/admin/ledger/reconcile', { params: { limit: 100 } }))?.data); } catch (e) { setErro(e?.message || 'Falhou.'); } setOc(false); }
  async function limparPin(ev) {
    ev.preventDefault(); if (!uid.trim()) return;
    if (!await perguntar('Remover o PIN deste utilizador? Ele será avisado e terá de definir um novo.')) return;
    setOc(true); setErro(''); setMsg('');
    try { await request('POST', '/wallet/admin/pin/clear', { body: { userId: uid.trim() } }); setMsg('PIN removido. O utilizador foi avisado.'); setUid(''); } catch (e) { setErro(e?.message || 'Falhou.'); }
    setOc(false);
  }
  if (!o) return <><Erro t={erro} />{!erro && <div className="nx-empty" aria-busy="true">A carregar…</div>}</>;
  const K = ({ l, v }) => <div className="nx-loja" style={{ display: 'block' }}><div className="u-caption">{l}</div><b style={{ fontSize: 18 }}>{v}</b></div>;
  return (
    <>
      <EstadoGateway />
      <Erro t={erro} />
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(160px,1fr))', gap: 8 }}>
        <K l="Saldo total nas carteiras" v={mt(o.totalBalance)} /><K l="Carteiras" v={o.wallets} />
        <K l="Depósitos por tratar" v={`${o.pendingDeposits?.count ?? 0} · ${mt(o.pendingDeposits?.amount)}`} /><K l="Levantamentos por pagar" v={`${o.pendingWithdrawals?.count ?? 0} · ${mt(o.pendingWithdrawals?.amount)}`} />
        <K l="Retido em levantamentos pendentes" v={mt(o.heldInWithdrawals)} />
      </div>
      <h2 className="nx-sec">Reconciliação do ledger</h2>
      <p className="u-caption">Confere se o saldo de cada carteira bate com a soma dos seus movimentos. Só leitura.</p>
      <button className="btn btn-outline" type="button" onClick={reconciliar} disabled={oc}>{oc ? 'A verificar…' : 'Verificar agora'}</button>
      {rec && (rec.summary?.mismatches === 0 || !rec.items?.length ? <p className="alert a-ok" role="status">Tudo certo: {rec.summary?.checked ?? 0} carteiras verificadas, sem diferenças.</p> : <><p className="alert a-err" role="alert">{rec.summary?.mismatches ?? rec.items.length} carteira(s) com diferença (de {rec.summary?.checked}).</p><pre style={{ fontSize: 12, whiteSpace: 'pre-wrap', overflowWrap: 'anywhere', background: 'var(--surf3,rgba(0,0,0,.05))', padding: 12, borderRadius: 12 }}>{JSON.stringify(rec.items.slice(0, 20), null, 2)}</pre></>)}
      <h2 className="nx-sec">PIN de um utilizador</h2>
      <form className="nx-filtros" onSubmit={limparPin}><input value={uid} onChange={(e) => setUid(e.target.value)} placeholder="ID do utilizador" aria-label="ID do utilizador" /><button className="btn btn-outline" type="submit" disabled={oc || !uid.trim()}>Remover PIN</button></form>
      {msg && <p className="alert a-ok" role="status">{msg}</p>}
    </>
  );
}

function Operacoes({ tipo }) {
  const dep = tipo === 'deposits';
  const [st, setSt] = useState('PENDENTE'), [pg, setPg] = useState(1), [l, setL] = useState(null), [meta, setMeta] = useState({}), [erro, setErro] = useState(''), [ocupado, setOcupado] = useState(''), [abrir, setAbrir] = useState(null), [texto, setTexto] = useState('');
  const ler = useCallback(async () => { try { const r = (await request('GET', `/wallet/admin/${tipo}`, { params: { page: pg, limit: 20, status: st || undefined } }))?.data; setL(r?.items || []); setMeta(r?.meta || {}); setErro(''); } catch (e) { setL([]); setErro(e?.message || 'Não foi possível carregar.'); } }, [tipo, pg, st]);
  useEffect(() => { setL(null); ler(); }, [ler]);
  async function agir(x, modo) {
    // Aprovar/pagar/rejeitar movem dinheiro: pedem confirmação explícita e não repetem enquanto decorre.
    if (ocupado) return;
    if (modo === 'reject' && !texto.trim()) return setErro('Indique o motivo da rejeição.');
    if (modo !== 'reject' && !await perguntar(dep ? `Aprovar e creditar ${mt(x.amount)} a ${x.user?.name || 'este utilizador'}?` : `Confirmar que ${mt(x.amount)} já foram enviados para ${x.destination}?`)) return;
    setOcupado(x.id); setErro('');
    try {
      const url = `/wallet/admin/${tipo}/${encodeURIComponent(x.id)}/${modo === 'reject' ? 'reject' : dep ? 'approve' : 'pay'}`;
      await request('POST', url, { body: modo === 'reject' ? { reason: texto.trim() } : dep ? {} : { notes: texto.trim() } });
      setAbrir(null); setTexto(''); await ler();
    } catch (e) { setErro(e?.message || 'Não foi possível concluir.'); }
    setOcupado('');
  }
  const mapa = dep ? DEP_ESTADO : LEV_ESTADO;
  return (
    <>
      <div className="nx-chips" role="list">{ESTADOS[tipo].map((s) => <a key={s} href="#" role="listitem" aria-current={st === s} onClick={(e) => { e.preventDefault(); setSt(s); setPg(1); }}>{s ? mapa[s] || s : 'Todos'}</a>)}</div>
      <Erro t={erro} />
      {l === null ? <div className="nx-empty" aria-busy="true">A carregar…</div> : !l.length ? <div className="nx-empty"><h3>Sem registos</h3></div> : l.map((x) => {
        const manual = dep && !x.msisdn, pode = x.status === 'PENDENTE' && (!dep || manual);
        return (
          <div key={x.id} className="nx-loja" style={{ display: 'block', marginBottom: 8 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', gap: 8 }}><b>{x.user?.name || '—'}{x.user?.phone ? ` · ${x.user.phone}` : ''}</b><b>{mt(x.amount)}</b></div>
            <div className="u-caption" style={{ overflowWrap: 'anywhere' }}>{dataLonga(x.createdAt)} · {mapa[x.status] || x.status} · {nomeMetodo(x.method)}{dep ? (manual ? ' · comprovativo' : ' · automático') : ` · enviar para ${x.destination}`}{x.reference ? ` · ref ${x.reference}` : ''}{x.proofUrl && <> · <a href={x.proofUrl} target="_blank" rel="noopener noreferrer">ver comprovativo</a></>}</div>
            {x.rejectReason && <div className="u-caption" style={{ color: 'var(--r-500,#c00)' }}>{x.rejectReason}</div>}
            {x.notes && <div className="u-caption">Nota: {x.notes}</div>}
            {pode && (abrir?.id === x.id ? (
              <div style={{ marginTop: 8, display: 'grid', gap: 6 }}>
                <input value={texto} onChange={(e) => setTexto(e.target.value)} placeholder={abrir.modo === 'reject' ? 'Motivo (o utilizador vê isto)' : 'Nota interna (ex.: ID da transação)'} aria-label="Motivo ou nota" />
                <div style={{ display: 'flex', gap: 8 }}><button className="btn btn-primary" disabled={!!ocupado} onClick={() => agir(x, abrir.modo)}>{abrir.modo === 'reject' ? 'Rejeitar' : 'Concluir'}</button><button className="btn btn-outline" onClick={() => { setAbrir(null); setTexto(''); }}>Voltar</button></div>
              </div>
            ) : <div style={{ display: 'flex', gap: 8, marginTop: 8 }}>
              {dep ? <button className="btn btn-primary" disabled={!!ocupado} onClick={() => agir(x, 'approve')}>Aprovar</button> : <button className="btn btn-primary" disabled={!!ocupado} onClick={() => { setAbrir({ id: x.id, modo: 'pay' }); setTexto(''); }}>Marcar como pago</button>}
              <button className="btn btn-outline" disabled={!!ocupado} onClick={() => { setAbrir({ id: x.id, modo: 'reject' }); setTexto(''); }}>Rejeitar</button></div>)}
          </div>
        );
      })}
      {(meta.pages || 1) > 1 && <p style={{ textAlign: 'center' }}><button className="btn btn-outline" disabled={pg <= 1} onClick={() => setPg(pg - 1)}>‹</button> Página {pg} de {meta.pages} <button className="btn btn-outline" disabled={pg >= meta.pages} onClick={() => setPg(pg + 1)}>›</button></p>}
    </>
  );
}

function Comissoes() {
  const [l, setL] = useState(null), [erro, setErro] = useState('');
  useEffect(() => { request('GET', '/wallet/admin/commission-payments', { params: { limit: 30 } }).then((r) => setL(r?.data?.payments || [])).catch((e) => { setL([]); setErro(e?.message || 'Não foi possível carregar.'); }); }, []);
  if (l === null) return <div className="nx-empty" aria-busy="true">A carregar…</div>;
  return <><Erro t={erro} />{!l.length ? <div className="nx-empty"><h3>Sem contribuições registadas</h3></div> : l.map((p) => <div key={p.id} className="nx-lin"><span><b>{p.seller?.name}</b><br /><small className="u-caption">{dataLonga(p.createdAt)} · {p.method === 'WALLET' ? 'Carteira' : p.method === 'ZUMBOPAY' ? 'ZumboPay' : 'Manual'} · {p.status}</small></span><b>{mt(p.amount)}</b></div>)}</>;
}

export default function AdminCarteira() {
  const [aba, setAba] = useState('resumo');
  const ABAS = [['resumo', 'Resumo'], ['deposits', 'Depósitos'], ['withdrawals', 'Levantamentos'], ['comissoes', 'Comissões']];
  return (
    <>
      <div className="nx-chips" role="tablist">{ABAS.map(([k, t]) => <a key={k} href="#" role="tab" aria-current={aba === k} onClick={(e) => { e.preventDefault(); setAba(k); }}>{t}</a>)}</div>
      {aba === 'resumo' ? <Resumo /> : aba === 'comissoes' ? <Comissoes /> : <Operacoes key={aba} tipo={aba} />}
    </>
  );
}
