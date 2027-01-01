'use client';
import Link from 'next/link';
import { useCallback, useEffect, useRef, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { request } from '@/lib/api';
import { useSession } from '@/lib/session';
import { avisar } from '@/lib/avisos';
import { CATS } from '@/lib/categorias';
import Mente from '@/lib/mente';
import { produtosVisiveis, usarUtilizador } from '@/lib/ocultar';
import { lerRecentes, guardarRecente, tirarRecente, limparRecentes } from '@/lib/pesquisas-recentes';
import ProductCard from '@/components/ProductCard';
import AvatarLoja from './AvatarLoja';
import CartaoBazar from './CartaoBazar';
import Icone from '@/components/Icone';
import ResultadosModulos, { MODULOS_PESQUISA, contarModulos } from './ResultadosModulos';
import { TrackPesquisa } from '@/components/AnalyticsEventos';

// Pesquisa = search.html do www (ronda 208c): título, campo com sugestões e microfone, separadores (Tudo/Produtos/Bazares/Pessoas),
// ordenação rápida, "Guardar esta pesquisa" (máx. 12, por conta), estado ocioso (guardadas + recentes) e resultados por secção.
// Só a pesquisa mais recente desenha (guarda de geração). CSS em app/pesquisa/pesquisa.css (prefixo .pg-srch).
const TABS = [['tudo', 'Tudo'], ['produtos', 'Produtos'], ['bazares', 'Bazares'], ['pessoas', 'Pessoas'], ['services', 'Serviços'], ['jobs', 'Trabalhos'], ['events', 'Eventos'], ['communities', 'Grupos'], ['businesses', 'Empresas']];
const DE_PRODUTOS = ['tudo', 'produtos', 'bazares'];
const SORTS = [['new', 'Recentes'], ['sales', 'Mais vendidos'], ['price-asc', 'Menor preço'], ['price-desc', 'Maior preço'], ['distance', 'Perto de mim']];
const SS_TAB = Object.fromEntries(TABS), SS_SORT = Object.fromEntries(SORTS);
const MARCA = (cheio) => <svg width="15" height="15" viewBox="0 0 24 24" fill={cheio ? 'currentColor' : 'none'} stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M19 21l-7-5-7 5V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2z" /></svg>;
const chaveSS = (uid) => `bz_mem:saved-searches:${uid || 'anon'}`;
const lerSS = (uid) => { try { return JSON.parse(localStorage.getItem(chaveSS(uid)) || 'null') || []; } catch { return []; } };
const gravarSS = (uid, l) => { try { localStorage.setItem(chaveSS(uid), JSON.stringify(l)); } catch {} };
const Esqueleto = () => Array.from({ length: 6 }, (_, i) => (
  <div key={i} style={{ display: 'flex', gap: 12, alignItems: 'center', padding: '12px 4px' }}><div className="skel skel-avatar" style={{ width: 40, height: 40, flexShrink: 0 }} /><div className="u-flex1-min0"><div className="skel skel-text" style={{ width: '75%' }} /><div className="skel skel-text" style={{ width: '45%', marginBottom: 0 }} /></div></div>
));

export default function PesquisaView() {
  const router = useRouter(), params = useSearchParams();
  const { user } = useSession();
  const q0 = params.get('q') || '';
  const [tab, setTab] = useState('tudo'), [sort, setSort] = useState('new'), [texto, setTexto] = useState(q0);
  const [q, setQ] = useState(''), [res, setRes] = useState(null), [carrega, setCarrega] = useState(false), [erro, setErro] = useState('');
  const [sug, setSug] = useState([]), [verSug, setVerSug] = useState(false), [voz, setVoz] = useState(false), [temVoz, setTemVoz] = useState(false);
  const [rec, setRec] = useState([]), [ss, setSs] = useState([]);
  const gen = useRef(0), timer = useRef(null), reconhecer = useRef(null), seqSug = useRef(0), campo = useRef(null);
  const uid = user?.id;
  useEffect(() => { usarUtilizador(uid); setRec(lerRecentes()); setSs(lerSS(uid)); setTemVoz(!!(window.SpeechRecognition || window.webkitSpeechRecognition)); }, [uid]);

  const correr = useCallback(async (termo, t, o) => {
    const g = ++gen.current; termo = (termo || '').trim(); setQ(termo);
    if (!termo) { setRes(null); setErro(''); setCarrega(false); setRec(lerRecentes()); return; }
    setCarrega(true); setErro('');
    try { window.history.replaceState(null, '', `/pesquisa?q=${encodeURIComponent(termo)}`); } catch {}
    const quer = (k) => t === 'tudo' || t === k;
    const [pr, br, pe, ou] = await Promise.allSettled([
      quer('produtos') ? request('GET', '/products', { params: { q: termo, limit: t === 'tudo' ? 6 : 24, sort: o } }) : Promise.resolve(null),
      quer('bazares') ? request('GET', '/bazars', { params: { q: termo, limit: t === 'tudo' ? 4 : 24 } }) : Promise.resolve(null),
      quer('pessoas') ? request('GET', '/users/search/mentions', { params: { q: termo } }) : Promise.resolve(null),
      t === 'tudo' || MODULOS_PESQUISA.includes(t) ? request('GET', '/search', { params: { q: termo, type: t === 'tudo' ? 'outros' : t, limit: 24 } }) : Promise.resolve(null),
    ]);
    if (g !== gen.current) return;
    let produtos = pr.status === 'fulfilled' ? pr.value?.data?.products || [] : [];
    const bazares = br.status === 'fulfilled' ? br.value?.data?.bazars || [] : [], pessoas = pe.status === 'fulfilled' ? pe.value?.data?.users || [] : [];
    const modulos = ou.status === 'fulfilled' ? ou.value?.data || {} : {};
    let alt = '';
    if (!produtos.length && !bazares.length && !pessoas.length && !contarModulos(modulos) && quer('produtos')) {
      let alts = []; try { alts = Mente.busca.alternativas(termo, CATS.map((c) => c.l).concat(lerRecentes())); } catch {}
      for (const a of alts) {
        try { const r2 = await request('GET', '/products', { params: { q: a, limit: t === 'tudo' ? 6 : 24, sort: o } }); if (g !== gen.current) return; const ps = r2?.data?.products || []; if (ps.length) { produtos = ps; alt = a; break; } } catch {}
      }
    }
    if (g !== gen.current) return;
    if ([pr, br, pe, ou].every((x) => x.status === 'rejected' || x.value === null) && [pr, br, pe, ou].some((x) => x.status === 'rejected')) setErro('Não foi possível pesquisar. Tente novamente.');
    else if (produtos.length || bazares.length || pessoas.length || contarModulos(modulos)) { guardarRecente(termo); try { Mente.interesses?.ver({ termo }); } catch {} }
    setRes({ produtos: produtosVisiveis(produtos), bazares, pessoas, modulos, alt }); setCarrega(false);
  }, []);
  useEffect(() => { if (q0) correr(q0, tab, sort); /* eslint-disable-next-line react-hooks/exhaustive-deps */ }, []);
  useEffect(() => () => { clearTimeout(timer.current); reconhecer.current?.stop?.(); }, []);

  const mudaTab = (k) => { setTab(k); if (texto.trim()) correr(texto, k, sort); };
  const mudaSort = (k) => { if (k === sort) return; setSort(k); if (texto.trim()) correr(texto, tab, k); };
  const escrever = (v) => {
    setTexto(v); setVerSug(true); clearTimeout(timer.current);
    timer.current = setTimeout(() => correr(v, tab, sort), 350);
    const n = ++seqSug.current, t = v.trim();
    if (t.length < 2) { setSug([]); return; }
    request('GET', '/search/suggestions', { params: { q: t }, ttl: 60000 }).then((r) => n === seqSug.current && setSug(r?.data?.suggestions || [])).catch(() => n === seqSug.current && setSug([]));
  };
  const escolher = (termo) => { setVerSug(false); clearTimeout(timer.current); setTexto(termo); correr(termo, tab, sort); };
  function microfone() {
    if (reconhecer.current) { reconhecer.current.stop(); return; }
    const SR = window.SpeechRecognition || window.webkitSpeechRecognition; if (!SR) return;
    const r = new SR(); r.lang = 'pt-PT'; r.interimResults = true; r.maxAlternatives = 1; reconhecer.current = r; setVoz(true);
    r.onresult = (e) => { const t = Array.from(e.results).map((x) => x[0].transcript).join(' ').trim(); setTexto(t); if (e.results[e.results.length - 1].isFinal) { setVerSug(false); clearTimeout(timer.current); correr(t, tab, sort); } };
    r.onerror = (e) => { if (e.error === 'not-allowed' || e.error === 'service-not-allowed') avisar('Permita o microfone para pesquisar por voz.', 'warn'); };
    r.onend = () => { setVoz(false); reconhecer.current = null; };
    try { r.start(); } catch { setVoz(false); reconhecer.current = null; }
  }
  const guardada = q ? ss.find((s) => s.q.toLowerCase() === q.toLowerCase() && s.tab === tab && s.sort === sort) : null;
  function alternarGuardada() {
    if (q.length < 2) return;
    let l = lerSS(uid);
    if (guardada) l = l.filter((x) => x.id !== guardada.id);
    else { if (l.length >= 12) return avisar('Pode guardar até 12 pesquisas.', 'warn'); l.unshift({ id: Date.now(), q, tab, sort }); }
    gravarSS(uid, l); setSs(l); avisar(guardada ? 'Pesquisa removida.' : 'Pesquisa guardada.', 'ok');
    // Com sessão, o servidor avisa quando aparecerem produtos novos; sem sessão a pesquisa fica só no telemóvel.
    (guardada ? request('DELETE', '/extras/alertas', { params: { tipo: 'PESQUISA', chave: q } }) : request('POST', '/extras/alertas', { body: { tipo: 'PESQUISA', termo: q } })).catch(() => {});
  }
  const aplicar = (s) => { setTab(s.tab); setSort(s.sort); setTexto(s.q); correr(s.q, s.tab, s.sort); };
  const tirarGuardada = (id) => { const velha = lerSS(uid).find((x) => x.id === id); const l = lerSS(uid).filter((x) => x.id !== id); gravarSS(uid, l); setSs(l); if (velha && !l.some((x) => x.q.toLowerCase() === velha.q.toLowerCase())) request('DELETE', '/extras/alertas', { params: { tipo: 'PESQUISA', chave: velha.q } }).catch(() => {}); };
  async function falar(id) { try { const r = await request('GET', `/chat/with/${encodeURIComponent(id)}`); router.push(`/conversas/${r?.data?.chat?.id || id}`); } catch (e) { avisar(e?.message || 'Não foi possível abrir a conversa.', 'err'); } }

  const t = texto.trim(), cat = t.length >= 2 ? CATS.filter((c) => c.l.toLowerCase().includes(t.toLowerCase())).slice(0, 2) : [];
  const nenhum = res && !res.produtos.length && !res.bazares.length && !res.pessoas.length && !contarModulos(res.modulos);
  const palpite = nenhum && q ? (() => { const v = CATS.map((c) => c.l).concat(rec); const alvo = q.toLowerCase(); return v.find((x) => x.toLowerCase() !== alvo && (x.toLowerCase().startsWith(alvo.slice(0, 3)) || alvo.startsWith(x.toLowerCase().slice(0, 3)))) || ''; })() : '';
  const titulo = (n, rot) => <div className="srch-sec-title">{rot}{tab === 'tudo' ? '' : ` (${n})`}</div>;

  return (
    <div className="pg-srch">
      <div id="view" className="pg-body hm">
        <header className="hm-head"><h1>Pesquisar no Sokofy</h1><p>Produtos, lojas, pessoas, serviços, trabalhos, eventos, grupos e empresas.</p></header>
        <div className="srch-input-wrap" onBlur={(e) => { if (!e.currentTarget.contains(e.relatedTarget)) setVerSug(false); }}>
          <span className="si"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="11" cy="11" r="7" /><path d="M20 20l-4-4" /></svg></span>
          <input id="srch-input" ref={campo} placeholder="Pesquisar produtos, bazares e pessoas..." autoComplete="off" value={texto} enterKeyHint="search" autoCapitalize="none" autoCorrect="off" spellCheck="false" style={temVoz ? { paddingRight: 48 } : undefined}
            onChange={(e) => escrever(e.target.value)} onFocus={() => setVerSug(true)} onKeyDown={(e) => { if (e.key === 'Enter') { setVerSug(false); clearTimeout(timer.current); correr(texto, tab, sort); } if (e.key === 'Escape') setVerSug(false); }} />
          {temVoz && <button type="button" id="srch-mic" className={`srch-mic${voz ? ' on' : ''}`} aria-label="Pesquisar por voz" onClick={microfone}><Icone n="mic" s={18} w={2} /></button>}
          <div id="srch-suggest" className="srch-suggest-drop" hidden={!(verSug && t)}>
            {verSug && t && <>
              <div className="srch-suggest-item" onMouseDown={(e) => e.preventDefault()} onClick={() => escolher(t)}><Icone n="search" s={15} w={2} /><span>Pesquisar por <b>{t}</b></span></div>
              {rec.filter((r) => r.toLowerCase().startsWith(t.toLowerCase()) && r.toLowerCase() !== t.toLowerCase()).slice(0, 3).map((r) => <div key={'r' + r} className="srch-suggest-item" onMouseDown={(e) => e.preventDefault()} onClick={() => escolher(r)}><Icone n="clock" s={15} w={2} /><span>{r}</span></div>)}
              {cat.map((c) => <div key={c.l} className="srch-suggest-item" onMouseDown={(e) => e.preventDefault()} onClick={() => router.push(`/produtos?categoria=${encodeURIComponent(c.l)}`)}><Icone n="tag" s={15} w={2} /><span>{c.l}</span></div>)}
              {sug.slice(0, 6).map((s) => <div key={s.type + s.id} className="srch-suggest-item" onMouseDown={(e) => e.preventDefault()} onClick={() => { guardarRecente(t); router.push(s.type === 'bazar' ? `/loja/${s.slug || s.id}` : `/produto/${s.id}`); }}><Icone n={s.type === 'bazar' ? 'store' : 'box'} s={15} w={2} /><span>{s.label}</span></div>)}
            </>}
          </div>
        </div>
        <div className="srch-tabs" id="srch-tabs">{TABS.map(([k, l]) => <button key={k} className={`srch-tab${k === tab ? ' on' : ''}`} id={`tab-${k}`} onClick={() => mudaTab(k)}>{l}</button>)}</div>
        <div className="srch-quickfilts" id="srch-quickfilts" style={{ display: DE_PRODUTOS.includes(tab) ? 'flex' : 'none' }}>{SORTS.map(([k, l]) => <button key={k} type="button" className={`srch-qf-chip${k === sort ? ' on' : ''}`} data-sort={k} onClick={() => mudaSort(k)}>{l}</button>)}</div>
        <div id="srch-save-row" className="srch-save-row">{q.length >= 2 ? <button type="button" className={`srch-save${guardada ? ' on' : ''}`} onClick={alternarGuardada}>{MARCA(!!guardada)} {guardada ? 'Pesquisa guardada' : 'Guardar esta pesquisa'}</button> : null}</div>

        {res && q && !erro && !carrega ? <TrackPesquisa query={q} produtos={res.produtos.length} lojas={res.bazares.length} /> : null}
        <div id="srch-results">
          {carrega ? <Esqueleto /> : erro ? <div className="empty"><h3>Algo correu mal</h3><p>{erro}</p><button className="btn btn-secondary btn-sm u-mt-14" onClick={() => correr(q, tab, sort)}>Tentar novamente</button></div>
            : !q ? (
              <>
                {ss.length > 0 && <><div className="srch-sec-title"><span>Pesquisas guardadas</span></div>{ss.map((s) => <div key={s.id} className="ss-card" onClick={() => aplicar(s)}><span className="ss-ico">{MARCA(true)}</span><div className="ss-main"><b>{s.q}</b><small>{SS_TAB[s.tab] || 'Tudo'} · {SS_SORT[s.sort] || 'Recentes'}</small></div><button type="button" className="ss-x" aria-label="Remover pesquisa guardada" onClick={(e) => { e.stopPropagation(); tirarGuardada(s.id); }}><Icone n="close" s={15} w={2.4} /></button></div>)}</>}
                {rec.length ? (
                  <>
                    <div className="srch-sec-title" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}><span>Pesquisas recentes</span><button type="button" onClick={() => { limparRecentes(); setRec([]); }} style={{ background: 'none', border: 'none', color: 'var(--t4)', fontSize: 11, fontWeight: 600, cursor: 'pointer', textTransform: 'none' }}>Limpar</button></div>
                    {rec.map((r) => <div key={r} className="person-row" style={{ justifyContent: 'space-between' }} onClick={() => escolher(r)}><span style={{ display: 'flex', alignItems: 'center', gap: 10, fontSize: 14, fontWeight: 500 }}><Icone n="clock" s={15} />{r}</span><button type="button" aria-label="Remover pesquisa" onClick={(e) => { e.stopPropagation(); tirarRecente(r); setRec(lerRecentes()); }} style={{ background: 'none', border: 'none', color: 'var(--t4)', cursor: 'pointer', padding: 4 }}><Icone n="close" s={13} /></button></div>)}
                  </>
                ) : !ss.length ? <div className="empty"><div className="empty-ico"><Icone n="search" s={28} w={1.6} /></div><h3>Comece a escrever para pesquisar</h3><p>Produtos, bazares e pessoas — tudo num só lugar.</p></div> : null}
              </>
            ) : nenhum ? (
              <div className="empty"><div className="empty-ico"><Icone n="search" s={28} w={1.6} /></div><h3>Sem resultados para &quot;{q}&quot;</h3><Link className="btn btn-primary" href="/produtos">Ver todos os produtos</Link>
                <p>{palpite ? <>Quis dizer <a href="#" onClick={(e) => { e.preventDefault(); escolher(palpite); }} style={{ color: 'var(--b-500)', fontWeight: 700 }}>{palpite}</a>? Ou tente outros termos.</> : 'Tente outros termos de pesquisa.'}</p>
                <button className="btn btn-secondary btn-sm u-mt-14" onClick={() => router.push('/explorar')}>Explorar categorias</button></div>
            ) : res && (
              <>
                {res.alt ? <div className="u-caption" style={{ margin: '0 0 10px' }}>Sem resultados para <b>{q}</b>. A mostrar resultados para <b>{res.alt}</b>.</div> : null}
                {res.produtos.length > 0 && <>{titulo(res.produtos.length, 'Produtos')}<div className="p-grid">{res.produtos.map((p) => <ProductCard key={p.id} p={p} />)}</div>
                  {tab === 'tudo' ? <div style={{ textAlign: 'center', marginTop: 10 }}><button className="btn btn-soft btn-sm" onClick={() => router.push(`/produtos?q=${encodeURIComponent(q)}`)}>Ver todos os produtos</button></div> : null}</>}
                {res.bazares.length > 0 && <>{titulo(res.bazares.length, 'Bazares')}<div className="baz-grid">{res.bazares.map((b) => <CartaoBazar key={b.id} b={b} />)}</div>
                  {tab === 'tudo' ? <div style={{ textAlign: 'center', marginTop: 10 }}><button className="btn btn-soft btn-sm" onClick={() => router.push(`/lojas?q=${encodeURIComponent(q)}`)}>Ver todos os bazares</button></div> : null}</>}
                {res.pessoas.length > 0 && <>{titulo(res.pessoas.length, 'Pessoas')}<div>{res.pessoas.map((u) => (
                  <div key={u.id} className="person-row" onClick={() => falar(u.id)}>
                    <AvatarLoja nome={u.name} size={40} foto={u.avatarUrl || null} />
                    <div className="u-flex1-min0"><div style={{ fontWeight: 700, fontSize: 14 }}>{u.name}</div><div style={{ fontSize: 12, color: 'var(--t4)' }}>@{u.username || ''}</div></div>
                    <button className="btn btn-soft btn-xs" onClick={(e) => { e.stopPropagation(); falar(u.id); }}><Icone n="chat" s={14} w={2} /> Falar</button>
                  </div>))}</div></>}
                <ResultadosModulos dados={res.modulos} />
              </>
            )}
        </div>
      </div>
    </div>
  );
}
