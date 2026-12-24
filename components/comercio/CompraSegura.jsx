'use client';
import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { request } from '@/lib/api';
import { mt } from '@/lib/format';
import { qrSvg } from '@/lib/qr';
import Icone from '@/components/Icone';
import Folha, { CampoPin, Resultado } from '@/components/financeiro/Folha';
import LeitorQr from './LeitorQr';
import { fase, acoes, textoFase, PASSOS, indicePasso, qrConteudo, lerQr, chaveIdem, codigoErro, mudaEstado, MOTIVOS_RECUSA, MOTIVOS_DISPUTA, motivosCancelar } from '@/lib/escrow';

const enc = encodeURIComponent;
const dt = (d) => (d ? new Date(d).toLocaleString('pt-MZ', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' }) : '');
const TOM = { ok: 'es-hero--ok', info: 'es-hero--brand', warn: 'es-hero--warn', bad: 'es-hero--bad', mute: 'es-hero--mute' };

// ── Pagar com PIN: o dinheiro sai da carteira e fica retido ──
function Pagar({ ordem, fechar, mudou, aoPagar }) {
  const [saldo, setSaldo] = useState(null), [pin, setPin] = useState(''), [erro, setErro] = useState(''), [ocupado, setOcupado] = useState(false);
  const chave = useRef(chaveIdem()); // a mesma chave em toda a folha: repetir o envio nunca cobra duas vezes
  useEffect(() => {
    let vivo = true;
    request('GET', '/wallet/summary').then((r) => { const b = Number(r?.data?.balance ?? r?.data?.summary?.balance); if (vivo && Number.isFinite(b)) setSaldo(b); }).catch(() => {});
    return () => { vivo = false; };
  }, []);
  const curto = saldo !== null && saldo < Number(ordem.total);
  async function pagar(ev) {
    ev.preventDefault();
    if (ocupado) return;
    if (!/^\d{4,6}$/.test(pin)) return setErro('Introduza o seu PIN (4 a 6 dígitos).');
    setOcupado(true); setErro('');
    try {
      const r = await request('POST', `/orders/${enc(ordem.id)}/pay`, { body: { pin, idempotencyKey: chave.current } });
      mudou();
      aoPagar(r?.data?.deliveryCode || '');
    } catch (e) {
      setOcupado(false); setPin('');
      const c = codigoErro(e);
      setErro(c === 'PIN_NOT_SET' ? 'Ainda não definiu o PIN da carteira. Defina-o na Carteira.' : e?.message || 'Não foi possível pagar.');
      if (mudaEstado(c)) mudou();
    }
  }
  return (
    <Folha titulo={`Pagar ${mt(ordem.total)}`} sub="O dinheiro sai da sua carteira e fica retido. O vendedor só o recebe quando introduzir o seu código, na entrega." fechar={fechar}>
      {saldo !== null && <div className="cart-sum-row"><span>Saldo disponível</span><b>{mt(saldo)}</b></div>}
      {curto ? (
        <>
          <p className="alert a-err" role="alert">Saldo insuficiente. Carregue a carteira para pagar.</p>
          <Link className="btn btn-primary" href="/carteira" style={{ display: 'block', textAlign: 'center' }}>Ir para a carteira</Link>
        </>
      ) : (
        <form onSubmit={pagar}>
          <CampoPin id="es-pin" valor={pin} mudar={setPin} />
          {erro && <p className="alert a-err" role="alert">{erro}</p>}
          <button type="submit" className="btn btn-primary" style={{ width: '100%' }} disabled={ocupado}>{ocupado ? 'A pagar…' : `Pagar e reter ${mt(ordem.total)}`}</button>
        </form>
      )}
    </Folha>
  );
}

// ── Código do comprador (QR + 6 dígitos), só depois de confirmar que conferiu o produto ──
function Codigo({ ordem, codigo: inicial, titulo, fechar, aoDisputa }) {
  const [codigo, setCodigo] = useState(inicial || ''), [prazo, setPrazo] = useState(ordem.deliveryDeadline), [rev, setRev] = useState(false), [erro, setErro] = useState('');
  useEffect(() => {
    if (inicial) return;
    request('GET', `/orders/${enc(ordem.id)}/delivery-code`).then((r) => { setCodigo(String(r?.data?.code || '')); if (r?.data?.deliveryDeadline) setPrazo(r.data.deliveryDeadline); }).catch((e) => setErro(e?.message || 'Não foi possível obter o código.'));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  let qr = '';
  if (rev && codigo) { try { qr = qrSvg(qrConteudo(ordem, codigo), { size: 230 }); } catch { qr = ''; } }
  if (rev) {
    return (
      <Folha titulo="O seu código de entrega" fechar={fechar}>
        {qr && <div className="es-qr" dangerouslySetInnerHTML={{ __html: qr }} />}
        {qr && <p className="u-caption" style={{ textAlign: 'center' }}>O vendedor lê este QR com a câmara da aplicação.</p>}
        <div className="es-code" role="img" aria-label={`Código ${String(codigo).split('').join(' ')}`}>{String(codigo || '------').split('').map((c, i) => <span key={i}>{c}</span>)}</div>
        <button type="button" className="btn btn-primary" style={{ width: '100%' }} onClick={fechar}>Fechar</button>
      </Folha>
    );
  }
  return (
    <Folha titulo={titulo} fechar={fechar}>
      <div className="es-nota" role="note"><Icone n="shield" s={16} /><span><b>Só mostre o QR ou o código com o vendedor à sua frente e depois de conferir o produto na mão.</b> Quem o tem liberta o seu dinheiro. Nunca o envie por mensagem nem por foto.</span></div>
      {prazo && <div className="cart-sum-row"><span>Prazo para a entrega</span><b>{dt(prazo)}</b></div>}
      {erro && <p className="alert a-err" role="alert">{erro}</p>}
      <button type="button" className="btn btn-primary" style={{ width: '100%', marginTop: 12 }} disabled={!codigo} onClick={() => setRev(true)}>Já conferi o produto: mostrar QR</button>
      <button type="button" className="btn btn-outline" style={{ width: '100%', marginTop: 8 }} onClick={aoDisputa}>O produto não corresponde</button>
    </Folha>
  );
}

// ── Vendedor: ler o QR ou escrever os 6 dígitos para receber ──
function Libertar({ ordem, fechar, mudou }) {
  const [codigo, setCodigo] = useState(''), [erro, setErro] = useState(''), [ocupado, setOcupado] = useState(false), [lido, setLido] = useState(null), [leitor, setLeitor] = useState(false), [feito, setFeito] = useState(false);
  const valor = mt(ordem.escrowAmount || ordem.total);
  async function enviar(c) {
    if (ocupado) return;
    setOcupado(true); setErro('');
    try { await request('POST', `/orders/${enc(ordem.id)}/release`, { body: { code: c } }); mudou(); setFeito(true); }
    catch (e) { setOcupado(false); setCodigo(''); setLido(null); const k = codigoErro(e); setErro(e?.message || 'Não foi possível confirmar o código.'); if (mudaEstado(k)) mudou(); }
  }
  function aoLer(raw) {
    setLeitor(false);
    if (!raw) return;
    const p = lerQr(raw);
    if (!p) return setErro('Este QR não é um código de entrega do Sokofy.');
    if (p.orderId !== ordem.id) return setErro('Este QR é de outra encomenda.');
    setErro(''); setLido(p);
  }
  if (feito) return <Folha titulo="Dinheiro libertado" fechar={fechar}><Resultado ok titulo="Dinheiro libertado" texto={`${valor} já estão na sua carteira.`} fechar={fechar} /></Folha>;
  if (lido) {
    return (
      <Folha titulo="QR lido" sub={`Receber ${valor} desta encomenda? Confirme só se o comprador já conferiu o produto.`} fechar={fechar}>
        {erro && <p className="alert a-err" role="alert">{erro}</p>}
        <button type="button" className="btn btn-primary" style={{ width: '100%' }} disabled={ocupado} onClick={() => enviar(lido.code)}>{ocupado ? 'A confirmar…' : `Confirmar e receber ${valor}`}</button>
        <button type="button" className="btn btn-outline" style={{ width: '100%', marginTop: 8 }} onClick={() => setLido(null)}>Ainda não</button>
      </Folha>
    );
  }
  return (
    <>
      <Folha titulo="Receber o dinheiro" sub={`Com o comprador à sua frente, leia o QR dele com a câmara. Ao confirmar, recebe ${valor}.`} fechar={fechar}>
        <button type="button" className="btn btn-primary" style={{ width: '100%' }} onClick={() => { setErro(''); setLeitor(true); }}><Icone n="camera" s={18} /> Ler QR do comprador</button>
        <p className="u-caption" style={{ textAlign: 'center', margin: '14px 0 8px' }}>ou escreva os 6 dígitos</p>
        <form onSubmit={(e) => { e.preventDefault(); if (codigo.length !== 6) return setErro('O código tem 6 dígitos.'); enviar(codigo); }}>
          <input className="es-in" inputMode="numeric" autoComplete="one-time-code" maxLength={6} placeholder="000000" aria-label="Código de 6 dígitos" value={codigo} onChange={(e) => setCodigo(e.target.value.replace(/\D/g, '').slice(0, 6))} />
          {erro && <p className="alert a-err" role="alert">{erro}</p>}
          <button type="submit" className="btn btn-outline" style={{ width: '100%', marginTop: 10 }} disabled={ocupado}>{ocupado ? 'A confirmar…' : 'Confirmar com os 6 dígitos'}</button>
        </form>
      </Folha>
      {leitor && <LeitorQr aoLer={aoLer} fechar={() => setLeitor(false)} />}
    </>
  );
}

// ── Recusar, disputar e cancelar: lista de motivos (+ texto na disputa) ──
function Opcoes({ titulo, sub, opcoes, botao, comTexto, aoEnviar, fechar, mudou }) {
  const [sel, setSel] = useState(null), [txt, setTxt] = useState(''), [erro, setErro] = useState(''), [ocupado, setOcupado] = useState(false);
  async function enviar() {
    if (ocupado) return;
    if (sel === null) return setErro('Escolha um motivo.');
    if (comTexto && txt.trim().length < 10) return setErro('Descreva o que aconteceu (mín. 10 letras).');
    setOcupado(true); setErro('');
    try { await aoEnviar(sel, txt.trim()); mudou(); fechar(); }
    catch (e) { setOcupado(false); setErro(e?.message || 'Não foi possível concluir.'); const c = codigoErro(e); if (mudaEstado(c)) mudou(); }
  }
  return (
    <Folha titulo={titulo} sub={sub} fechar={fechar}>
      <div role="radiogroup" aria-label="Motivo" className="es-opcoes">
        {opcoes.map(([v, r]) => <button key={v} type="button" role="radio" aria-checked={sel === v} className="es-opt" onClick={() => setSel(v)}><span>{r}</span>{sel === v && <Icone n="check" s={16} w={2.4} />}</button>)}
      </div>
      {comTexto && <div className="fg" style={{ marginTop: 10 }}><label htmlFor="es-txt">{comTexto}</label><textarea id="es-txt" rows={3} maxLength={1500} value={txt} onChange={(e) => setTxt(e.target.value)} /></div>}
      {erro && <p className="alert a-err" role="alert">{erro}</p>}
      <button type="button" className="btn btn-primary" style={{ width: '100%', marginTop: 10 }} disabled={ocupado} onClick={enviar}>{ocupado ? 'A enviar…' : botao}</button>
    </Folha>
  );
}

// compacto: só os botões (listas). Completo: cartão com fase, dinheiro retido, prazos e passos (detalhe).
export default function CompraSegura({ ordem, papel, onMudou, compacto = false }) {
  const [folha, setFolha] = useState(null), [ocupado, setOcupado] = useState(false), [erro, setErro] = useState('');
  const f = fase(ordem), lista = acoes(ordem, papel), id = ordem.id;
  const mudou = () => onMudou?.();
  const fechar = () => setFolha(null);

  async function correr(act) {
    if (ocupado) return;
    setOcupado(true); setErro('');
    try {
      if (act === 'accept') { await request('POST', `/orders/${enc(id)}/accept`, { body: {} }); mudou(); return; }
      // Estado fresco antes de abrir: o dinheiro e os prazos mudam no servidor.
      const r = await request('GET', `/orders/${enc(id)}`);
      const o = r?.data?.order || r?.data || ordem;
      if (act === 'code') { setFolha({ tipo: 'code', o }); return; }
      setFolha({ tipo: act, o });
    } catch (e) { setErro(e?.message || 'Não foi possível concluir.'); }
    finally { setOcupado(false); }
  }

  const botoes = lista.map((a) => (
    <button key={a.act} type="button" disabled={ocupado} className={a.tipo === 'p' ? 'btn btn-primary' : 'btn btn-outline'} onClick={() => correr(a.act)}>{a.act === 'pay' ? `Pagar ${mt(ordem.total)}` : a.label}</button>
  ));
  const o = folha?.o;
  const abrirDisputa = () => correr('dispute');
  const folhas = folha && (
    folha.tipo === 'pay' ? <Pagar ordem={o} fechar={fechar} mudou={mudou} aoPagar={(c) => setFolha({ tipo: 'code', o: { ...o, escrowState: 'RETIDO' }, codigo: c, titulo: 'Pago. Dinheiro retido.' })} />
    : folha.tipo === 'code' ? <Codigo ordem={o} codigo={folha.codigo} titulo={folha.titulo || 'O seu código de entrega'} fechar={fechar} aoDisputa={abrirDisputa} />
    : folha.tipo === 'release' ? <Libertar ordem={o} fechar={fechar} mudou={mudou} />
    : folha.tipo === 'reject' ? <Opcoes titulo="Recusar pedido" sub="O comprador é avisado e o stock volta a ficar disponível." opcoes={MOTIVOS_RECUSA.map((m) => [m, m])} botao="Recusar pedido" aoEnviar={(motivo) => request('POST', `/orders/${enc(id)}/reject`, { body: { reason: motivo } })} fechar={fechar} mudou={mudou} />
    : folha.tipo === 'dispute' ? <Opcoes titulo="Abrir disputa" sub="O dinheiro fica congelado até o Sokofy decidir. Ninguém o recebe entretanto." opcoes={MOTIVOS_DISPUTA} botao="Abrir disputa" comTexto="Explique o que aconteceu (mín. 10 letras)" aoEnviar={(motivo, descricao) => request('POST', `/orders/${enc(id)}/dispute`, { body: { reason: motivo, description: descricao } })} fechar={fechar} mudou={mudou} />
    : folha.tipo === 'cancel' ? <Opcoes titulo="Cancelar encomenda" sub={o.escrowState === 'RETIDO' ? `O dinheiro retido (${mt(o.escrowAmount)}) volta de imediato à carteira do comprador.` : 'Ainda não há dinheiro retido.'} opcoes={motivosCancelar(papel).map((m) => [m, m])} botao="Cancelar encomenda" aoEnviar={(motivo) => request('PATCH', `/orders/${enc(id)}/status`, { body: { status: 'CANCELADA', cancelReason: motivo } })} fechar={fechar} mudou={mudou} />
    : null
  );

  if (compacto) {
    if (!lista.length && !folha) return null;
    return <div className="es-linha">{botoes}{erro && <p className="u-caption" role="alert" style={{ flexBasis: '100%' }}>{erro}</p>}{folhas}</div>;
  }

  const idx = indicePasso(ordem);
  const retido = (ordem.escrowState === 'RETIDO' || ordem.escrowState === 'CONGELADO') && Number(ordem.escrowAmount) > 0;
  const kv = [];
  if (f.key === 'por-pagar' && ordem.payDeadline) kv.push(['Pagar até', dt(ordem.payDeadline)]);
  if (f.key === 'retido' && ordem.deliveryDeadline) kv.push(['Entrega até', dt(ordem.deliveryDeadline)]);
  if (f.key === 'retido' && papel === 'vendedor' && ordem.codeLockedUntil && new Date(ordem.codeLockedUntil) > new Date()) kv.push(['Código bloqueado até', dt(ordem.codeLockedUntil)]);
  return (
    <section className={`es-hero ${TOM[f.tom] || ''}`} aria-label="Compra segura">
      <div className="es-hero-h"><span className="es-hero-i"><Icone n={f.key === 'disputa' ? 'flag' : f.key === 'concluido' ? 'check' : 'lock'} s={18} /></span><div><small>Compra segura</small><b>{f.label}</b></div></div>
      {retido && <div className="es-amt"><b>{mt(ordem.escrowAmount)}</b><span>{ordem.escrowState === 'CONGELADO' ? 'congelado' : 'retido em segurança'}</span></div>}
      <p className="es-hero-t">{textoFase(ordem, papel)}</p>
      {kv.length > 0 && <div className="es-hero-kv">{kv.map(([k, v]) => <div key={k}><span>{k}</span><b>{v}</b></div>)}</div>}
      {f.tom !== 'mute' && (
        <ol className="es-passos" aria-label="Passos da compra segura">
          {PASSOS.map((p, i) => <li key={p.key} className={i < idx || (i === idx && p.key === 'concluido') ? 'feito' : i === idx ? 'atual' : ''} aria-current={i === idx ? 'step' : undefined}><span>{i < idx || (i === idx && p.key === 'concluido') ? <Icone n="check" s={12} w={2.6} /> : i + 1}</span>{p.label}</li>)}
        </ol>
      )}
      {lista.length > 0 && <div className="es-linha">{botoes}</div>}
      {erro && <p className="alert a-err" role="alert">{erro}</p>}
      {folhas}
    </section>
  );
}
