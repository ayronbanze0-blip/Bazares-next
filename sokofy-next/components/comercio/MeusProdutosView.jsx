'use client';
import '@/app/meus-produtos.css';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import { request } from '@/lib/api';
import { CATS } from '@/lib/categorias';
import { cld, mt, timeAgo } from '@/lib/format';
import { avisar } from '@/lib/avisos';
import { useSession } from '@/lib/session';
import Mente from '@/lib/mente';
import Icone from '@/components/Icone';
import Pager from '@/components/Pager';
import { perguntar } from '@/lib/camadas';
import Camada from '@/components/ui/Camada';
import SelectFolha from '@/components/ui/SelectFolha';

// Os meus produtos (porta de my-products.html): filtros, cartões com preço riscado e dica da Mente, menu por produto
// (stock, promoção, destaque Premium, ocultar, eliminar com "Anular"), selecção em massa e promoção validada pela Mente.
const FILTROS = [['all', 'Todos'], ['live', 'Disponíveis'], ['out', 'Esgotados'], ['promo', 'Em promoção'], ['paused', 'Pausados']];
const emPromo = (p) => !!(p.onSale || p.promotion);
const fixado = (p) => !!(p.featured && p.featuredUntil && new Date(p.featuredUntil) > new Date());
const casa = (p, f) => f === 'paused' ? p.active === false : f === 'out' ? p.active !== false && Number(p.stock) <= 0 : f === 'live' ? p.active !== false && Number(p.stock) > 0 : f === 'promo' ? emPromo(p) : true;
const base = (p) => (p.onSale && p.originalPrice ? Number(p.originalPrice) : Number(p.price));
const premiumErro = (e) => { const m = e?.message || ''; return m.includes('Premium') && m.includes('exclusiv'); };
const hojeISO = () => new Date().toISOString().slice(0, 10);

const Folha = ({ titulo, fechar, children }) => <Camada variante="sheet" titulo={titulo} fechar={fechar}>{children}</Camada>;

function Promocao({ p, fechar, aoGuardar }) {
  const b = base(p), activa = emPromo(p);
  const [venda, setVenda] = useState(activa ? String(Number(p.price)) : ''), [fim, setFim] = useState(() => (p.promotion?.endsAt ? String(p.promotion.endsAt).slice(0, 10) : new Date(Date.now() + 7 * 864e5).toISOString().slice(0, 10)));
  const [etiqueta, setEtiqueta] = useState(p.promotion?.label || ''), [busy, setBusy] = useState(false);
  const v = parseFloat(venda), r = v > 0 ? Mente.promocao.validar({ base: b, venda: v, fim: fim || hojeISO() }) : null;
  let msg = '', cor = 'var(--grn)';
  if (v > 0) {
    if (r && !r.ok && r.pct === undefined) { msg = r.razao; cor = 'var(--red)'; }
    else if (v >= b) { msg = `O preço promocional tem de ser menor que ${mt(b)}.`; cor = 'var(--red)'; }
    else if (r?.aviso) { msg = r.aviso; cor = 'var(--red)'; }
    else msg = `Os clientes vão ver ${mt(b)} riscado e -${Math.round((1 - v / b) * 100)}%.`;
  }
  async function guardar() {
    if (busy) return;
    const chk = Mente.promocao.validar({ base: b, venda: v, fim });
    if (!chk.ok) return avisar(chk.razao || 'Verifique o preço e a data.', 'warn');
    if (chk.aviso && !await perguntar(chk.aviso + ' Continuar?')) return;
    setBusy(true);
    try {
      const body = { salePrice: v, endsAt: new Date(fim + 'T23:59:59').toISOString() }; if (etiqueta.trim()) body.label = etiqueta.trim();
      await request('PUT', `/seller/promotions/${encodeURIComponent(p.id)}`, { body }); avisar('Promoção activa.', 'ok'); aoGuardar();
    } catch (e) { setBusy(false); avisar(e?.message || 'Não foi possível guardar.', 'err'); }
  }
  async function terminar() {
    if (busy || !await perguntar('Terminar a promoção? O preço volta ao normal.')) return;
    setBusy(true);
    try { await request('DELETE', `/seller/promotions/${encodeURIComponent(p.id)}`); avisar('Promoção terminada.', 'ok'); aoGuardar(); } catch (e) { setBusy(false); avisar(e?.message || 'Não foi possível terminar.', 'err'); }
  }
  return (
    <Folha titulo="Promoção" fechar={fechar}>
      <p className="u-caption u-mb-10">{p.name} · preço normal <b>{mt(b)}</b></p>
      <div className="fg"><label htmlFor="pr-sale">Preço promocional (MT) *</label><input id="pr-sale" className="input" type="number" inputMode="decimal" min="0" step="0.01" value={venda} onChange={(e) => setVenda(e.target.value)} placeholder={`Ex: ${Math.max(1, Math.round(b * 0.8))}`} /></div>
      <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', marginBottom: 8 }}>{(Mente.promocao.sugestoes(b) || []).map((x) => <button key={x.pct} type="button" className="chip" style={{ cursor: 'pointer' }} onClick={() => setVenda(String(x.valor))}>-{x.pct}%</button>)}</div>
      <div id="pr-prev" className="u-caption u-mb-10" style={{ minHeight: 18, color: cor }} aria-live="polite">{msg}</div>
      <div className="fg"><label htmlFor="pr-end">Termina em *</label><input id="pr-end" className="input" type="date" min={hojeISO()} value={fim} onChange={(e) => setFim(e.target.value)} /></div>
      <div className="fg"><label htmlFor="pr-label">Etiqueta <span style={{ fontWeight: 400, color: 'var(--t4)' }}>(opcional)</span></label><input id="pr-label" className="input" maxLength={30} placeholder="Ex: Black Friday" value={etiqueta} onChange={(e) => setEtiqueta(e.target.value)} /></div>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 9, marginTop: 6 }}>
        <button type="button" className="btn btn-primary btn-block" onClick={guardar} disabled={busy}>{activa ? 'Actualizar promoção' : 'Activar promoção'}</button>
        {activa && <button type="button" className="btn btn-danger btn-block" onClick={terminar} disabled={busy}>Terminar promoção</button>}
      </div>
    </Folha>
  );
}

function Stock({ p, fechar, aoGuardar }) {
  const [n, setN] = useState(String(p.stock ?? 0)), [busy, setBusy] = useState(false), [erro, setErro] = useState('');
  async function guardar() {
    const v = parseInt(n, 10); if (Number.isNaN(v) || v < 0) return setErro('Indique um stock igual ou superior a 0.');
    setBusy(true); try { await request('PATCH', `/products/${encodeURIComponent(p.id)}/stock`, { body: { stock: v } }); avisar('Stock actualizado.', 'ok'); aoGuardar(); } catch (e) { setBusy(false); setErro(e?.message || 'Não foi possível guardar.'); }
  }
  return <Folha titulo="Alterar stock" fechar={fechar}><p className="u-caption u-mb-10">{p.name}</p>{erro && <p className="alert a-err" role="alert">{erro}</p>}
    <div className="fg"><label htmlFor="st-n">Unidades em stock</label><input id="st-n" className="input" type="number" inputMode="numeric" min="0" step="1" value={n} onChange={(e) => setN(e.target.value)} autoFocus /></div>
    <button type="button" className="btn btn-primary btn-block" onClick={guardar} disabled={busy}>Guardar</button></Folha>;
}

export default function MeusProdutosView({ pagina = 1 }) {
  const { user } = useSession();
  const [lista, setLista] = useState(null), [meta, setMeta] = useState({}), [q, setQ] = useState(''), [cat, setCat] = useState(''), [erro, setErro] = useState('');
  const [filtro, setFiltro] = useState('all'), [menu, setMenu] = useState(null), [promo, setPromo] = useState(null), [stock, setStock] = useState(null);
  const [modo, setModo] = useState(false), [sel, setSel] = useState(() => new Set()), [ocultos, setOcultos] = useState(() => new Set()), [dica, setDica] = useState(false);
  const timers = useRef({});
  const carregar = useCallback(async () => {
    try { const r = await request('GET', '/products/mine', { params: { q: q || undefined, category: cat || undefined, page: pagina, limit: 24 } }); setLista(r?.data?.products || []); setMeta(r?.data?.meta || {}); setErro(''); }
    catch (e) { setErro(e?.message || 'Não foi possível carregar os seus produtos.'); setLista([]); }
  }, [q, cat, pagina]);
  useEffect(() => { carregar(); }, [carregar]);
  useEffect(() => { try { setDica(localStorage.getItem('bz_tip_photos_dismissed') !== '1'); } catch {} return () => Object.values(timers.current).forEach(clearTimeout); }, []);

  const acao = async (fn, ok) => { setErro(''); try { await fn(); if (ok) avisar(ok, 'ok'); await carregar(); } catch (e) { if (premiumErro(e)) setErro(e.message + ' Veja o Premium para activar.'); else setErro(e?.message || 'Não foi possível concluir.'); } };
  const toggleStock = (p) => acao(() => request('PATCH', `/products/${encodeURIComponent(p.id)}/stock`, { body: {} }), p.stock > 0 ? 'Marcado como esgotado.' : 'Marcado como disponível.');
  const alternar = (p) => acao(() => request('PATCH', `/products/${encodeURIComponent(p.id)}/toggle`, { body: {} }));
  const destacar = (p) => acao(() => (fixado(p) ? request('DELETE', `/products/${encodeURIComponent(p.id)}/pin`) : request('POST', `/products/${encodeURIComponent(p.id)}/pin`, { body: {} })), fixado(p) ? 'Destaque removido.' : 'Produto destacado por 24h.');
  // Eliminar "já", com 6 s para anular (o pedido só sai quando a janela fecha).
  function apagar(ps) {
    const ids = ps.map((p) => p.id); setOcultos((o) => new Set([...o, ...ids])); setSel(new Set());
    const chave = ids.join(','); setDesf((d) => ({ ...d, [chave]: ids.length }));
    timers.current[chave] = setTimeout(async () => {
      setDesf((d) => { const n = { ...d }; delete n[chave]; return n; });
      const falhou = [];
      await Promise.all(ids.map((id) => request('DELETE', `/products/${encodeURIComponent(id)}`).catch(() => falhou.push(id))));
      if (falhou.length) { avisar(`${falhou.length} produto(s) não foram eliminados.`, 'err'); setOcultos((o) => { const n = new Set(o); falhou.forEach((i) => n.delete(i)); return n; }); }
      carregar();
    }, 6000);
  }
  const [desf, setDesf] = useState({});
  function anular(chave) { clearTimeout(timers.current[chave]); setDesf((d) => { const n = { ...d }; delete n[chave]; return n; }); setOcultos((o) => { const n = new Set(o); chave.split(',').forEach((i) => n.delete(i)); return n; }); }

  const visiveis = useMemo(() => (lista || []).filter((p) => !ocultos.has(p.id)), [lista, ocultos]);
  const filtrados = visiveis.filter((p) => casa(p, filtro));
  const total = meta.total != null ? Number(meta.total) : visiveis.length;
  const partes = !total ? ['Ainda sem produtos no catálogo'] : [`${total} ${total === 1 ? 'produto' : 'produtos'}`];
  if (total && (meta.pages || 1) <= 1) { const o = visiveis.filter((p) => casa(p, 'out')).length, pr = visiveis.filter((p) => casa(p, 'promo')).length; if (o) partes.push(`${o} ${o === 1 ? 'esgotado' : 'esgotados'}`); if (pr) partes.push(`${pr} em promoção`); }
  const escolher = (p) => setSel((s) => { const n = new Set(s); n.has(p.id) ? n.delete(p.id) : n.add(p.id); return n; });
  const marcados = visiveis.filter((p) => sel.has(p.id));
  const Cartao = ({ p }) => {
    const fx = fixado(p), dica1 = (() => { try { return Mente.analisar.maisGrave(Mente.analisar.produto(p)); } catch { return null; } })();
    const href = `/produto/${p.slug || p.id}`;
    return (
      <div className={`p-card${modo ? ' sel-active' : ''}${sel.has(p.id) ? ' sel-picked' : ''}${fx ? ' p-card--featured' : ''}`} id={`mp-card-${p.id}`}>
        <div className="p-img" role="button" tabIndex={0} onClick={() => (modo ? escolher(p) : (window.location.href = href))} onKeyDown={(e) => e.key === 'Enter' && (modo ? escolher(p) : (window.location.href = href))}>
          {modo && <div className="p-select-check"><Icone n="check" s={14} w={3} /></div>}
          {!modo && <button type="button" className="p-kebab" onClick={(e) => { e.stopPropagation(); setMenu(p); }} aria-label="Mais opções"><Icone n="more" s={16} w={2.4} /></button>}
          {fx && <div className="p-badges"><span className="p-badge p-badge-feat"><Icone n="sparkle" s={11} w={2.4} /> Destaque do dia</span></div>}
          {p.images?.[0]?.url ? <img decoding="async" loading="lazy" src={cld(p.images[0].url, 400)} alt={p.name} /> : <span style={{ color: 'var(--t4)', fontSize: 12 }}>Sem foto</span>}
        </div>
        <div className="p-body">
          <div className="p-name">{p.name}</div>
          {p.createdAt && <div className="p-loc p-loc--ago"><span className="p-ago">Publicado {timeAgo(p.createdAt)}</span></div>}
          <div className="p-price-row">
            <div className="p-price-col p-price">{p.onSale && p.originalPrice ? <span className="p-price-old" style={{ marginRight: 6 }}>{mt(p.originalPrice)}</span> : null}{mt(p.price)}{p.onSale && p.discountPercent ? <> <span className="badge b-red" style={{ verticalAlign: 'middle' }}>-{p.discountPercent}%</span></> : null}</div>
            {Number(p.stock) <= 0 ? <span className="p-stock p-stock--out">Esgotado</span> : Number(p.stock) <= 3 ? <span className="stock-low">{p.stock === 1 ? 'Resta 1' : `Restam ${p.stock}`}</span> : <span className="p-stock">{p.stock} un.</span>}
          </div>
          {dica1 && <div role="note" title={dica1.porque || ''} style={{ marginTop: 6, fontSize: 11, lineHeight: 1.35, fontWeight: 600, color: dica1.nivel === 'aviso' || dica1.nivel === 'urgente' ? 'var(--amb)' : 'var(--t3)' }}>{dica1.texto}</div>}
          {p.active === false && <span className="badge b-gray" style={{ marginTop: 6 }}>Pausado — invisível na loja</span>}
          {(p.views || p.likeCount || p.commentCount) ? <div className="p-engage" style={{ marginTop: 6 }}>{p.views ? <span className="p-engage-item"><Icone n="eye" s={13} w={2} />{p.views}</span> : null}{p.likeCount ? <span className="p-engage-item"><Icone n="heart" s={13} w={2} />{p.likeCount}</span> : null}</div> : null}
          {!modo && <div className="mp-acts"><button type="button" className={`btn btn-xs btn-ghost mp-promo-btn${emPromo(p) ? ' is-on' : ''}`} onClick={() => setPromo(p)}><Icone n="percent" s={13} w={2} /> {emPromo(p) ? 'Gerir promoção' : 'Promoção'}</button></div>}
        </div>
      </div>
    );
  };
  return (
    <>
      <div className="mp-head"><div className="mp-head-txt"><div className="u-caption" id="mp-sub">{partes.join(' · ')}</div></div>
        <div className="mp-head-acts"><button type="button" className="btn btn-sm btn-ghost" onClick={() => { setModo((m) => !m); setSel(new Set()); }}>{modo ? 'Cancelar' : 'Seleccionar'}</button><Link className="btn btn-sm btn-primary" href="/novo-produto">+ Novo produto</Link></div></div>
      {dica && <div className="card" style={{ display: 'flex', alignItems: 'center', gap: 14, padding: '12px 14px', background: 'var(--b-50)', borderColor: 'var(--b-100)', position: 'relative', marginBottom: 12 }}>
        <button type="button" aria-label="Dispensar" onClick={() => { setDica(false); try { localStorage.setItem('bz_tip_photos_dismissed', '1'); } catch {} }} style={{ position: 'absolute', top: 8, right: 8, background: 'none', border: 'none', color: 'var(--t4)', cursor: 'pointer', padding: 4 }}><Icone n="close" s={13} w={2.2} /></button>
        <div style={{ flex: 1, minWidth: 0, paddingRight: 14 }}><div style={{ fontWeight: 800, fontSize: 13 }}>Dica Sokofy</div><div style={{ fontSize: 13, color: 'var(--t3)' }}>Produtos com fotos de qualidade recebem até 3x mais visitas. Use luz natural, vários ângulos e um fundo limpo.</div></div></div>}
      <form className="mp-tools" onSubmit={(e) => { e.preventDefault(); carregar(); }}>
        <input className="input mp-search" type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Pesquisar nos meus produtos" aria-label="Pesquisar" />
        <SelectFolha titulo="Categoria" className="input" aria-label="Categoria" value={cat} onChange={(e) => setCat(e.target.value)}><option value="">Todas as categorias</option>{CATS.map((c) => <option key={c.l} value={c.l}>{c.l}</option>)}</SelectFolha>
      </form>
      <div className="mp-chips" role="tablist">{FILTROS.map(([k, l]) => <button key={k} type="button" role="tab" aria-selected={filtro === k} className={`mp-chip${filtro === k ? ' on' : ''}`} onClick={() => setFiltro(k)}>{l} <b>{visiveis.filter((p) => casa(p, k)).length}</b></button>)}</div>
      {(meta.pages || 1) > 1 && <p className="mp-note u-caption">Os filtros aplicam-se aos produtos desta página.</p>}
      {erro && <p className="alert a-err" role="alert">{erro}</p>}
      {lista === null ? <div className="nx-empty" aria-busy="true">A carregar…</div>
        : !visiveis.length ? <div className="nx-empty"><h3>Sem produtos ainda</h3><p>Adicione o seu primeiro produto.</p><Link className="btn btn-primary btn-sm" href="/novo-produto">+ Adicionar produto</Link></div>
        : !filtrados.length ? <div className="nx-empty"><h3>Nenhum produto neste filtro</h3><p>Experimente outro filtro ou veja todos.</p><button type="button" className="btn btn-ghost btn-sm" onClick={() => setFiltro('all')}>Ver todos</button></div>
        : <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill,minmax(160px,1fr))', gap: 12, paddingBottom: modo ? 76 : 0 }}>{filtrados.map((p) => <Cartao key={p.id} p={p} />)}</div>}
      <Pager base="/meus-produtos" params={{}} page={meta.page || pagina} pages={meta.pages} />

      {modo && <div className="nx-selbar" style={{ position: 'fixed', left: 0, right: 0, bottom: 0, zIndex: 40, background: 'var(--surf)', borderTop: '1px solid var(--brd2)', padding: '10px 14px', display: 'flex', gap: 8, alignItems: 'center', boxShadow: '0 -6px 20px rgba(0,0,0,.12)' }}>
        <span style={{ fontWeight: 700, fontSize: 13, flex: 1 }}>{marcados.length} seleccionado{marcados.length === 1 ? '' : 's'}</span>
        <button type="button" className="btn btn-sm btn-ghost" disabled={!marcados.length} onClick={() => acao(() => Promise.all(marcados.map((p) => request('PATCH', `/products/${encodeURIComponent(p.id)}/stock`, { body: {} }))), 'Stock actualizado.').then(() => setSel(new Set()))}>Esgotado / disponível</button>
        <button type="button" className="btn btn-sm btn-danger" disabled={!marcados.length} onClick={async () => { if (await perguntar(`Eliminar ${marcados.length} produto(s)?`)) { apagar(marcados); setModo(false); } }}>Eliminar</button></div>}

      {Object.entries(desf).map(([chave, n]) => <div key={chave} role="status" style={{ position: 'fixed', left: 12, right: 12, bottom: 76, zIndex: 60, background: '#1f2937', color: '#fff', borderRadius: 12, padding: '12px 14px', display: 'flex', alignItems: 'center', gap: 10, boxShadow: '0 8px 24px rgba(0,0,0,.3)' }}>
        <span style={{ flex: 1, fontSize: 13 }}>{n === 1 ? 'Produto eliminado.' : `${n} produtos eliminados.`}</span><button type="button" className="btn btn-xs btn-soft" onClick={() => anular(chave)}>Anular</button></div>)}

      {menu && <Folha titulo={menu.name} fechar={() => setMenu(null)}>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 9 }}>
          <Link className="btn btn-ghost btn-block" href={`/meus-produtos/${menu.id}/editar`}><Icone n="settings" s={17} w={1.8} /> Editar</Link>
          <button type="button" className="btn btn-ghost btn-block" onClick={() => { const p = menu; setMenu(null); setStock(p); }}><Icone n="box" s={17} w={1.8} /> Alterar stock</button>
          <button type="button" className="btn btn-ghost btn-block" onClick={() => { const p = menu; setMenu(null); toggleStock(p); }}><Icone n={menu.stock > 0 ? 'box' : 'check'} s={17} w={1.8} /> Marcar como {menu.stock > 0 ? 'esgotado' : 'disponível'}</button>
          <button type="button" className="btn btn-ghost btn-block" onClick={() => { const p = menu; setMenu(null); setPromo(p); }}><Icone n="percent" s={17} w={1.8} /> {emPromo(menu) ? 'Gerir promoção' : 'Pôr em promoção'}</button>
          {user?.isPremium && <button type="button" className="btn btn-ghost btn-block" onClick={() => { const p = menu; setMenu(null); destacar(p); }}><Icone n="sparkle" s={17} w={1.8} /> {fixado(menu) ? 'Remover destaque' : 'Destacar por 24h'}</button>}
          <button type="button" className="btn btn-ghost btn-block" onClick={() => { const p = menu; setMenu(null); alternar(p); }}>{menu.active === false ? 'Mostrar na loja' : 'Ocultar da loja'}</button>
          <button type="button" className="btn btn-danger btn-block" onClick={() => { const p = menu; setMenu(null); apagar([p]); }}><Icone n="close" s={17} w={2} /> Eliminar</button>
        </div></Folha>}
      {promo && <Promocao p={promo} fechar={() => setPromo(null)} aoGuardar={() => { setPromo(null); carregar(); }} />}
      {stock && <Stock p={stock} fechar={() => setStock(null)} aoGuardar={() => { setStock(null); carregar(); }} />}
    </>
  );
}
