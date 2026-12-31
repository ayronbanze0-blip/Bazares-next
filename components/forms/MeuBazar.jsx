'use client';
import { useHistorico } from '@/lib/historico';
import CampoCor from '@/components/ui/CampoCor';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import { request } from '@/lib/api';
import { comprimir } from '@/lib/imagem';
import { CATS } from '@/lib/categorias';
import { cld, logoDaLoja, mt, timeAgo } from '@/lib/format';
import { qrSvg } from '@/lib/qr';
import { avisar } from '@/lib/avisos';
import { criarMapaPin, erroGeo, posicaoActual, procurarLugares } from '@/lib/mapa';
import { useSession } from '@/lib/session';
import Icone from '@/components/Icone';
import Stars from '@/components/Stars';
import Camada from '@/components/ui/Camada';
import SelectFolha from '@/components/ui/SelectFolha';
import { EscolhaVoz, GrelhaEstilos } from '@/components/forms/EscolhaEstilo';
import { estiloDe, ofertaDe, primeiroNome } from '@/lib/estilos';

// O meu Bazar (porta de my-bazar.html): painel da loja, assistente "Criar Bazar" em 4 passos, edição com mapa e banner Premium,
// gráfico de vendas, nível da loja, link/QR. Sem dinheiro a mover: só lê e grava os dados da loja.
const SITE = process.env.NEXT_PUBLIC_SITE_URL || 'https://bazares.pages.dev';
const BW_KEY = 'bz_bazar_draft'; // mesma chave do vanilla: o rascunho antigo continua a abrir
const digitosTel = (v) => String(v || '').replace(/\D/g, '').replace(/^258/, '');
const dataCurta = (d) => (d ? new Date(d).toLocaleDateString('pt-MZ', { day: '2-digit', month: 'short', year: 'numeric' }) : '');
const lerRasc = () => { try { return JSON.parse(localStorage.getItem(BW_KEY) || 'null') || {}; } catch { return {}; } };
const gravarRasc = (o) => { try { localStorage.setItem(BW_KEY, JSON.stringify(o)); } catch {} };
const limparRasc = () => { try { localStorage.removeItem(BW_KEY); } catch {} };
const ERR = { nome: 'Escreva o nome (mínimo 3 letras).', cat: 'Escolha uma categoria.', tel: 'Número inválido. Exemplo: 84 676 1897.' };
const validarCampos = (f) => ({ name: f.name.trim().length < 3 ? ERR.nome : '', category: f.category ? '' : ERR.cat, phone: (() => { const d = digitosTel(f.phone); return d && !/^8\d{8}$/.test(d) ? ERR.tel : ''; })() });
const MEDALHA = <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><circle cx="12" cy="8" r="7" /><polyline points="8.21 13.89 7 23 12 20 17 23 15.79 13.88" /></svg>;

// ── Série dos últimos 30 dias (sem dependências; SVG simples) ──────────────────────────────────────────────
const chaveDia = (d) => { const x = new Date(d); return `${x.getFullYear()}-${String(x.getMonth() + 1).padStart(2, '0')}-${String(x.getDate()).padStart(2, '0')}`; };
function serie30(linhas) {
  const por = {};
  (linhas || []).forEach((r) => { if (!r?.date) return; const k = String(r.date).length <= 10 ? String(r.date) : chaveDia(r.date); por[k] = (por[k] || 0) + (Number(r.total) || 0); });
  const t = new Date(); t.setHours(12, 0, 0, 0);
  return Array.from({ length: 30 }, (_, i) => { const d = new Date(t); d.setDate(t.getDate() - (29 - i)); const k = chaveDia(d); return { date: k, total: por[k] || 0 }; });
}
// Só ENTREGUE conta como venda (estados reais do backend).
const encomendasParaLinhas = (os) => (os || []).filter((o) => o && String(o.status || '') === 'ENTREGUE').map((o) => {
  let total = Number(o.total ?? o.totalAmount ?? o.amount);
  if (!Number.isFinite(total)) total = (o.items || []).reduce((s, i) => s + (Number(i.price) || 0) * (Number(i.qty || i.quantity) || 1), 0);
  return { date: o.deliveredAt || o.createdAt, total: total || 0 };
});
function Grafico({ dados }) {
  if (!dados || dados.length < 2) return null;
  const W = 600, H = 120, pX = 6, pT = 10, pB = 8, v = dados.map((d) => d.total || 0), max = Math.max(...v, 0), topo = max > 0 ? max : 1;
  const passo = (W - pX * 2) / (v.length - 1), y = (n) => H - pB - (n / topo) * (H - pT - pB);
  const pts = v.map((n, i) => `${(pX + i * passo).toFixed(1)},${y(n).toFixed(1)}`);
  return (
    <div>
      <svg viewBox={`0 0 ${W} ${H}`} style={{ width: '100%', height: 110, display: 'block' }} preserveAspectRatio="none" role="img" aria-label="Vendas dos últimos 30 dias">
        <defs><linearGradient id="mbGrad" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="var(--b-500)" stopOpacity=".22" /><stop offset="100%" stopColor="var(--b-500)" stopOpacity="0" /></linearGradient></defs>
        {[0, .5, 1].map((f) => { const yy = (H - pB - f * (H - pT - pB)).toFixed(1); return <line key={f} x1="0" x2={W} y1={yy} y2={yy} stroke="var(--t4,#9CA3AF)" strokeOpacity={f === 0 ? .45 : .16} strokeWidth="1" vectorEffect="non-scaling-stroke" strokeDasharray={f === 0 ? undefined : '3 4'} />; })}
        {max > 0 && <polygon points={`${pX},${H - pB} ${pts.join(' ')} ${W - pX},${H - pB}`} fill="url(#mbGrad)" />}
        <polyline points={pts.join(' ')} fill="none" stroke="var(--b-500)" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" vectorEffect="non-scaling-stroke" />
      </svg>
      <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 'var(--fs-meta)', color: 'var(--t4)', marginTop: 2 }}>
        <span>{dataCurta(dados[0].date)}</span><span>{max > 0 ? 'Pico ' + mt(max) : 'Sem vendas ainda'}</span><span>{dataCurta(dados[dados.length - 1].date)}</span>
      </div>
    </div>
  );
}

function Nivel({ g }) {
  const pct = Math.max(0, Math.min(100, Math.round(((g.pointsIntoLevel || 0) / (g.pointsForNextLevel || 1)) * 100))), R = 27, C = 2 * Math.PI * R;
  return (
    <div className="mission-card" style={{ display: 'flex' }}>
      <div className="mission-ring">
        <svg width="64" height="64" viewBox="0 0 64 64"><circle cx="32" cy="32" r={R} fill="none" stroke="var(--surf2)" strokeWidth="6" /><circle cx="32" cy="32" r={R} fill="none" stroke="var(--a-500)" strokeWidth="6" strokeLinecap="round" strokeDasharray={`${(pct / 100) * C} ${C}`} /></svg>
        <div className="mission-ring-num"><b>{g.level}</b><span>nível</span></div>
      </div>
      <div className="mission-list">
        {(g.challenges || []).map((c, i) => <div key={i} className={`mission-row ${c.completed ? 'done' : ''}`}><div className="mission-check">{c.completed && <Icone n="check" s={10} w={3} />}</div><b>{c.label}</b><em>+{c.points}</em></div>)}
      </div>
    </div>
  );
}

// ── Mapa com pin + autocomplete de morada ──────────────────────────────────────────────────────────────────
function Localizacao({ loc, setLoc, pos, setPos }) {
  const el = useRef(null), mapa = useRef(null), pend = useRef(null);
  const [estado, setEstado] = useState(''), [semMapa, setSemMapa] = useState(false), [sug, setSug] = useState([]), [aObter, setAObter] = useState(false);
  const tm = useRef(null), ctl = useRef(null);
  const marcar = useCallback((lat, lng) => {
    setPos({ lat, lng });
    if (mapa.current) { mapa.current.mover(lat, lng); setEstado('Localização definida no mapa.'); } else { pend.current = { lat, lng }; setEstado('Localização guardada (o mapa ainda está a carregar).'); }
  }, [setPos]);
  useEffect(() => {
    let vivo = true;
    criarMapaPin(el.current, { arrastavel: true, ...(pos ? { lat: pos.lat, lng: pos.lng } : {}) }).then((m) => {
      if (!vivo) return m.remover();
      mapa.current = m; m.aoSoltar(({ lat, lng }) => { setPos({ lat, lng }); setEstado('Localização definida no mapa.'); });
      if (pend.current) { m.mover(pend.current.lat, pend.current.lng); pend.current = null; }
    }).catch(() => vivo && setSemMapa(true));
    return () => { vivo = false; mapa.current?.remover(); mapa.current = null; clearTimeout(tm.current); ctl.current?.abort(); };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  function digitar(v) {
    setLoc(v); clearTimeout(tm.current); ctl.current?.abort();
    if (v.trim().length < 3) return setSug([]);
    tm.current = setTimeout(() => { ctl.current = new AbortController(); procurarLugares(v.trim(), { sinal: ctl.current.signal }).then(setSug).catch(() => {}); }, 550);
  }
  async function usarMinha() {
    setAObter(true); setEstado('A obter a sua localização...');
    try { const p = await posicaoActual(); marcar(p.lat, p.lng); } catch (e) { setEstado(''); avisar(erroGeo(e), 'warn', 5000); }
    setAObter(false);
  }
  return (
    <>
      <div className="fg" style={{ position: 'relative' }}>
        <label htmlFor="bz-loc">Localização</label>
        <input id="bz-loc" className="input" autoComplete="off" maxLength={120} placeholder="Ex: Maputo, Malhangalene" value={loc} onChange={(e) => digitar(e.target.value)} />
        {sug.length > 0 && (
          <div role="listbox" style={{ position: 'absolute', left: 0, right: 0, zIndex: 50, background: 'var(--surf)', border: '1px solid var(--brd2)', borderRadius: 10, marginTop: 4, maxHeight: 220, overflow: 'auto', boxShadow: '0 8px 24px rgba(0,0,0,.18)' }}>
            {sug.map((s, i) => <div key={i} role="option" aria-selected="false" tabIndex={0} style={{ padding: '10px 12px', fontSize: 13, cursor: 'pointer', borderBottom: '1px solid var(--brd)' }}
              onClick={() => { setLoc(s.nome); setSug([]); marcar(s.lat, s.lng); }} onKeyDown={(e) => e.key === 'Enter' && (setLoc(s.nome), setSug([]), marcar(s.lat, s.lng))}>{s.nome}</div>)}
          </div>
        )}
      </div>
      <div className="fg">
        <label>Ponto exacto no mapa <span style={{ textTransform: 'none', fontWeight: 400, color: 'var(--t4)' }}>(opcional)</span></label>
        <button type="button" className="btn btn-soft btn-sm u-mb-4" onClick={usarMinha} disabled={aObter}><Icone n="pin" s={14} w={2} /> Usar a minha localização</button>
        <div style={{ fontSize: 'var(--fs-meta)', color: 'var(--t4)', marginBottom: 6 }} aria-live="polite">{estado}</div>
        {semMapa ? <div style={{ padding: 14, fontSize: 'var(--fs-sm)', color: 'var(--t4)', textAlign: 'center' }}>Não foi possível carregar o mapa (verifique a sua ligação à internet). A sua localização continua a ser guardada normalmente.</div>
          : <div ref={el} style={{ width: '100%', height: 175, borderRadius: 'var(--r)', background: 'var(--n-100)' }} />}
      </div>
    </>
  );
}

const Folha = ({ titulo, fechar, children }) => <Camada variante="sheet" titulo={titulo} fechar={fechar}>{children}</Camada>;
const Linha = ({ id, rotulo, erro, hint, children }) => <div className={`fg${erro ? ' has-err' : ''}`}><label htmlFor={id}>{rotulo}</label>{children}{erro && <div className="bw-err"><span>{erro}</span></div>}{hint && <div className="bw-hint">{hint}</div>}</div>;
const Telefone = ({ valor, aoMudar, erro }) => <Linha id="bz-phone" rotulo="Telefone / WhatsApp" erro={erro} hint="Recomendado: os clientes contactam-no por WhatsApp."><div className="bw-prefix"><span>+258</span><input id="bz-phone" type="tel" inputMode="tel" autoComplete="tel" placeholder="84 676 1897" value={valor} onChange={(e) => aoMudar(e.target.value)} /></div></Linha>;
const Categorias = ({ valor, aoMudar }) => <SelectFolha titulo="Categoria" id="bz-cat" className="input" value={valor} onChange={(e) => aoMudar(e.target.value)}><option value="">Escolha uma categoria</option>{CATS.map((c) => <option key={c.l} value={c.l}>{c.l}</option>)}</SelectFolha>;

// ── Assistente "Criar Bazar": 4 passos, numa folha ──────────────────────────────────────────────────
function FolhaCriar({ fechar, aoCriar, user, inicial }) {
  const r = useMemo(() => lerRasc(), []);
  const [estilo, setEstilo] = useState(inicial || r.estilo || ''), [voz, setVoz] = useState(r.voz || '');
  const est = estiloDe({ estilo });
  const [passo, setPasso] = useState(1), [erros, setErros] = useState({}), [busy, setBusy] = useState(false), [erroGeral, setErroGeral] = useState('');
  const [f, setF, barraF, baseF] = useHistorico({ name: r.name || '', category: r.cat || '', description: r.desc || '', location: r.loc ?? user?.location ?? '', phone: digitosTel(r.phone ?? user?.phone ?? '') });
  const [pos, setPos] = useState(null);
  const unica = useRef(false);
  const mudar = (k) => (v) => { const nf = { ...f, [k]: typeof v === 'string' ? v : v.target.value }; setF(nf); gravarRasc({ name: nf.name, cat: nf.category, desc: nf.description, loc: nf.location, phone: nf.phone, estilo, voz }); if (erros[k === 'phone' ? 'phone' : k]) setErros({ ...erros, [k]: validarCampos(nf)[k] || '' }); };
  const validar = (p) => { const e = validarCampos(f); const so = p === 2 ? { name: e.name, category: e.category } : p === 3 ? { phone: e.phone } : {}; setErros(so); return Object.values(so).every((x) => !x); };
  const guardar = (extra) => gravarRasc({ ...lerRasc(), ...extra });
  const escolherEstilo = (k) => { setEstilo(k); guardar({ estilo: k }); };
  // Falar em nome próprio preenche o nome; a categoria vem sugerida pelo tipo. Nada do que a pessoa escreveu é apagado.
  const escolherVoz = (v) => { setVoz(v); guardar({ voz: v }); };
  function seguinte() {
    if (passo === 1) {
      if (!estilo) return avisar('Escolha o que faz.', 'warn');
      const nf = { ...f, category: f.category || est.categoria };
      setF(nf); guardar({ cat: nf.category });
      return setPasso(2);
    }
    if (!validar(passo)) return avisar('Reveja os campos assinalados.', 'warn');
    if (passo === 2 && !voz) return avisar('Escolha como quer falar.', 'warn');
    if (passo < 4) return setPasso(passo + 1);
    criar();
  }
  async function criar() {
    if (busy || unica.current) return;
    unica.current = true; setBusy(true); setErroGeral('');
    const body = { name: f.name.trim(), category: f.category, description: f.description.trim(), location: f.location.trim(), phone: f.phone.trim(), estilo, voz };
    if (pos) { body.latitude = pos.lat; body.longitude = pos.lng; }
    try { await request('POST', '/bazars', { body }); limparRasc(); avisar('Bazar criado.', 'ok'); aoCriar(); }
    catch (e) { unica.current = false; setBusy(false); setErroGeral(e?.message || 'Não foi possível criar o Bazar.'); }
  }
  const cat = f.category, nr = (rot, val, st) => <div className="bw-rv" key={rot}><div className="bw-rv-main"><small>{rot}</small><b>{val || <span style={{ color: 'var(--t4)', fontWeight: 500 }}>Não indicado</span>}</b></div><button type="button" onClick={() => setPasso(st)}>Alterar</button></div>;
  return (
    <Folha titulo="Criar Bazar" fechar={fechar}>{barraF}
      <div className="bw-bar" aria-hidden="true">{[1, 2, 3, 4].map((n) => <i key={n} className={n <= passo ? 'on' : ''} />)}</div>
      {erroGeral && <p className="alert a-err" role="alert">{erroGeral}</p>}
      {passo === 1 && (
        <div className="bw-step on">
          <div className="bw-kick">Passo 1 de 4</div><div className="bw-title">{primeiroNome(user?.name) ? `${primeiroNome(user.name)}, o que faz?` : 'O que faz?'}</div><div className="bw-sub">Não precisa de ser loja. Escolha o que mais se parece consigo.</div>
          <GrelhaEstilos valor={estilo} aoEscolher={escolherEstilo} />
        </div>
      )}
      {passo === 2 && (
        <div className="bw-step on">
          <div className="bw-kick">Passo 2 de 4</div><div className="bw-title">Como se chama?</div><div className="bw-sub">O nome da loja, companhia ou estabelecimento é o que as pessoas vêem na sua página.</div>
          <Linha id="bz-name" rotulo="Nome da loja, companhia ou estabelecimento *" erro={erros.name}><input id="bz-name" className="input" maxLength={60} autoComplete="off" placeholder={`Ex: ${est?.exNome || ''}`} value={f.name} onChange={mudar('name')} autoFocus /></Linha>
          <Linha id="bz-cat" rotulo="Categoria *" erro={erros.category}><Categorias valor={cat} aoMudar={mudar('category')} /></Linha>
          <Linha id="bz-desc" rotulo="Descrição (opcional)"><textarea id="bz-desc" className="input" rows={3} maxLength={300} placeholder={`Ex: ${est?.exDesc || ''}`} value={f.description} onChange={mudar('description')} /><div className="field-counter">{f.description.length}/300</div></Linha>
          <div className="bw-title">Como quer falar?</div><div className="bw-sub">Pode mudar quando quiser, e em cada publicação.</div>
          <EscolhaVoz valor={voz} aoEscolher={escolherVoz} nome={user?.name} estabelecimento={f.name} />
        </div>
      )}
      {passo === 3 && (
        <div className="bw-step on">
          <div className="bw-kick">Passo 3 de 4</div><div className="bw-title">Onde o encontram</div><div className="bw-sub">O bairro e o WhatsApp ajudam quem está perto a falar consigo.</div>
          <Localizacao loc={f.location} setLoc={mudar('location')} pos={pos} setPos={setPos} />
          <Telefone valor={f.phone} aoMudar={mudar('phone')} erro={erros.phone} />
        </div>
      )}
      {passo === 4 && (
        <div className="bw-step on">
          <div className="bw-kick">Passo 4 de 4</div><div className="bw-title">Rever e criar</div><div className="bw-sub">Confirme os dados. Pode alterá-los depois em Editar Bazar.</div>
          <div className="bw-review">{nr('O que faz', est?.t, 1)}{nr('Nome do estabelecimento', f.name.trim(), 2)}{nr('Quem fala', voz === 'EU' ? user?.name || 'Eu, em pessoa' : f.name.trim(), 2)}{nr('Categoria', cat, 2)}{nr('Descrição', f.description.trim(), 2)}{nr('Localização', f.location.trim() ? f.location.trim() + (pos ? ' · marcada no mapa' : '') : '', 3)}{nr('WhatsApp', f.phone.trim() ? '+258 ' + f.phone.trim() : '', 3)}</div>
          <p className="bw-terms">Ao criar o Bazar aceita as <Link href="/regras-vendedor">regras para vendedores</Link>.</p>
        </div>
      )}
      <div className="bw-foot">
        <button type="button" className="btn btn-ghost" onClick={() => (passo === 1 ? fechar() : setPasso(passo - 1))} disabled={busy}>{passo === 1 ? 'Cancelar' : 'Voltar'}</button>
        <button type="button" className="btn btn-primary u-flex1" onClick={seguinte} disabled={busy}>{busy ? 'A criar…' : passo === 4 ? 'Criar Bazar' : 'Continuar'}</button>
      </div>
    </Folha>
  );
}

// ── Editar Bazar: identidade, localização com mapa, contacto e banner promocional (Premium) ────────────────
function FolhaEditar({ b, user, fechar, aoGuardar }) {
  const prem = !!user?.isPremium;
  const [f, setF, barraF, baseF] = useHistorico({ name: b.name || '', category: b.category || '', description: b.description || '', location: b.location || '', phone: String(b.phone || '').replace(/^\+?258\s*/, '') });
  const [promo, setPromo] = useState({ title: b.promoTitle || '', sub: b.promoSubtitle || '', color: b.promoColor || '#00B4FF' });
  const [pos, setPos] = useState(b.latitude != null && b.longitude != null ? { lat: Number(b.latitude), lng: Number(b.longitude) } : null);
  const [erros, setErros] = useState({}), [busy, setBusy] = useState(false), [erro, setErro] = useState('');
  const [estilo, setEstilo] = useState(b.estilo || ''), [voz, setVoz] = useState(b.voz || '');
  const set = (k) => (v) => setF((o) => ({ ...o, [k]: typeof v === 'string' ? v : v.target.value }));
  async function guardar() {
    const e = validarCampos(f); setErros(e);
    if (Object.values(e).some(Boolean)) return avisar('Reveja os campos assinalados.', 'warn');
    if (busy) return;
    setBusy(true); setErro('');
    const body = { name: f.name.trim(), category: f.category, description: f.description.trim(), location: f.location.trim(), phone: f.phone.trim(), ...(estilo && { estilo }), ...(voz && { voz }) };
    if (pos) { body.latitude = pos.lat; body.longitude = pos.lng; }
    if (prem) { body.promoTitle = promo.title.trim(); body.promoSubtitle = promo.sub.trim(); body.promoColor = promo.color || ''; }
    try { await request('PUT', '/bazars/me', { body }); avisar('Bazar actualizado.', 'ok'); await aoGuardar(); }
    catch (er) { setBusy(false); setErro(er?.message || 'Não foi possível guardar.'); }
  }
  return (
    <Folha titulo="Editar Bazar" fechar={fechar}>{barraF}
      {erro && <p className="alert a-err" role="alert">{erro}</p>}
      <div className="fm-body">
        <div className="fm-sec">O que faz</div>
        <GrelhaEstilos valor={estilo} aoEscolher={setEstilo} />
        <div className="fm-sec">Identidade</div>
        <Linha id="bz-name" rotulo="Nome da loja, companhia ou estabelecimento *" erro={erros.name}><input id="bz-name" className="input" maxLength={60} autoComplete="off" value={f.name} onChange={set('name')} /></Linha>
        <Linha id="bz-cat" rotulo="Categoria *" erro={erros.category}><Categorias valor={f.category} aoMudar={set('category')} /></Linha>
        <Linha id="bz-desc" rotulo="Descrição (opcional)"><textarea id="bz-desc" className="input" rows={3} maxLength={300} value={f.description} onChange={set('description')} /><div className="field-counter">{f.description.length}/300</div></Linha>
        <div className="fm-sec">Quem fala</div>
        <EscolhaVoz valor={voz} aoEscolher={setVoz} nome={user?.name} estabelecimento={f.name} />
        <div className="fm-sec">Localização</div>
        <Localizacao loc={f.location} setLoc={set('location')} pos={pos} setPos={setPos} />
        <div className="fm-sec">Contacto</div>
        <Telefone valor={f.phone} aoMudar={set('phone')} erro={erros.phone} />
        {prem ? (
          <div style={{ borderTop: '1px solid var(--brd)', margin: '14px 0 10px', paddingTop: 14 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontWeight: 700, fontSize: 'var(--fs-sm)', marginBottom: 10, color: 'var(--a-500)' }}><Icone n="sparkle" s={15} w={2} /> Banner promocional (Premium)</div>
            <Linha id="bz-pt" rotulo="Título"><input id="bz-pt" className="input" maxLength={60} placeholder="Ex: Promoção de Julho!" value={promo.title} onChange={(e) => setPromo({ ...promo, title: e.target.value })} /></Linha>
            <Linha id="bz-ps" rotulo="Subtítulo"><input id="bz-ps" className="input" maxLength={100} placeholder="Ex: 10% de desconto em todos os produtos" value={promo.sub} onChange={(e) => setPromo({ ...promo, sub: e.target.value })} /></Linha>
            <Linha id="bz-pc" rotulo="Cor de fundo"><CampoCor id="bz-pc" value={promo.color || ''} onChange={(c) => setPromo({ ...promo, color: c })} /></Linha>
          </div>
        ) : <div style={{ borderTop: '1px solid var(--brd)', margin: '14px 0 0', paddingTop: 14, fontSize: 'var(--fs-sm)', color: 'var(--t3)' }}>Banner promocional personalizado é uma funcionalidade Premium. <Link href="/premium" style={{ fontWeight: 700, color: 'var(--grn)' }}>Saber mais</Link></div>}
      </div>
      <div className="fm-foot"><button type="button" className="btn btn-ghost" onClick={fechar} disabled={busy}>Cancelar</button><button type="button" className="btn btn-primary u-flex1" onClick={guardar} disabled={busy}>{busy ? 'A guardar…' : 'Guardar alterações'}</button></div>
    </Folha>
  );
}

function Onboarding({ criar, user }) {
  const Card = ({ cl, ic, t, s }) => <div className="ob-card"><span className={`ob-ico ob-ico--${cl}`}><Icone n={ic} s={17} w={2} /></span><b>{t}</b><span>{s}</span></div>;
  const eu = primeiroNome(user?.name);
  return (
    <div className="ob reveal">
      <section className="ob-hero">
        <span className="ob-pill"><Icone n="users" s={13} w={2.2} /> O seu lugar no Sokofy</span>
        <h1>{eu ? `${eu}, mostre o que faz` : 'Mostre o que faz'}</h1><p>Loja, banca, salão, oficina, machamba ou só o seu talento. Crie o seu Bazar e fale com as pessoas à sua maneira.</p>
        <div className="ob-chips"><span><Icone n="check" s={13} w={2.6} />Gratuito</span><span><Icone n="check" s={13} w={2.6} />Poucos minutos</span></div>
      </section>
      <h2 className="ob-h">Toque no que mais se parece consigo</h2>
      <GrelhaEstilos aoEscolher={criar} />
      <h2 className="ob-h">O que ganha</h2>
      <div className="ob-grid">
        <Card cl="g" ic="share" t="Página com link e QR" s="Partilhe no WhatsApp ou cole na porta." /><Card cl="o" ic="megaphone" t="Posts, fotos e reels" s="Conte o que está a fazer." />
        <Card cl="b" ic="chat" t="Conversa directa" s="As pessoas falam consigo." /><Card cl="p" ic="wallet" t="Pagamentos seguros" s="Se vender, recebe na carteira." />
      </div>
    </div>
  );
}

// Para quem presta serviços ou só partilha: publicar primeiro, números de vendas fora do caminho.
function Compor({ b, user }) {
  const e = estiloDe(b), eu = primeiroNome(user?.name), servicos = ofertaDe(b) === 'servicos';
  return (
    <div className="card es-compor u-mb-16">
      <Link href="/anuncios/novo">{e?.pergunta || 'O que quer partilhar'}{eu ? `, ${eu}` : ''}?</Link>
      <div>
        <Link className="btn btn-soft btn-sm" href="/reels/novo"><Icone n="camera" s={14} w={2} /> Reel</Link>
        <Link className="btn btn-soft btn-sm" href="/historias/nova"><Icone n="plus" s={14} w={2} /> História</Link>
        <Link className="btn btn-soft btn-sm" href={servicos ? '/servicos/novo' : '/novo-produto'}><Icone n={servicos ? 'tools' : 'box'} s={14} w={2} /> {servicos ? 'Serviço' : 'Produto'}</Link>
      </div>
    </div>
  );
}

function Painel({ b, x, user, editar, enviarFoto, busy }) {
  const s = b.seller || {}, rating = s.rating || 0, nAval = s.ratingCount || 0, vendasMes = b.monthlySales || 0;
  const tier = String(b.badge?.tier || 'BRONZE').toUpperCase(), cls = tier.toLowerCase(), meta = tier === 'OURO' ? null : tier === 'PRATA' ? 51 : 30;
  const pct = meta === null ? 100 : Math.round(Math.min(100, (vendasMes / meta) * 100));
  const prox = tier === 'OURO' ? null : b.nextTier || { needed: Math.max(0, meta - vendasMes), label: tier === 'PRATA' ? 'Ouro' : 'Prata' };
  const slug = b.slug || b.id, url = `${SITE}/loja/${slug}`, total = b.monthlySalesTotal;
  const maisVisto = x.produtos.length ? [...x.produtos].sort((p, q) => (q.views || 0) - (p.views || 0))[0] : null;
  const esgotados = x.produtos.filter((p) => p.stock <= 0).length, novas = b._count?.pendingOrders;
  const logo = logoDaLoja(b), logoIn = useRef(null), capaIn = useRef(null);
  const vendas = ofertaDe(b) === 'produtos' || (b._count?.products || 0) > 0; // medalhas, stock e vendas: para quem tem produtos
  const [copiado, setCopiado] = useState(false);
  const qr = useMemo(() => { try { return qrSvg(url, { size: 180 }); } catch { return ''; } }, [url]);
  const Avatar = ({ n }) => <div className="avatar-edit-wrap" role="button" tabIndex={0} title="Alterar foto da loja" onClick={() => logoIn.current?.click()} onKeyDown={(e) => e.key === 'Enter' && logoIn.current?.click()}>
    {logo ? <img src={cld(logo, 96)} alt="" width={n} height={n} style={{ width: n, height: n, borderRadius: '50%', objectFit: 'cover' }} /> : <span className="nx-av" style={{ width: n, height: n }} aria-hidden="true">{(b.name || '?').charAt(0).toUpperCase()}</span>}
    <div className="avatar-edit-badge"><Icone n="camera" s={11} w={2.2} /></div></div>;
  async function copiar() { try { await navigator.clipboard.writeText(url); setCopiado(true); avisar('Link copiado.', 'ok'); setTimeout(() => setCopiado(false), 2000); } catch { avisar('Não foi possível copiar.', 'err'); } }
  function descarregarQr() { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([qr], { type: 'image/svg+xml' })); a.download = `qrcode-${slug}.svg`; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 4000); }
  function imprimirQr() {
    if (navigator.share && /Android|iPhone|iPad/i.test(navigator.userAgent) && !window.open) return navigator.share({ title: 'QR da loja', text: `QR code de ${b.name} — Sokofy`, url });
    const w = window.open('', '_blank', 'width=420,height=560');
    if (!w) { navigator.share?.({ title: 'QR da loja', text: `QR code de ${b.name} — Sokofy`, url }).catch(() => {}); return; }
    const nome = String(b.name || '').replace(/[<>&]/g, '');
    w.document.write(`<!DOCTYPE html><html><head><title>QR da loja</title><style>body{font-family:sans-serif;display:flex;flex-direction:column;align-items:center;justify-content:center;height:100vh;margin:0;gap:14px}svg{width:280px;height:280px}h3{margin:0;font-size:20px}p{margin:0;font-size:13px;color:#666}</style></head><body>${qr}<h3>${nome}</h3><p>Digitalize para visitar a loja no Sokofy</p></body></html>`);
    w.document.close(); w.onload = () => { w.focus(); setTimeout(() => w.print(), 400); };
  }
  const Atalho = ({ href, ic, t }) => <Link href={href} className="mb-short-row"><span className="mb-short-ico"><Icone n={ic} s={16} /></span><span>{t}</span><i><Icone n="chevronRight" s={16} w={2.2} /></i></Link>;
  return (
    <>
      <input ref={logoIn} type="file" accept="image/jpeg,image/png,image/webp" hidden onChange={(e) => enviarFoto('logo', 800, e)} />
      <input ref={capaIn} type="file" accept="image/jpeg,image/png,image/webp" hidden onChange={(e) => enviarFoto('banner', 2048, e)} />
      {!vendas && <Compor b={b} user={user} />}
      <div className="mb-idcard reveal">
        <button type="button" className="mb-idcard-gear" onClick={editar} title="Editar Bazar" aria-label="Editar Bazar"><Icone n="settings" s={18} /></button>
        <div className="mb-idcard-top">
          <Avatar n={52} />
          <div className="u-flex1-min0">
            <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}><span className="mb-idcard-name">{b.name}</span>{b.verified && <span title="Loja verificada"><Icone n="check" s={15} w={3} /></span>}</div>
            <Link href={`/loja/${slug}`} className="mb-idcard-link">Ver a minha página <Icone n="arrowRight" s={12} w={2.6} /></Link>
          </div>
        </div>
        {vendas && <>
        <div className="mb-idcard-medal">
          <div className={`mb-medal-badge tier-${cls}`}>{MEDALHA}</div>
          <div className="u-flex1-min0"><div className="mb-idcard-medal-lbl">Medalha {b.badge?.label || 'Bronze'}</div><div className="medal-track" style={{ marginTop: 5 }}><div className={`medal-track-fill medal-fill-${cls}`} style={{ width: `${pct}%` }} /></div></div>
          <span className="mb-medal-pct" style={{ color: '#fff' }}>{pct}%</span>
        </div>
        <div className="mb-idcard-sub">{prox ? <>Faltam <strong>{prox.needed}</strong> venda{prox.needed === 1 ? '' : 's'} para {prox.label}</> : 'Nível máximo atingido — parabéns!'}</div>
        </>}

      </div>

      {vendas && <>
      <div className="mb-stats3 reveal">
        <div className="mb-stat3"><div className="val">{b._count?.products || 0}</div><div className="lbl">Produtos</div></div>
        <div className="mb-stat3"><div className="val">{b._count?.orders || 0}</div><div className="lbl">Encomendas{novas ? <> <span className="mb-stat3-delta">+{novas} novas</span></> : null}</div></div>
        <div className="mb-stat3"><div className="val">{mt(total || 0)}</div><div className="lbl">Vendas do mês</div></div>
      </div>

      <div className="card reveal u-mb-16">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 4 }}><h4 className="u-m0">Vendas últimos 30 dias</h4><Link href="/financas" className="mb-link-btn">Ver relatório <Icone n="arrowRight" s={11} w={2.6} /></Link></div>
        <div id="mb-chart-total" style={{ fontSize: 'var(--fs-h1)', fontWeight: 900, letterSpacing: '-.02em', marginBottom: 8 }}>{mt(x.totalGrafico ?? total ?? 0)}</div>
        <Grafico dados={x.serie} />
      </div>
      </>}

      <div className="mb-metrics reveal">
        <div className="mb-metric"><div className="mb-metric-ico" style={{ background: 'var(--b-50)', color: 'var(--b-600)' }}><Icone n="heart" s={15} /></div><div><div className="val">{x.seguidores ?? 0}</div><div className="lbl">Seguidores</div></div></div>
        <div className="mb-metric"><div className="mb-metric-ico" style={{ background: 'var(--grn-bg)', color: 'var(--grn)' }}><Icone n="chat" s={15} /></div><div><div className="val">{(b.responseRate || 0) + '%'}</div><div className="lbl">Respostas</div></div></div>
        <div className="mb-metric"><div className="mb-metric-ico" style={{ background: 'var(--blu-bg)', color: 'var(--blu)' }}><Icone n="envelope" s={15} /></div><div><div className="val">{x.naoLidas}</div><div className="lbl">{x.naoLidas ? 'Não lidas' : 'Mensagens'}</div></div></div>
        <div className="mb-metric"><div className="mb-metric-ico" style={{ background: 'var(--amb-bg)', color: 'var(--amb)' }}><Icone n="star" s={15} /></div><div><div className="val">{nAval ? rating.toFixed(1) : 'Novo'}</div><div className="lbl">{nAval ? nAval + ' avaliações' : 'Avaliações'}</div></div></div>
      </div>

      <div className="card mb-short reveal u-mb-16">
        <h4 className="u-mb-8"><Icone n="store" s={17} w={2} /> Gerir o meu Bazar</h4>
        {ofertaDe(b) === 'servicos' && <Atalho href="/servicos?aba=meus" ic="tools" t="Os meus serviços" />}<Atalho href="/meus-produtos" ic="tag" t="Os meus produtos" /><Atalho href="/dashboard" ic="pulse" t="Painel da loja" /><Atalho href="/financas" ic="bars" t="Finanças da loja" />
        <Atalho href="/mais/rrev" ic="star" t="Avaliações recebidas" /><Atalho href="/mais/scoup" ic="tag" t="Os meus cupões" /><Atalho href="/mais/promo" ic="megaphone" t="Promoções" />
        <Atalho href="/mais/zones" ic="compass" t="Zonas de entrega" /><Atalho href="/ranking" ic="trophy" t="Ranking de lojas" />
      </div>

      {vendas && <>
      <div className="widget-grid reveal u-mb-16">
        <div className="card"><h4 className="u-mb-12"><Icone n="eye" s={17} w={2} /> Produto mais visto</h4>
          {maisVisto ? <Link href={`/produto/${maisVisto.slug || maisVisto.id}`} className="mb-prod-mini">
            {maisVisto.images?.[0]?.url ? <img loading="lazy" decoding="async" src={cld(maisVisto.images[0].url, 96)} alt="" /> : <div className="mb-prod-mini-noimg"><Icone n="box" s={18} w={1.6} /></div>}
            <div className="u-flex1-min0"><div style={{ fontWeight: 700, fontSize: 'var(--fs-body-sm)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{maisVisto.name}</div><div style={{ fontSize: 'var(--fs-sm)', color: 'var(--b-600)', fontWeight: 800 }}>{mt(maisVisto.price)}</div></div>
            <div style={{ fontSize: 'var(--fs-meta)', color: 'var(--t4)', display: 'flex', alignItems: 'center', gap: 3, flexShrink: 0 }}><Icone n="eye" s={13} w={2} /> {maisVisto.views || 0}</div>
          </Link> : <p style={{ fontSize: 'var(--fs-sm)', color: 'var(--t4)' }}>Ainda sem visualizações suficientes.</p>}
        </div>
        <div className="card"><h4 className="u-mb-12"><Icone n="star" s={17} w={2} /> Últimas avaliações</h4>
          {x.avaliacoes.length ? x.avaliacoes.map((r, i) => <div className="mb-review-mini" key={r.id || i}>
            <div className="u-flex1-min0"><div style={{ display: 'flex', alignItems: 'center', gap: 6 }}><span style={{ fontWeight: 700, fontSize: 'var(--fs-sm)' }}>{r.buyer?.name || 'Comprador'}</span><span style={{ fontSize: 'var(--fs-meta)', color: 'var(--t4)' }}>{timeAgo(r.createdAt)}</span></div>
              <div style={{ fontSize: 'var(--fs-meta)', margin: '1px 0' }}><Stars value={r.rating || 0} /></div>
              {r.comment && <div style={{ fontSize: 'var(--fs-sm)', color: 'var(--t3)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{r.comment}</div>}</div>
          </div>) : <p style={{ fontSize: 'var(--fs-sm)', color: 'var(--t4)' }}>Ainda sem avaliações recentes.</p>}
        </div>
      </div>

      <div className="widget-grid reveal u-mb-16">
        <div className="card"><h4 className="u-mb-10"><Icone n="trophy" s={17} w={2} /> Objetivos do mês</h4>
          <p style={{ fontSize: 'var(--fs-sm)', color: 'var(--t3)', marginBottom: 10 }}>{prox ? <>Faltam <strong>{prox.needed}</strong> venda{prox.needed === 1 ? '' : 's'} para chegar à medalha <strong>{prox.label}</strong>.</> : 'Nível máximo atingido — os vendedores Ouro aparecem sempre no topo das listagens.'}</p>
          <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 'var(--fs-meta)', fontWeight: 700, color: 'var(--t3)', marginBottom: 4 }}><span>{vendasMes} / {meta === null ? '∞' : meta} vendas</span><span>{pct}%</span></div>
          <div className="medal-track"><div className={`medal-track-fill medal-fill-${cls}`} style={{ width: `${pct}%` }} /></div></div>
        <div className="card"><h4 className="u-mb-10"><Icone n="box" s={17} w={2} /> Produtos esgotados</h4>
          {esgotados ? <><p style={{ fontSize: 'var(--fs-h1)', fontWeight: 900, color: 'var(--red)', marginBottom: 6 }}>{esgotados}</p><p style={{ fontSize: 'var(--fs-sm)', color: 'var(--t3)', marginBottom: 10 }}>produto{esgotados === 1 ? '' : 's'} sem stock — reponha o stock para não perder vendas.</p><Link href="/meus-produtos" className="mb-link-btn">Gerir produtos <Icone n="arrowRight" s={11} w={2.6} /></Link></> : <p style={{ fontSize: 'var(--fs-sm)', color: 'var(--t4)' }}>Todos os produtos têm stock.</p>}
        </div>
        {x.nivel && <div className="card"><h4 className="u-mb-10"><Icone n="trophy" s={17} w={2} /> Nível da loja</h4><Nivel g={x.nivel} /></div>}
      </div>

      <div className="mb-actions4 reveal">
        <Link href="/novo-produto"><div className="mb-actions4-ico"><Icone n="plus" s={18} /></div>Adicionar produto</Link>
        <Link href={user?.isPremium ? '/mais/promo' : '/premium'}><div className="mb-actions4-ico"><Icone n="sparkle" s={18} /></div>Promoções</Link>
        <button type="button" onClick={() => document.getElementById('mb-chart-total')?.scrollIntoView({ behavior: 'smooth', block: 'center' })}><div className="mb-actions4-ico"><Icone n="pulse" s={18} /></div>Estatísticas</button>
        <Link href="/carteira"><div className="mb-actions4-ico"><Icone n="wallet" s={18} /></div>Retirar saldo</Link>
      </div>
      </>}

      <div className="widget-grid reveal">
        <div className="card">
          <h4 className="u-mb-14"><Icone n="store" s={17} w={2} /> Detalhes da loja</h4>
          <div className="mb-store-hd"><Avatar n={44} /><div style={{ minWidth: 0 }}><div style={{ fontWeight: 700, fontSize: 'var(--fs-md)' }}>{b.name}</div><div className="u-meta">{b.category}</div></div>{b.active === false ? <span className="badge b-red" style={{ marginLeft: 'auto' }}>Inactivo</span> : <span className="badge b-brand" style={{ marginLeft: 'auto' }}>Activo</span>}</div>
          {b.description ? <p style={{ fontSize: 'var(--fs-body-sm)', color: 'var(--t2)', lineHeight: 1.6, marginBottom: 10 }}>{b.description}</p> : <div className="mb-info-empty u-mb-10">Adicione uma descrição — lojas com descrição vendem mais.</div>}
          <div className="mb-info-list">
            {b.location && <div className="mb-info-row"><div className="mb-info-ico"><Icone n="pin" s={16} w={2} /></div>{b.location}</div>}
            {b.phone ? <div className="mb-info-row"><div className="mb-info-ico"><Icone n="chat" s={16} w={2} /></div>{b.phone}</div> : <div className="mb-info-row"><div className="mb-info-ico"><Icone n="chat" s={16} w={2} /></div>Sem contacto directo — adiciona um telefone para os clientes falarem consigo mais depressa.</div>}
            <div className="mb-info-row"><div className="mb-info-ico"><Icone n="clock" s={16} w={2} /></div>Membro desde {dataCurta(b.createdAt)}</div>
            {s.verifiedSeller && <div className="mb-info-row verified"><div className="mb-info-ico"><Icone n="shield" s={16} w={2} /></div>Loja verificada</div>}
          </div>
          <button type="button" className="btn btn-soft btn-sm" style={{ marginTop: 12 }} onClick={() => capaIn.current?.click()} disabled={busy}><Icone n="image" s={14} w={2} /> Mudar capa da loja</button>
        </div>
        <div className="card">
          <h4 className="u-mb-16"><Icone n="share" s={17} w={2} /> Link público da loja</h4>
          <p style={{ fontSize: 'var(--fs-body-sm)', marginBottom: 14 }}>Partilhe este link com os seus clientes:</p>
          <div className="link-box"><span id="baz-url">{url}</span><button type="button" className="btn btn-xs btn-primary" onClick={copiar}>{copiado ? 'Copiado' : 'Copiar'}</button></div>
          <a href={`https://wa.me/?text=${encodeURIComponent('Confere a minha loja no Sokofy: ' + url)}`} target="_blank" rel="noopener noreferrer" className="btn btn-success btn-sm btn-block" style={{ marginTop: 10, justifyContent: 'center' }}><Icone n="send" s={15} w={2} /> Partilhar no WhatsApp</a>
          <div className="qr-box">
            {qr && <div role="img" aria-label={`QR code da loja ${b.name}`} dangerouslySetInnerHTML={{ __html: qr }} />}
            <div className="qr-box-name">{b.name}</div>
            <p style={{ fontSize: 'var(--fs-sm)', color: 'var(--t3)', textAlign: 'center', margin: '2px 0 12px' }}>Cole isto na sua banca — quem escanear vai directo à sua loja</p>
            <div style={{ display: 'flex', gap: 8, width: '100%' }}><button type="button" className="btn btn-ghost btn-xs" style={{ flex: 1, justifyContent: 'center' }} onClick={descarregarQr}>Descarregar</button><button type="button" className="btn btn-ghost btn-xs u-flex1" onClick={imprimirQr}>Imprimir</button></div>
          </div>
          <div className="u-mt-16"><h4 className="u-mb-10"><Icone n="sparkle" s={17} w={2} /> Acções rápidas</h4>
            <div className="quick-actions">
              {[['/meus-produtos', 'tag', 'Gerir produtos'], ['/encomendas?vista=vendas', 'box', 'Ver encomendas'], ['/financas', 'bars', 'Financeiro'], ['/anuncios', 'megaphone', 'Meus posts']].map(([h, ic, t]) => <Link key={h} href={h} className="qa-btn"><div className="qa-btn-ico"><Icone n={ic} s={16} /></div><div><div className="u-fw-600">{t}</div></div></Link>)}
            </div>
          </div>
        </div>
      </div>
    </>
  );
}

export default function MeuBazar() {
  const { user } = useSession();
  const [b, setB] = useState(undefined); // undefined = a carregar, null = sem loja
  const [erro, setErro] = useState(''), [busy, setBusy] = useState(false);
  const [x, setX] = useState({ produtos: [], avaliacoes: [], naoLidas: 0, seguidores: null, nivel: null, serie: serie30([]), totalGrafico: null });
  const [folha, setFolha] = useState(null); // 'criar' | 'editar'
  const [inicial, setInicial] = useState(''); // tipo tocado no ecrã de boas-vindas
  const carregar = useCallback(async () => {
    setErro('');
    try { const r = await request('GET', '/bazars/me'); return r?.data?.bazar || (r?.data?.bazars || [])[0] || null; }
    catch (e) { if (e?.status === 404) return null; throw e; }
  }, []);
  const ler = useCallback(() => carregar().then((loja) => { setB(loja); return loja; }).catch((e) => { setErro(e?.message || 'Não foi possível carregar a loja.'); setB(undefined); }), [carregar]);
  useEffect(() => { ler().then((loja) => { if (!loja && /[?&]criar=1\b/.test(location.search)) setFolha('criar'); }); }, [ler]);
  // Dados extra do painel: cada pedido corre isolado, para a falha de um endpoint não derrubar o resto.
  useEffect(() => {
    if (!b) return;
    let vivo = true;
    (async () => {
      const [seg, nl, pr, av, gm] = await Promise.allSettled([
        b.followerCount == null ? request('GET', `/bazars/${b.id}/follow-status`) : Promise.resolve(null),
        request('GET', '/chat/unread-count'), request('GET', '/products/mine', { params: { limit: 100 } }),
        request('GET', '/reviews', { params: { bazarId: 'me', limit: 3 } }), request('GET', '/gamification/me'),
      ]);
      const val = (r) => (r.status === 'fulfilled' ? r.value : null);
      let serie = serie30(b.salesChart), totalGrafico = null;
      if (!Array.isArray(b.salesChart) && !serie.some((p) => p.total > 0)) { // o backend nem mandou o gráfico: reconstrói pelas encomendas entregues
        try {
          const o = await request('GET', '/orders/received', { params: { limit: 100 } });
          const real = serie30(encomendasParaLinhas(o?.data?.orders).filter((l) => chaveDia(l.date) >= serie[0].date).map((l) => ({ date: chaveDia(l.date), total: l.total })));
          if (real.some((p) => p.total > 0)) { serie = real; if (!b.monthlySalesTotal) totalGrafico = real.reduce((s, p) => s + p.total, 0); }
        } catch {}
      }
      if (!vivo) return;
      setX({
        produtos: val(pr)?.data?.products || [], avaliacoes: val(av)?.data?.reviews || [], naoLidas: val(nl)?.data?.count || 0,
        seguidores: b.followerCount ?? val(seg)?.data?.followerCount ?? 0, nivel: val(gm)?.data || null, serie, totalGrafico,
      });
    })();
    return () => { vivo = false; };
  }, [b]);

  async function enviarFoto(campo, max, e) {
    const file = e.target.files?.[0]; e.target.value = '';
    if (!file) return;
    if (!['image/jpeg', 'image/jpg', 'image/png', 'image/webp'].includes(file.type)) return avisar('Use uma imagem JPG, PNG ou WEBP.', 'warn');
    if (file.size > 5 * 1024 * 1024) return avisar('A imagem deve ter no máximo 5 MB.', 'warn');
    setBusy(true);
    try {
      const fd = new FormData(); fd.append(campo, await comprimir(file, max));
      const r = await request('PUT', '/bazars/me', { body: fd });
      const loja = r?.data?.bazar; if (loja) setB((o) => ({ ...o, ...loja })); else await ler();
      avisar(campo === 'logo' ? 'Foto da loja actualizada.' : 'Capa da loja actualizada.', 'ok');
    } catch (er) { avisar(er?.message || 'Não foi possível enviar a imagem.', 'err'); }
    setBusy(false);
  }

  if (erro && b === undefined) return <div className="empty"><h3>Não foi possível carregar a loja</h3><p>{erro}</p><button type="button" className="btn btn-primary" onClick={() => ler()}>Tentar de novo</button></div>;
  if (b === undefined) return <div className="empty" aria-busy="true">A carregar…</div>;
  return (
    <>
      {b ? <Painel b={b} x={x} user={user} editar={() => setFolha('editar')} enviarFoto={enviarFoto} busy={busy} /> : <Onboarding user={user} criar={(k) => { setInicial(k); setFolha('criar'); }} />}
      {folha === 'criar' && <FolhaCriar user={user} inicial={inicial} fechar={() => setFolha(null)} aoCriar={async () => { setFolha(null); await ler(); }} />}
      {folha === 'editar' && b && <FolhaEditar b={b} user={user} fechar={() => setFolha(null)} aoGuardar={async () => { setFolha(null); await ler(); }} />}
    </>
  );
}
