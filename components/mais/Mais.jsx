'use client';
import Cartaz from '@/components/criacao/Cartaz';
import CampoData from '@/components/ui/CampoData';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { request } from '@/lib/api';
import { avisar } from '@/lib/avisos';
import { useSession } from '@/lib/session';
import { A, DESC, GRUPOS, ICO, SECOES, arr, dt } from '@/lib/mais-cfg';
import Icone from '@/components/Icone';
import Stars from '@/components/Stars';
import { perguntar } from '@/lib/camadas';
import Camada from '@/components/ui/Camada';
import SelectFolha from '@/components/ui/SelectFolha';

// Motor das "Funções extra" (porta de mais.html + features.js). Listas, formulários e detalhes declarados em lib/mais-cfg.js.
const STAT = { PENDING: ['Pendente', 'warn'], AWAITING: ['Em espera', 'warn'], PROCESSING: ['A processar', 'info'], APPROVED: ['Aprovado', 'ok'], PAID: ['Pago', 'ok'], ACTIVE: ['Activo', 'ok'], COMPLETED: ['Concluído', 'ok'], DONE: ['Concluído', 'ok'],
  RESOLVED: ['Resolvido', 'ok'], REJECTED: ['Rejeitado', 'bad'], DECLINED: ['Recusado', 'bad'], CANCELLED: ['Cancelado', 'mute'], CANCELED: ['Cancelado', 'mute'], FAILED: ['Falhou', 'bad'], OPEN: ['Aberto', 'info'],
  CLOSED: ['Fechado', 'mute'], EXPIRED: ['Expirado', 'mute'], OVERDUE: ['Em atraso', 'bad'], REFUNDED: ['Reembolsado', 'info'], UPCOMING: ['Por pagar', 'warn'], PARTIAL: ['Parcial', 'info'] };
const Tag = ({ v }) => { const k = String(v || '').toUpperCase(), hit = STAT[k] || Object.entries(STAT).find(([x]) => k.includes(x))?.[1]; return <span className={`bz-tag bz-tag--${hit ? hit[1] : 'mute'}`}>{hit ? hit[0] : String(v ?? '—')}</span>; };
const KEYPT = { id: 'Referência', status: 'Estado', amount: 'Valor', total: 'Total', reason: 'Motivo', description: 'Descrição', subject: 'Assunto', category: 'Categoria', createdAt: 'Criado em', updatedAt: 'Actualizado em', orderId: 'Encomenda', message: 'Mensagem', plan: 'Plano', method: 'Método', reference: 'Referência', note: 'Nota', destination: 'Destino', phone: 'Telefone', city: 'Cidade', line: 'Morada', label: 'Nome', recipientName: 'Quem recebe', sellerResponse: 'Resposta do vendedor', dueDate: 'Vence em', autoPay: 'Débito automático', code: 'Código', value: 'Valor', type: 'Tipo', expiresAt: 'Validade', name: 'Nome', title: 'Título', price: 'Preço', fee: 'Taxa' };
const bonito = (k) => KEYPT[k] || String(k).replace(/([A-Z])/g, ' $1').replace(/_/g, ' ').replace(/^./, (c) => c.toUpperCase());
const dinheiro = (n) => Number(n || 0).toLocaleString('pt-MZ', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) + '\u00A0MT';
function valor(k, v) {
  if (v === null || v === undefined || v === '') return '—';
  if (typeof v === 'boolean') return v ? 'Sim' : 'Não';
  if (/status$/i.test(k)) return <Tag v={v} />;
  if (typeof v === 'object') return Array.isArray(v) ? v.map((x) => (typeof x === 'object' ? x.name || x.title || x.id || '…' : x)).join(', ') : v.name || v.title || v.label || Object.values(v).filter((x) => typeof x !== 'object').slice(0, 3).join(' · ') || '—';
  if (/(At|Date)$/.test(k) && !isNaN(Date.parse(v))) return dt(v);
  if (/^(amount|total|price|fee|value|balance)$/i.test(k) && !isNaN(Number(v))) return dinheiro(v);
  return String(v);
}
export function Kv({ o }) {
  const rows = Object.entries(o || {}).filter(([k, v]) => v !== undefined && !/^(__|password|token|hash)/i.test(k) && !(v && typeof v === 'object' && !Array.isArray(v) && !Object.keys(v).length));
  return rows.length ? <div className="mx-kv">{rows.map(([k, v]) => <div className="mx-kv-r" key={k}><span>{bonito(k)}</span><b>{valor(k, v)}</b></div>)}</div> : <div className="u-caption">Sem dados.</div>;
}
const Folha = ({ titulo, fechar, children }) => <Camada variante="sheet" titulo={titulo} fechar={fechar}>{children}</Camada>;
function Detalhe({ titulo, pedido, fechar }) {
  const [d, setD] = useState(undefined), [erro, setErro] = useState('');
  useEffect(() => { let v = true; pedido().then((r) => v && setD(r?.data?.ticket || r?.data?.dispute || r?.data?.plan || r?.data || {})).catch((e) => v && setErro(e?.message || 'Não foi possível carregar.')); return () => { v = false; }; }, []); // eslint-disable-line react-hooks/exhaustive-deps
  return <Folha titulo={titulo} fechar={fechar}>{erro ? <p className="alert a-err" role="alert">{erro}</p> : d === undefined ? <div className="empty" aria-busy="true">A carregar…</div> : <Kv o={d} />}<div style={{ marginTop: 12 }}><button type="button" className="btn btn-primary" onClick={fechar}>Fechar</button></div></Folha>;
}

// ── Formulário em folha: valida como o vanilla (obrigatórios, números ≥ 0, código 3–24, telemóvel moçambicano) ──────────────────
const ehTel = (x) => /phone|telefone|whatsapp/i.test(x.k);
const HORAS = Array.from({ length: 48 }, (_, i) => String(Math.floor(i / 2)).padStart(2, '0') + ':' + (i % 2 ? '30' : '00'));
function inicial(x, init) {
  const v = init?.[x.k];
  if (x.t === 'check') return !!v;
  if (x.t === 'date') { if (!v) return { d: '', h: '23:30' }; const o = new Date(v), p = (n) => String(n).padStart(2, '0'); return { d: `${o.getFullYear()}-${p(o.getMonth() + 1)}-${p(o.getDate())}`, h: `${p(o.getHours())}:${o.getMinutes() >= 30 ? '30' : '00'}` }; }
  if (ehTel(x)) return String(v ?? '').replace(/^\+?258\s*/, '');
  return v ?? (x.t === 'select' ? x.o[0] : '');
}
function Formulario({ titulo, campos, init, run, fechar, aoGuardar }) {
  const [v, setV] = useState(() => Object.fromEntries(campos.filter((x) => !x.sec).map((x) => [x.k, inicial(x, init)])));
  const [err, setErr] = useState({}), [busy, setBusy] = useState(false), [erroGeral, setErroGeral] = useState(''), [prods, setProds] = useState(null);
  const unica = useRef(false);
  useEffect(() => { if (campos.some((x) => x.t === 'produto')) request('GET', '/products/mine', { params: { limit: 100 } }).then((r) => setProds(r?.data?.products || [])).catch(() => setProds([])); }, [campos]);
  const ler = (x) => {
    const a = v[x.k];
    if (x.t === 'check') return a;
    if (x.t === 'number') { if (a === '' || a == null) return undefined; return Number(String(a).replace(',', '.')); }
    if (x.t === 'date') return a.d ? new Date(`${a.d}T${a.h || '00:00'}:00`).toISOString() : undefined;
    const t = String(a ?? '').trim(); return t === '' ? undefined : t;
  };
  const erroDe = (x) => {
    if (x.sec || x.t === 'check') return '';
    const a = ler(x), vazio = a === undefined || a === '' || (x.t === 'number' && Number.isNaN(a));
    if (x.req && vazio) return 'Este campo é obrigatório.';
    if (!vazio && x.t === 'number' && (Number.isNaN(a) || a < 0)) return 'Indique um valor igual ou superior a 0.';
    if (!vazio && x.k === 'code' && (String(a).length < 3 || String(a).length > 24)) return 'Use entre 3 e 24 caracteres.';
    if (!vazio && ehTel(x) && !/^8\d{8}$/.test(String(a).replace(/\D/g, '').replace(/^258/, ''))) return 'Número inválido. Exemplo: 84 676 1897.';
    if (!vazio && x.pin && !/^\d{4,6}$/.test(String(a))) return 'O PIN tem 4 a 6 dígitos.';
    return '';
  };
  async function guardar() {
    if (busy || unica.current) return;
    const e = {}; for (const x of campos) { const m = erroDe(x); if (m) e[x.k] = m; }
    setErr(e); if (Object.keys(e).length) return avisar('Reveja os campos assinalados.', 'warn');
    const out = {}; for (const x of campos) { if (x.sec) continue; const a = ler(x); if (a !== undefined && !(x.t === 'number' && Number.isNaN(a))) out[x.k] = a; }
    unica.current = true; setBusy(true); setErroGeral('');
    try { const r = await run(out); avisar(r?.message || 'Guardado.', 'ok'); aoGuardar(); }
    catch (er) { unica.current = false; setBusy(false); setErroGeral(er?.message || 'Não foi possível guardar.'); }
  }
  const set = (k, a) => { setV((o) => ({ ...o, [k]: a })); if (err[k]) setErr((o) => ({ ...o, [k]: '' })); };
  return (
    <Folha titulo={titulo} fechar={fechar}>
      {erroGeral && <p className="alert a-err" role="alert">{erroGeral}</p>}
      <div className="fm-body">
        {campos.map((x) => {
          if (x.sec) return <div className="fm-sec" key={x.sec}>{x.sec}</div>;
          const id = 'ff-' + x.k, a = v[x.k];
          if (x.t === 'check') return <label className="fm-check" htmlFor={id} key={x.k}><span>{x.l}</span><span className="switch"><input type="checkbox" id={id} checked={!!a} onChange={(e) => set(x.k, e.target.checked)} /><span className="switch__track" /><span className="switch__thumb" /></span></label>;
          let ctl;
          if (x.t === 'textarea') ctl = <textarea id={id} className="input" rows={3} maxLength={x.max} value={a} onChange={(e) => set(x.k, e.target.value)} />;
          else if (x.t === 'select') ctl = <SelectFolha titulo={x.l || x.k} id={id} className="input" value={a} onChange={(e) => set(x.k, e.target.value)}>{x.o.map((o) => <option key={o} value={o}>{o}</option>)}</SelectFolha>;
          else if (x.t === 'produto') ctl = <SelectFolha titulo={x.l || x.k} id={id} className="input" value={a} onChange={(e) => set(x.k, e.target.value)}><option value="">{prods === null ? 'A carregar…' : 'Escolha um produto'}</option>{(prods || []).map((p) => <option key={p.id} value={p.id}>{p.name || p.title}</option>)}</SelectFolha>;
          else if (ehTel(x)) ctl = <div className="fm-prefix"><span>+258</span><input id={id} className="input" type="tel" inputMode="tel" autoComplete="tel" placeholder="84 676 1897" value={a} onChange={(e) => set(x.k, e.target.value)} /></div>;
          else if (x.t === 'date') ctl = <div className="fm-dt"><CampoData id={id} value={a.d} onChange={(v) => set(x.k, { ...a, d: v })} /><SelectFolha titulo="Hora" aria-label="Hora" value={a.h} onChange={(e) => set(x.k, { ...a, h: e.target.value })}>{HORAS.map((h) => <option key={h}>{h}</option>)}</SelectFolha></div>;
          else ctl = <input id={id} className="input" type={x.pin ? 'password' : x.t === 'number' ? 'number' : 'text'} {...(x.pin ? { inputMode: 'numeric', maxLength: 6, autoComplete: 'off' } : x.t === 'number' ? { step: 'any', min: 0, inputMode: 'decimal' } : { autoComplete: 'off' })} value={a} onChange={(e) => set(x.k, e.target.value)} />;
          return <div className={`fg${err[x.k] ? ' has-err' : ''}`} key={x.k}><label htmlFor={id}>{x.l}{x.req ? ' *' : <span className="fm-opt"> (opcional)</span>}</label>{ctl}{x.h && <div className="fm-hint">{x.h}</div>}{err[x.k] && <div className="fm-err" style={{ display: 'flex' }}><span>{err[x.k]}</span></div>}</div>;
        })}
      </div>
      <div className="fm-foot"><button type="button" className="btn btn-ghost" onClick={fechar} disabled={busy}>Cancelar</button><button type="button" className="btn btn-primary u-flex1" onClick={guardar} disabled={busy}>{busy ? 'A guardar…' : 'Guardar'}</button></div>
    </Folha>
  );
}

// ── Uma secção: carrega, lista, e corre as acções (com confirmação onde o vanilla pedia) ─────────────────────────────────────────
export function Secao({ sec, semCabecalho }) {
  const [res, setRes] = useState(undefined), [erro, setErro] = useState(''), [form, setForm] = useState(null), [ver, setVer] = useState(null), [ocupado, setOcupado] = useState('');
  const [cartaz, setCartaz] = useState(null);
  const carregar = useCallback(() => {
    setErro('');
    if (!sec.load) return setRes({});
    sec.load().then((r) => setRes(r?.data ?? {})).catch((e) => { setErro(e?.message || 'Não foi possível carregar.'); setRes(null); });
  }, [sec]);
  useEffect(() => { setRes(undefined); carregar(); }, [carregar]);
  async function corre(chave, f, { recarregar = true, confirmar } = {}) {
    if (ocupado) return;
    if (confirmar && !await perguntar(confirmar)) return;
    setOcupado(chave);
    try { const r = await f(); if (r?.message) avisar(r.message, 'ok'); if (recarregar && !r?.semRecarregar) carregar(); }
    catch (e) { avisar(e?.message || 'Não foi possível concluir.', 'err'); }
    setOcupado('');
  }
  const botao = (b, k, cls = 'btn-soft') => <button key={k} type="button" className={`btn btn-sm ${b.danger ? 'btn-danger-soft' : cls}`} disabled={!!ocupado} onClick={() => {
    if (b.cartaz) return setCartaz(b.cartaz);
    if (b.form) return setForm(b.form);
    if (b.ver) return setVer({ titulo: b.l, pedido: b.ver });
    if (b.fn) return corre(k, b.fn, { confirmar: b.confirmar });
  }}>{b.l}</button>;
  const ico = ICO[sec.id] || 'sparkle', itens = res ? arr(res) : [];
  return (
    <div>
      {cartaz && <Cartaz dados={cartaz} comLoja fechar={() => setCartaz(null)} />}
      {!semCabecalho && <div className="mx-sec-hd"><span className="mx-sec-ico"><Icone n={ico} s={20} w={2} /></span><div className="mx-sec-t"><h2>{sec.title}</h2>{(sec.note || DESC[sec.id]) && <p>{sec.note || DESC[sec.id]}</p>}</div>{itens.length > 0 && sec.name && <span className="mx-sec-n">{itens.length}</span>}</div>}
      {(sec.create || sec.toolbar) && <div className="mx-bar">
        {sec.create && <button type="button" className="btn btn-sm btn-primary" onClick={() => setForm({ titulo: sec.create.l, campos: sec.create.campos, run: sec.create.run })}>＋ {sec.create.l}</button>}
        {(sec.toolbar || []).map((t) => botao(t, t.l))}
      </div>}
      {res === undefined ? <div className="mx-skel" aria-busy="true"><i /><i /><i /></div>
        : res === null ? <div className="bz-empty mx-empty"><h3>Não foi possível carregar</h3><p>{erro}</p><button type="button" className="btn btn-primary btn-sm" onClick={() => { setRes(undefined); carregar(); }}>Tentar de novo</button></div>
        : sec.kv === 'obj' ? <div className="card mx-card2"><Kv o={res} /></div>
        : sec.kv === 'prefs' ? <Prefs sec={sec} d={res} />
        : sec.kv === 'form' ? <Definicoes sec={sec} d={res} />
        : !sec.name ? null
        : !itens.length ? <div className="bz-empty mx-empty"><span className="mx-empty-ico"><Icone n={ico} s={28} w={1.7} /></span><h3>Nada por aqui ainda</h3><p>{sec.create ? 'Quando criar o primeiro, ele aparece aqui.' : 'Quando existirem novidades, aparecem aqui.'}</p>
          {sec.create && <button type="button" className="btn btn-primary btn-sm" onClick={() => setForm({ titulo: sec.create.l, campos: sec.create.campos, run: sec.create.run })}>{sec.create.l}</button>}</div>
        : <div className="mx-list">{itens.map((i, ix) => {
          const partes = String(sec.sub ? sec.sub(i) || '' : '').split(' · ').filter(Boolean), acoes = (sec.acoes ? sec.acoes(i) : []).filter(Boolean);
          return <div className="mx-item" key={i.id ?? ix} style={{ animationDelay: Math.min(ix, 8) * 30 + 'ms' }}>
            <div className="mx-item-top"><span className="mx-lead"><Icone n={ico} s={20} w={1.9} /></span>
              <div className="mx-item-t">{sec.estrelas && <Stars value={sec.estrelas(i)} />}<div className="mx-item-name">{String(sec.name(i) ?? '')}</div>{partes.length > 0 && <div className="mx-item-sub">{partes.map((p, n) => <span key={n}>{p}</span>)}</div>}</div>
              {sec.badge && sec.badge(i) ? <Tag v={sec.badge(i)} /> : null}</div>
            {acoes.length > 0 && <div className="mx-act">{acoes.map((a, n) => a.href ? <Link key={n} href={a.href} className="btn btn-sm btn-soft">{a.l}</Link> : botao(a, `${i.id ?? ix}:${a.l}`))}</div>}
          </div>;
        })}</div>}
      {form && <Formulario titulo={form.titulo} campos={form.campos} init={form.init} run={form.run} fechar={() => setForm(null)} aoGuardar={() => { setForm(null); carregar(); }} />}
      {ver && <Detalhe titulo={ver.titulo} pedido={ver.pedido} fechar={() => setVer(null)} />}
    </div>
  );
}
function Interruptor({ id, rotulo, marcado, aoMudar }) { return <label className="mx-pref" htmlFor={id}><span>{rotulo}</span><span className="switch"><input type="checkbox" id={id} checked={marcado} onChange={(e) => aoMudar(e.target.checked)} /><span className="switch__track" /><span className="switch__thumb" /></span></label>; }
function Prefs({ sec, d }) {
  const [p, setP] = useState(() => sec.prefs(d) || {});
  async function mudar(k, val) { setP((o) => ({ ...o, [k]: val })); try { await sec.savePref(k, val); avisar('Guardado.', 'ok'); } catch (e) { setP((o) => ({ ...o, [k]: !val })); avisar(e?.message || 'Não foi possível guardar.', 'err'); } }
  const ks = Object.entries(p).filter(([, x]) => typeof x === 'boolean');
  return <div className="card mx-card2">{ks.length ? ks.map(([k, x]) => <Interruptor key={k} id={'pf-' + k} rotulo={bonito(k)} marcado={x} aoMudar={(val) => mudar(k, val)} />) : <div className="u-caption">Sem preferências para mostrar.</div>}</div>;
}
function Definicoes({ sec, d }) {
  const cur = sec.prefs(d) || {}, [v, setV] = useState(() => Object.fromEntries(sec.fields.map((x) => [x.k, x.t === 'check' ? !!cur[x.k] : cur[x.k] ?? '']))), [busy, setBusy] = useState(false);
  async function guardar() {
    if (busy) return; setBusy(true);
    const b = {}; sec.fields.forEach((x) => { if (x.t === 'check') b[x.k] = !!v[x.k]; else if (v[x.k] !== '' && !Number.isNaN(Number(v[x.k]))) b[x.k] = Number(v[x.k]); });
    try { const r = await sec.save(b); avisar(r?.message || 'Guardado.', 'ok'); } catch (e) { avisar(e?.message || 'Não foi possível guardar.', 'err'); }
    setBusy(false);
  }
  return <div className="card mx-card2">{sec.fields.map((x) => x.t === 'check' ? <Interruptor key={x.k} id={'fs-' + x.k} rotulo={x.l} marcado={!!v[x.k]} aoMudar={(val) => setV({ ...v, [x.k]: val })} />
    : <div className="fg" key={x.k}><label htmlFor={'fs-' + x.k}>{x.l}</label><input className="input" id={'fs-' + x.k} type="number" step="any" min="0" inputMode="decimal" value={v[x.k]} onChange={(e) => setV({ ...v, [x.k]: e.target.value })} /></div>)}
    <button type="button" className="btn btn-primary btn-block" style={{ marginTop: 14 }} onClick={guardar} disabled={busy}>{busy ? 'A guardar…' : 'Guardar'}</button></div>;
}

const nrm = (s) => String(s || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
const permitido = (s, role) => s.role === 'any' || (s.role === 'SELLER' && !!role) || (s.role === 'ADMIN' && role === 'ADMIN');
export function MaisHub() {
  const { user } = useSession();
  const router = useRouter();
  // Atalhos do Menu/Perfil (goMais do vanilla): bz_mais_goto guarda a secção a abrir; é lido uma só vez.
  useEffect(() => {
    try { const g = sessionStorage.getItem('bz_mais_goto'); if (g) { sessionStorage.removeItem('bz_mais_goto'); if (SECOES.some((x) => x.id === g)) router.replace(`/mais/${g}`); } } catch {}
  }, [router]);
  const grupos = GRUPOS.filter(([r]) => r === 'any' || (r === 'SELLER' && !!user?.role) || (r === 'ADMIN' && user?.role === 'ADMIN'));
  const [g, setG] = useState('any'), [q, setQ] = useState('');
  const lista = useMemo(() => SECOES.filter((s) => s.role === g && permitido(s, user?.role) && (!q.trim() || nrm(s.title + ' ' + (DESC[s.id] || '')).includes(nrm(q)))), [g, q, user]);
  return (
    <div>
      {grupos.length > 1 && <div className="mx-seg" role="tablist">{grupos.map(([r, l]) => <button key={r} type="button" role="tab" aria-selected={r === g} className={`mx-seg-b ${r === g ? 'on' : ''}`} onClick={() => { setG(r); setQ(''); }}>{l}</button>)}</div>}
      <input className="input" type="search" aria-label="Procurar funcionalidades" placeholder="Procurar" autoComplete="off" value={q} onChange={(e) => setQ(e.target.value)} style={{ margin: '10px 0' }} />
      <div className="mx-hub">{lista.length ? lista.map((s) => <Link key={s.id} href={`/mais/${s.id}`} className="mx-card"><span className="mx-ico"><Icone n={ICO[s.id] || 'sparkle'} s={20} w={2} /></span><span className="mx-card-t"><b>{s.title}</b>{DESC[s.id] && <small>{DESC[s.id]}</small>}</span><span className="mx-go"><Icone n="chevronRight" s={16} w={2.4} /></span></Link>)
        : <div className="bz-empty mx-empty" style={{ gridColumn: '1/-1' }}><h3>Nenhuma funcionalidade encontrada</h3><p>Tente outras palavras.</p></div>}</div>
    </div>
  );
}
export function MaisSecao({ id }) {
  const { user } = useSession();
  const sec = SECOES.find((s) => s.id === id);
  if (!sec || !permitido(sec, user?.role)) return <div className="empty"><h3>Funcionalidade não encontrada</h3><p><Link href="/mais">Ver todas</Link></p></div>;
  return <div><p style={{ margin: '0 0 10px' }}><Link href="/mais" className="btn btn-sm btn-soft"><Icone n="chevronLeft" s={14} w={2.4} /> Todas</Link></p><Secao key={sec.id} sec={sec} /></div>;
}
void A;
