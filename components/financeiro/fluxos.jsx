'use client';
import { useEffect, useRef, useState } from 'react';
import { request } from '@/lib/api';
import { useSession } from '@/lib/session';
import { mt } from '@/lib/format';
import { uuid, digitos, numero, metodoDe, nomeMetodo, dataLonga, TX, TX_ESTADO, DEP_ESTADO, LEV_ESTADO } from '@/lib/dinheiro';
import { Resultado, CampoPin } from './Folha';
import Mente from '@/lib/mente';
import { perguntar } from '@/lib/camadas';

// Regras comuns:
//  • idempotencyKey nova a cada "tentativa": só muda quando o utilizador altera os dados. Repetir o mesmo envio (duplo toque, rede
//    instável) reutiliza a chave e o servidor não duplica o movimento.
//  • botão bloqueado enquanto o pedido está a decorrer; erro do servidor mostrado tal e qual.
function useEnvio() {
  const chave = useRef(uuid());
  const [ocupado, setOcupado] = useState(false);
  const [erro, setErro] = useState('');
  const novaChave = () => { chave.current = uuid(); };
  async function correr(fn) {
    if (ocupado) return; setOcupado(true); setErro('');
    try { return await fn(chave.current); } catch (e) { setErro(e?.message || 'Não foi possível concluir.'); } finally { setOcupado(false); }
  }
  return { chave, novaChave, ocupado, erro, setErro, correr };
}
const Erro = ({ t }) => (t ? <p className="alert a-err" role="alert">{t}</p> : null);
const useResumo = (forcar = 0) => {
  const [s, setS] = useState(null); const [e, setE] = useState('');
  useEffect(() => { request('GET', '/wallet/summary').then((r) => { const d = r?.data; if (!d || !d.limits) throw { message: 'Resposta inesperada do servidor. Tente outra vez.' }; setS(d); }).catch((x) => setE(x?.message || 'Não foi possível carregar a carteira.')); }, [forcar]);
  return [s, e];
};
const exigePin = (s) => (!s.hasPin ? 'Defina primeiro o PIN da carteira.' : s.pinLockedMinutes > 0 ? `PIN bloqueado. Tente de novo daqui a ${s.pinLockedMinutes} min.` : '');
const Carregando = ({ erro }) => (erro ? <Erro t={erro} /> : <div className="nx-empty" aria-busy="true">A carregar…</div>);

// ── PIN ──
export function FluxoPin({ fechar, aoMudar, reposicao }) {
  const [s, e0] = useResumo();
  const [modo, setModo] = useState(reposicao ? 'repor' : 'definir');
  const [atual, setAtual] = useState(''), [novo, setNovo] = useState(''), [novo2, setNovo2] = useState(''), [pass, setPass] = useState('');
  const [ok, setOk] = useState(false);
  const env = useEnvio();
  if (!s) return <Carregando erro={e0} />;
  if (ok) return <Resultado ok titulo="PIN guardado" texto="Já pode levantar e enviar dinheiro." fechar={fechar} />;
  const tem = s.hasPin;
  async function guardar(ev) {
    ev.preventDefault();
    if (!/^\d{4,6}$/.test(novo)) return env.setErro('O PIN tem de ter 4 a 6 dígitos.');
    if (novo !== novo2) return env.setErro('Os PINs não coincidem.');
    await env.correr(async () => {
      if (modo === 'repor') await request('POST', '/wallet/pin/reset', { body: { password: pass, pin: novo } });
      else await request('POST', '/wallet/pin', { body: { pin: novo, ...(tem ? { currentPin: atual } : {}) } });
      setOk(true); aoMudar?.();
    });
  }
  return (
    <form onSubmit={guardar}>
      {tem && <div className="nx-seg"><button type="button" aria-pressed={modo === 'definir'} onClick={() => setModo('definir')}>Mudar PIN</button><button type="button" aria-pressed={modo === 'repor'} onClick={() => setModo('repor')}>Esqueci o PIN</button></div>}
      {modo === 'repor' ? <div className="fg"><label htmlFor="p-pass">Palavra-passe da conta</label><input id="p-pass" type="password" autoComplete="current-password" value={pass} onChange={(e) => setPass(e.target.value)} /></div>
        : tem && <CampoPin id="p-atual" label="PIN atual" valor={atual} mudar={setAtual} />}
      <CampoPin id="p-novo" label={tem ? 'Novo PIN (4 a 6 dígitos)' : 'Escolha um PIN (4 a 6 dígitos)'} valor={novo} mudar={setNovo} />
      <CampoPin id="p-novo2" label="Repita o PIN" valor={novo2} mudar={setNovo2} />
      <Erro t={env.erro} />
      <button className="btn btn-primary" type="submit" disabled={env.ocupado} style={{ width: '100%' }}>{env.ocupado ? 'A guardar…' : 'Guardar PIN'}</button>
    </form>
  );
}

// ── Depósito ──
export function FluxoDeposito({ fechar, aoMudar }) {
  const { user } = useSession();
  const [s, e0] = useResumo();
  const [aba, setAba] = useState(null);
  const [valor, setValor] = useState(''), [tel, setTel] = useState(digitos(user?.phone).slice(-9)), [met, setMet] = useState('MPESA'), [ref, setRef] = useState('');
  const [espera, setEspera] = useState(null), [fim, setFim] = useState(null);
  const env = useEnvio();
  const nums = { MPESA: process.env.NEXT_PUBLIC_DEPOSIT_MPESA || '', EMOLA: process.env.NEXT_PUBLIC_DEPOSIT_EMOLA || '' };
  useEffect(() => { if (s && aba === null) setAba(s.gatewayAvailable ? 'stk' : 'man'); }, [s, aba]);
  if (!s) return <Carregando erro={e0} />;
  if (fim) return <Resultado ok={fim.ok} titulo={fim.titulo} texto={fim.texto} fechar={fechar} />;
  if (espera) return <EsperaStk dep={espera} fim={(f) => { setFim(f); aoMudar?.(); }} />;
  const L = s.limits;
  const muda = (set) => (e) => { set(e.target.value); env.novaChave(); };
  async function stk(ev) {
    ev.preventDefault();
    const amount = numero(valor); if (!(amount > 0)) return env.setErro('Indique o valor.');
    if (!metodoDe(tel)) return env.setErro('Use um número M-Pesa (84/85) ou e-Mola (86/87).');
    await env.correr(async (k) => { const r = (await request('POST', '/wallet/deposit/stk', { body: { amount, msisdn: digitos(tel), idempotencyKey: k } }))?.data; setEspera(r.deposit); });
  }
  async function manual(ev) {
    ev.preventDefault();
    const amount = numero(valor); if (!(amount > 0)) return env.setErro('Indique o valor.');
    if (!ref.trim()) return env.setErro('Indique o ID da transação.');
    await env.correr(async (k) => { await request('POST', '/wallet/deposit/manual', { body: { amount, method: met, reference: ref.trim(), idempotencyKey: k } }); setFim({ ok: true, titulo: 'Enviado para aprovação', texto: 'Vamos confirmar a transferência e creditar o saldo. Recebe uma notificação quando estiver pronto.' }); aoMudar?.(); });
  }
  return (
    <>
      <p className="u-caption">Mín. {mt(L.minDeposit)} · máx. {mt(L.maxDeposit)} por operação</p>
      <div className="nx-seg">{s.gatewayAvailable && <button type="button" aria-pressed={aba === 'stk'} onClick={() => setAba('stk')}>Automático</button>}<button type="button" aria-pressed={aba === 'man'} onClick={() => setAba('man')}>Com comprovativo</button></div>
      {aba === 'stk' ? (
        <form onSubmit={stk}>
          <div className="fg"><label htmlFor="d-v">Valor (MT)</label><input id="d-v" inputMode="decimal" value={valor} onChange={muda(setValor)} placeholder="0" /></div>
          <div className="fg"><label htmlFor="d-t">Número M-Pesa ou e-Mola</label><input id="d-t" inputMode="tel" value={tel} onChange={muda(setTel)} placeholder="84xxxxxxx ou 86xxxxxxx" /><small className="u-caption">{metodoDe(tel) ? `Número ${nomeMetodo(metodoDe(tel))}` : ''}</small></div>
          <Erro t={env.erro} />
          <button className="btn btn-primary" type="submit" disabled={env.ocupado} style={{ width: '100%' }}>{env.ocupado ? 'A enviar…' : 'Enviar pedido ao telemóvel'}</button>
          <p className="u-caption" style={{ textAlign: 'center' }}>Vai receber um pedido no telemóvel. Introduza o PIN do M-Pesa/e-Mola para confirmar.</p>
        </form>
      ) : (
        <form onSubmit={manual}>
          <p className="u-caption">{nums.MPESA || nums.EMOLA ? <>Transfira o valor para {nums.MPESA && <>M-Pesa <b>{nums.MPESA}</b></>}{nums.MPESA && nums.EMOLA && ' ou '}{nums.EMOLA && <>e-Mola <b>{nums.EMOLA}</b></>} e indique abaixo o ID da transação.</> : 'Faça a transferência para a conta Sokofy indicada pelo suporte e indique abaixo o ID da transação.'} Um administrador confirma e o saldo é creditado.</p>
          <div className="fg"><label htmlFor="m-v">Valor (MT)</label><input id="m-v" inputMode="decimal" value={valor} onChange={muda(setValor)} placeholder="0" /></div>
          <div className="fg"><label htmlFor="m-m">Pagou por</label><select id="m-m" value={met} onChange={muda(setMet)}><option value="MPESA">M-Pesa</option><option value="EMOLA">e-Mola</option></select></div>
          <div className="fg"><label htmlFor="m-r">ID da transação</label><input id="m-r" value={ref} onChange={muda(setRef)} placeholder="Ex.: CI12AB34CD" autoCapitalize="characters" /></div>
          <Erro t={env.erro} />
          <button className="btn btn-primary" type="submit" disabled={env.ocupado} style={{ width: '100%' }}>{env.ocupado ? 'A enviar…' : 'Enviar para aprovação'}</button>
        </form>
      )}
    </>
  );
}

// Espera do STK push: sonda o estado de 4 em 4 s até concluir, falhar ou passar 7 min.
function EsperaStk({ dep, fim }) {
  const [cancel, setCancel] = useState(false), [erro, setErro] = useState('');
  const vivo = useRef(true);
  useEffect(() => {
    vivo.current = true; const t0 = Date.now();
    (async () => {
      while (vivo.current && Date.now() - t0 < 7 * 60 * 1000) {
        await new Promise((r) => setTimeout(r, 4000)); if (!vivo.current) return;
        let d; try { d = (await request('GET', `/wallet/deposit/${encodeURIComponent(dep.id)}`))?.data?.deposit; } catch { continue; }
        if (!d || d.status === 'PROCESSANDO' || d.status === 'PENDENTE') continue;
        vivo.current = false;
        return fim(d.status === 'APROVADO' ? { ok: true, titulo: 'Saldo carregado', texto: `${mt(d.amount)} já estão na sua carteira.` } : { ok: false, titulo: 'Carregamento não concluído', texto: d.rejectReason || 'O pagamento não foi confirmado.' });
      }
      if (vivo.current) fim({ ok: false, titulo: 'Sem confirmação', texto: 'Não recebemos a confirmação do operador. Se já pagou, o saldo entra automaticamente assim que chegar.' });
    })();
    return () => { vivo.current = false; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  async function cancelar() {
    setCancel(true); setErro('');
    try { await request('POST', `/wallet/deposit/${encodeURIComponent(dep.id)}/cancel`); vivo.current = false; fim({ ok: false, titulo: 'Pedido cancelado', texto: 'Não foi cobrado nada.' }); }
    catch (e) { setErro(e?.message || 'Não foi possível cancelar.'); setCancel(false); }
  }
  return (
    <div style={{ textAlign: 'center' }} role="status" aria-live="polite">
      <div className="nx-sk" style={{ width: 40, height: 40, borderRadius: 20, margin: '8px auto' }} aria-hidden="true" />
      <h3>Confirme no telemóvel</h3>
      <p>Enviámos um pedido de <b>{mt(dep.amount)}</b> para o seu {nomeMetodo(dep.method)}{dep.msisdn ? ` (${dep.msisdn})` : ''}. Introduza o PIN do {nomeMetodo(dep.method)} para concluir.</p>
      <Erro t={erro} />
      <button type="button" className="btn btn-outline" onClick={cancelar} disabled={cancel}>Cancelar pedido</button>
    </div>
  );
}

// ── Levantamento ──
export function FluxoLevantamento({ fechar, aoMudar, abrirPin }) {
  const { user } = useSession();
  const [s, e0] = useResumo();
  const [valor, setValor] = useState(''), [tel, setTel] = useState(digitos(user?.phone).slice(-9)), [pin, setPin] = useState('');
  const [confirmar, setConfirmar] = useState(false), [fim, setFim] = useState(null);
  const env = useEnvio();
  if (!s) return <Carregando erro={e0} />;
  if (fim) return <Resultado ok titulo="Levantamento pedido" texto={fim} fechar={fechar} />;
  const bloqueio = exigePin(s);
  if (bloqueio) return <div><p>{bloqueio}</p>{!s.hasPin && <button className="btn btn-primary" type="button" onClick={abrirPin}>Definir PIN</button>}</div>;
  const L = s.limits, a = numero(valor), metodo = metodoDe(tel);
  const fp = Number.isFinite(Number(s.withdrawFeePct)) ? Number(s.withdrawFeePct) : 3, op = Number.isFinite(Number(s.withdrawOperatorFeePct)) ? Number(s.withdrawOperatorFeePct) : 1.5;
  const taxa = a > 0 ? Math.round(a * fp) / 100 : 0, taxaOp = a > 0 ? Math.round(a * op) / 100 : 0, liquido = a > 0 ? Math.round((a - taxa - taxaOp) * 100) / 100 : 0;
  const maximo = Math.max(0, Math.min(s.balance, L.maxWithdraw, L.withdrawRemainingToday));
  const muda = (set) => (e) => { set(e.target.value); env.novaChave(); };
  function validar(ev) {
    ev.preventDefault(); env.setErro('');
    if (!(a > 0)) return env.setErro('Indique o valor.');
    if (a < L.minWithdraw) return env.setErro(`O mínimo é ${mt(L.minWithdraw)}.`);
    if (a > s.balance) return env.setErro('Saldo insuficiente.');
    if (a > maximo) return env.setErro(`Hoje só pode levantar até ${mt(maximo)}.`);
    if (!metodo) return env.setErro('Use um número M-Pesa (84/85) ou e-Mola (86/87).');
    if (pin.length < 4) return env.setErro('Introduza o PIN.');
    setConfirmar(true);
  }
  async function enviar() {
    await env.correr(async (k) => { await request('POST', '/wallet/withdraw', { body: { amount: a, destination: digitos(tel), method: metodo, pin, idempotencyKey: k } }); setFim(`${mt(a)} ficaram retidos. Recebe ${mt(liquido)} no ${nomeMetodo(metodo)} ${digitos(tel)}. Avisamos quando for pago.`); aoMudar?.(); });
    setConfirmar(false);
  }
  return (
    <form onSubmit={validar}>
      <p className="u-caption">Disponível: {mt(s.balance)}</p>
      <div className="fg"><label htmlFor="l-v">Valor (MT)</label><input id="l-v" inputMode="decimal" value={valor} onChange={muda(setValor)} placeholder="0" /><small className="u-caption">Mín. {mt(L.minWithdraw)} · hoje ainda pode levantar {mt(L.withdrawRemainingToday)}</small></div>
      {maximo >= L.minWithdraw && <p><button type="button" className="btn btn-outline" onClick={() => { setValor(String(maximo)); env.novaChave(); }}>Máximo ({mt(maximo)})</button></p>}
      <div className="fg"><label htmlFor="l-t">Receber em (M-Pesa ou e-Mola)</label><input id="l-t" inputMode="tel" value={tel} onChange={muda(setTel)} placeholder="84xxxxxxx ou 86xxxxxxx" /><small className="u-caption">{metodo ? `Número ${nomeMetodo(metodo)}` : ''}</small></div>
      <CampoPin id="l-p" valor={pin} mudar={setPin} />
      <div className="nx-fee" aria-live="polite">
        <div><span>Levantamento</span><span>{a > 0 ? mt(a) : '—'}</span></div>
        <div><span>Taxa de levantamento ({fp}%)</span><span>{a > 0 ? '− ' + mt(taxa) : '—'}</span></div>
        <div><span>Taxa da operadora ({op}%)</span><span>{a > 0 ? '− ' + mt(taxaOp) : '—'}</span></div>
        <div className="tot"><span>Dinheiro real que recebe</span><span>{a > 0 ? mt(liquido) : '—'}</span></div>
      </div>
      <p className="u-caption">O valor fica retido até o Sokofy enviar o dinheiro. Pode cancelar enquanto estiver pendente e, se cancelar, não paga taxa.</p>
      <Erro t={env.erro} />
      {confirmar ? (
        <div className="nx-fee" role="alertdialog" aria-label="Confirmar levantamento">
          {(() => { let r = null; try { r = Mente.risco.levantamento({ valor: a, saldo: s.balance, levantamentosHoje: s.withdrawalsToday, contaDias: user?.createdAt ? (Date.now() - new Date(user.createdAt).getTime()) / 864e5 : undefined }); } catch {}
            return r && r.nivel !== 'baixo' ? <p role="note" style={{ margin: '0 0 8px', padding: '7px 9px', borderRadius: 10, background: r.nivel === 'alto' ? 'var(--red-bg)' : 'var(--amb-bg)', color: r.nivel === 'alto' ? 'var(--red)' : 'var(--amb)', fontSize: 12, fontWeight: 600 }}>⚠ {r.motivos.join(' ')} Confirme que o número de destino é seu.</p> : null; })()}
          <p style={{ margin: 0 }}>Levantar <b>{mt(a)}</b> para {nomeMetodo(metodo)} <b>{digitos(tel)}</b>? Recebe <b>{mt(liquido)}</b>.</p>
          <div style={{ display: 'flex', gap: 8, marginTop: 8 }}><button type="button" className="btn btn-primary" disabled={env.ocupado} onClick={enviar}>{env.ocupado ? 'A enviar…' : 'Confirmar'}</button><button type="button" className="btn btn-outline" disabled={env.ocupado} onClick={() => setConfirmar(false)}>Voltar</button></div>
        </div>
      ) : <button className="btn btn-primary" type="submit" style={{ width: '100%' }}>Pedir levantamento</button>}
    </form>
  );
}

// ── Escolher pessoa (enviar / pedir) ──
function EscolherPessoa({ aoEscolher }) {
  const [q, setQ] = useState(''), [lista, setLista] = useState([]), [rec, setRec] = useState([]);
  useEffect(() => { request('GET', '/wallet/recipients/recent').then((r) => setRec(r?.data?.users || [])).catch(() => {}); }, []);
  useEffect(() => {
    if (q.trim().length < 2) { setLista([]); return; }
    let vivo = true; const t = setTimeout(() => request('GET', '/wallet/recipients/search', { params: { q: q.trim() } }).then((r) => vivo && setLista(r?.data?.users || [])).catch(() => vivo && setLista([])), 300);
    return () => { vivo = false; clearTimeout(t); };
  }, [q]);
  const Lin = ({ u }) => <button type="button" className="nx-lin" style={{ width: '100%', background: 'none', border: 0, borderBottom: '1px solid var(--brd)', color: 'inherit', font: 'inherit', textAlign: 'left', cursor: 'pointer' }} onClick={() => aoEscolher(u)}><span><b>{u.name}</b><br /><small className="u-caption">{u.username ? '@' + u.username : ''}{u.phoneMasked ? ` · ${u.phoneMasked}` : ''}</small></span></button>;
  return (
    <>
      <div className="fg"><label htmlFor="pp-q">Procurar pessoa (nome, @utilizador ou telefone)</label><input id="pp-q" type="search" value={q} onChange={(e) => setQ(e.target.value)} autoComplete="off" /></div>
      {q.trim().length >= 2 ? (lista.length ? lista.map((u) => <Lin key={u.id} u={u} />) : <p className="u-caption">Ninguém encontrado.</p>) : rec.length > 0 && <><h3 style={{ fontSize: 14 }}>Recentes</h3>{rec.map((u) => <Lin key={u.id} u={u} />)}</>}
    </>
  );
}

// ── Enviar dinheiro ──
export function FluxoEnviar({ fechar, aoMudar, abrirPin, inicial = null }) {
  const [s, e0] = useResumo();
  const [u, setU] = useState(inicial); // inicial: destinatário já escolhido (vindo de uma Pessoa/Amigos)
  const [valor, setValor] = useState(''), [nota, setNota] = useState(''), [pin, setPin] = useState('');
  const [conf, setConf] = useState(false), [fim, setFim] = useState(null);
  const env = useEnvio();
  if (!s) return <Carregando erro={e0} />;
  if (fim) return <Resultado ok titulo="Enviado" texto={fim} fechar={fechar} />;
  const bloqueio = exigePin(s);
  if (bloqueio) return <div><p>{bloqueio}</p>{!s.hasPin && <button className="btn btn-primary" type="button" onClick={abrirPin}>Definir PIN</button>}</div>;
  if (!u) return <EscolherPessoa aoEscolher={setU} />;
  const a = numero(valor);
  const muda = (set) => (e) => { set(e.target.value); env.novaChave(); };
  function validar(ev) {
    ev.preventDefault(); env.setErro('');
    if (!(a > 0)) return env.setErro('Indique o valor.');
    if (a > s.balance) return env.setErro('Saldo insuficiente.');
    if (pin.length < 4) return env.setErro('Introduza o PIN.');
    setConf(true);
  }
  async function enviar() {
    await env.correr(async (k) => { const r = (await request('POST', '/wallet/transfer', { body: { toUserId: u.id, amount: a, note: nota.trim(), pin, idempotencyKey: k } }))?.data; setFim(`Enviou ${mt(r?.amount ?? a)} para ${r?.recipient?.name || u.name}.${r?.balance != null ? ` Saldo: ${mt(r.balance)}` : ''}`); aoMudar?.(); });
    setConf(false);
  }
  return (
    <form onSubmit={validar}>
      <p><b>{u.name}</b> {u.username && <span className="u-caption">@{u.username}</span>} <button type="button" className="btn btn-outline" onClick={() => setU(null)}>Alterar</button></p>
      <p className="u-caption">Disponível: {mt(s.balance)} · hoje ainda pode enviar {mt(s.limits.transferRemainingToday)}</p>
      <div className="fg"><label htmlFor="e-v">Valor (MT)</label><input id="e-v" inputMode="decimal" value={valor} onChange={muda(setValor)} placeholder="0" /></div>
      <div className="fg"><label htmlFor="e-n">Nota (opcional)</label><input id="e-n" maxLength={80} value={nota} onChange={muda(setNota)} placeholder="Ex.: almoço" /></div>
      <CampoPin id="e-p" valor={pin} mudar={setPin} />
      <Erro t={env.erro} />
      {conf ? <div className="nx-fee" role="alertdialog"><p style={{ margin: 0 }}>Enviar <b>{mt(a)}</b> para <b>{u.name}</b>?</p><div style={{ display: 'flex', gap: 8, marginTop: 8 }}><button type="button" className="btn btn-primary" disabled={env.ocupado} onClick={enviar}>{env.ocupado ? 'A enviar…' : 'Enviar'}</button><button type="button" className="btn btn-outline" disabled={env.ocupado} onClick={() => setConf(false)}>Voltar</button></div></div>
        : <button className="btn btn-primary" type="submit" style={{ width: '100%' }}>Enviar</button>}
    </form>
  );
}

// ── Pedir dinheiro ──
export function FluxoPedir({ fechar, aoMudar }) {
  const [u, setU] = useState(null), [valor, setValor] = useState(''), [nota, setNota] = useState(''), [fim, setFim] = useState(false);
  const env = useEnvio();
  if (fim) return <Resultado ok titulo="Pedido enviado" texto={`${u.name} recebeu o pedido e decide se paga.`} fechar={fechar} />;
  if (!u) return <EscolherPessoa aoEscolher={setU} />;
  async function pedir(ev) {
    ev.preventDefault(); const a = numero(valor); if (!(a > 0)) return env.setErro('Indique o valor.');
    await env.correr(async () => { await request('POST', '/wallet/requests', { body: { payerId: u.id, amount: a, note: nota.trim() } }); setFim(true); aoMudar?.(); });
  }
  return (
    <form onSubmit={pedir}>
      <p><b>{u.name}</b> <button type="button" className="btn btn-outline" onClick={() => setU(null)}>Alterar</button></p>
      <div className="fg"><label htmlFor="q-v">Valor (MT)</label><input id="q-v" inputMode="decimal" value={valor} onChange={(e) => setValor(e.target.value)} placeholder="0" /></div>
      <div className="fg"><label htmlFor="q-n">Nota (opcional)</label><input id="q-n" maxLength={80} value={nota} onChange={(e) => setNota(e.target.value)} /></div>
      <Erro t={env.erro} />
      <button className="btn btn-primary" type="submit" disabled={env.ocupado} style={{ width: '100%' }}>{env.ocupado ? 'A enviar…' : 'Pedir dinheiro'}</button>
    </form>
  );
}

// ── Pedidos recebidos / feitos ──
export function ListaPedidos({ fechar, aoMudar, abrirPin }) {
  const [rec, setRec] = useState(null), [env_, setEnv] = useState([]), [pagar, setPagar] = useState(null), [pin, setPin] = useState(''), [fim, setFim] = useState('');
  const env = useEnvio();
  const ler = () => Promise.all([request('GET', '/wallet/requests', { params: { box: 'received', limit: 20 } }), request('GET', '/wallet/requests', { params: { box: 'sent', limit: 20 } })]).then(([a, b]) => { setRec(a?.data?.items || []); setEnv(b?.data?.items || []); }).catch((e) => { setRec([]); env.setErro(e?.message || 'Não foi possível carregar.'); });
  useEffect(() => { ler(); /* eslint-disable-next-line react-hooks/exhaustive-deps */ }, []);
  async function fechar_(id, modo) {
    if (!await perguntar(modo === 'decline' ? 'Recusar este pedido?' : 'Cancelar este pedido?')) return;
    await env.correr(async () => { await request('POST', `/wallet/requests/${encodeURIComponent(id)}/${modo}`); await ler(); aoMudar?.(); });
  }
  async function pagarPedido(ev) {
    ev.preventDefault();
    await env.correr(async () => { await request('POST', `/wallet/requests/${encodeURIComponent(pagar.id)}/pay`, { body: { pin } }); setFim(`Enviou ${mt(pagar.amount)} para ${pagar.requester?.name || ''}.`); aoMudar?.(); });
  }
  if (fim) return <Resultado ok titulo="Pedido pago" texto={fim} fechar={fechar} />;
  if (pagar) return (
    <form onSubmit={pagarPedido}>
      <p style={{ textAlign: 'center', fontSize: 28, fontWeight: 800 }}>{mt(pagar.amount)}</p>
      <p style={{ textAlign: 'center' }}>Para {pagar.requester?.name}{pagar.note ? ` — “${pagar.note}”` : ''}</p>
      <CampoPin id="y-p" valor={pin} mudar={setPin} /><Erro t={env.erro} />
      <button className="btn btn-primary" type="submit" disabled={env.ocupado || pin.length < 4} style={{ width: '100%' }}>{env.ocupado ? 'A pagar…' : `Pagar ${mt(pagar.amount)}`}</button>
      <button type="button" className="btn btn-outline" style={{ width: '100%', marginTop: 8 }} onClick={() => setPagar(null)}>Voltar</button>
    </form>
  );
  if (rec === null) return <div className="nx-empty" aria-busy="true">A carregar…</div>;
  const Lin = ({ x, meu }) => (
    <div className="nx-lin"><span><b>{mt(x.amount)}</b> · {meu ? x.payer?.name : x.requester?.name}<br /><small className="u-caption">{dataLonga(x.createdAt)} · {x.status}{x.note ? ` · ${x.note}` : ''}</small></span>
      {x.status === 'PENDENTE' && <span style={{ display: 'flex', gap: 6 }}>{meu ? <button className="btn btn-outline" disabled={env.ocupado} onClick={() => fechar_(x.id, 'cancel')}>Cancelar</button> : <><button className="btn btn-outline" disabled={env.ocupado} onClick={() => fechar_(x.id, 'decline')}>Recusar</button><button className="btn btn-primary" onClick={() => { if (!abrirPin) return; setPin(''); setPagar(x); }}>Pagar</button></>}</span>}
    </div>
  );
  return <><Erro t={env.erro} />{!rec.length && !env_.length && <p className="u-caption" style={{ textAlign: 'center' }}>Ainda não há pedidos.</p>}{rec.length > 0 && <><h3 style={{ fontSize: 14 }}>Para pagar</h3>{rec.map((x) => <Lin key={x.id} x={x} />)}</>}{env_.length > 0 && <><h3 style={{ fontSize: 14 }}>Que fiz</h3>{env_.map((x) => <Lin key={x.id} x={x} meu />)}</>}</>;
}

// ── Depósitos / levantamentos (com cancelar) ──
export function ListaOperacoes({ tipo, aoMudar }) {
  const dep = tipo === 'deposits';
  const [l, setL] = useState(null); const env = useEnvio();
  const ler = () => request('GET', dep ? '/wallet/deposits' : '/wallet/withdrawals', { params: { limit: 30 } }).then((r) => setL(r?.data?.items || [])).catch((e) => { setL([]); env.setErro(e?.message || 'Não foi possível carregar.'); });
  useEffect(() => { ler(); /* eslint-disable-next-line react-hooks/exhaustive-deps */ }, [tipo]);
  async function cancelar(id) {
    if (!await perguntar(dep ? 'Cancelar este depósito?' : 'Cancelar este levantamento? O valor volta ao seu saldo.')) return;
    await env.correr(async () => { await request('POST', dep ? `/wallet/deposit/${encodeURIComponent(id)}/cancel` : `/wallet/withdraw/${encodeURIComponent(id)}/cancel`); await ler(); aoMudar?.(); });
  }
  if (l === null) return <div className="nx-empty" aria-busy="true">A carregar…</div>;
  return <><Erro t={env.erro} />{!l.length ? <p className="u-caption" style={{ textAlign: 'center' }}>Sem registos.</p> : l.map((x) => {
    const pode = dep ? (x.status === 'PENDENTE' || x.status === 'PROCESSANDO') : x.status === 'PENDENTE';
    return <div key={x.id} className="nx-lin"><span><b>{nomeMetodo(x.method)} {x.destination || x.msisdn || ''}</b><br /><small className="u-caption">{dataLonga(x.createdAt)} · {(dep ? DEP_ESTADO : LEV_ESTADO)[x.status] || x.status}</small>{x.rejectReason && <small style={{ display: 'block', color: 'var(--r-500,#c00)' }}>{x.rejectReason}</small>}</span><b>{mt(x.amount)}</b>{pode && <button className="btn btn-outline" disabled={env.ocupado} onClick={() => cancelar(x.id)}>Cancelar</button>}</div>;
  })}</>;
}

// ── Recibo de movimento ──
export function Recibo({ id, aoMudar }) {
  const [r, setR] = useState(null); const env = useEnvio(); const [copiado, setCopiado] = useState(false);
  useEffect(() => { request('GET', `/wallet/transactions/${encodeURIComponent(id)}`).then((x) => setR(x?.data || {})).catch((e) => { setR({}); env.setErro(e?.message || 'Não foi possível carregar o recibo.'); }); /* eslint-disable-next-line react-hooks/exhaustive-deps */ }, [id]);
  if (!r) return <div className="nx-empty" aria-busy="true">A carregar…</div>;
  const t = r.transaction; if (!t) return <Erro t={env.erro || 'Recibo indisponível.'} />;
  const dir = t.direction === 'IN' ? '+' : t.direction === 'OUT' ? '−' : '';
  const kv = [['Estado', TX_ESTADO[t.status] || 'Concluído'], ['Tipo', TX[t.type] || t.type], ['Data', dataLonga(t.createdAt)]];
  if (r.counterparty) kv.push([dir === '+' ? 'De' : 'Para', r.counterparty.name + (r.counterparty.username ? ` (@${r.counterparty.username})` : '')]);
  if (r.deposit) kv.push(['Método', nomeMetodo(r.deposit.method)], ['Estado do depósito', DEP_ESTADO[r.deposit.status] || r.deposit.status]);
  if (r.withdrawal) { kv.push(['Destino', `${nomeMetodo(r.withdrawal.method)} ${r.withdrawal.destination || ''}`], ['Estado do levantamento', LEV_ESTADO[r.withdrawal.status] || r.withdrawal.status]); if (r.withdrawal.fee > 0 || r.withdrawal.operatorFee > 0) kv.push(['Taxa de levantamento', mt(r.withdrawal.fee)], ['Taxa da operadora', mt(r.withdrawal.operatorFee)], ['Dinheiro real recebido', mt(r.withdrawal.netAmount)]); }
  kv.push(['Saldo após', mt(t.balanceAfter)], ['Código', r.code]);
  async function cancelar() {
    if (!await perguntar('Cancelar este levantamento? O valor volta ao seu saldo.')) return;
    await env.correr(async () => { await request('POST', `/wallet/withdraw/${encodeURIComponent(r.withdrawal.id)}/cancel`); aoMudar?.(); const x = await request('GET', `/wallet/transactions/${encodeURIComponent(id)}`); setR(x?.data || {}); });
  }
  async function copiar() { try { await navigator.clipboard.writeText(String(r.code)); setCopiado(true); } catch { env.setErro('Não foi possível copiar. Código: ' + r.code); } }
  async function partilhar() { const texto = `Sokofy — ${TX[t.type] || t.type}: ${dir}${t.amount} MT em ${dataLonga(t.createdAt)}. Código ${r.code}.`; try { if (navigator.share) await navigator.share({ title: 'Recibo Sokofy', text: texto }); else await navigator.clipboard.writeText(texto); } catch {} }
  return (
    <div>
      <p style={{ textAlign: 'center', fontSize: 28, fontWeight: 800 }}>{dir}{mt(t.amount)}</p><p style={{ textAlign: 'center' }}>{t.description}</p>
      <div>{kv.map(([k, v]) => <div key={k} className="nx-lin"><span className="u-caption">{k}</span><b style={{ overflowWrap: 'anywhere' }}>{v}</b></div>)}</div>
      {r.withdrawal?.rejectReason && <p className="alert a-err">{r.withdrawal.rejectReason}</p>}
      <Erro t={env.erro} />
      <div style={{ display: 'grid', gap: 8, marginTop: 10 }}>
        {r.withdrawal?.status === 'PENDENTE' && <button className="btn btn-outline" disabled={env.ocupado} onClick={cancelar}>Cancelar levantamento</button>}
        <button className="btn btn-outline" onClick={copiar}>{copiado ? 'Código copiado ✓' : 'Copiar código'}</button>
        <button className="btn btn-outline" onClick={partilhar}>Partilhar recibo</button>
      </div>
    </div>
  );
}
