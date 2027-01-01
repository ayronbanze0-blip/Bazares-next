'use client';
import { eServico } from '@/lib/categorias';
import Estatisticas from '@/components/ui/Estatisticas';
import CampoData from '@/components/ui/CampoData';
import { pedePremium } from '@/lib/premium';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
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
import { usePagamento } from '@/components/servicos/Base';
import SelectFolha from '@/components/ui/SelectFolha';

// Os meus produtos (porta de my-products.html): filtros, cartões com preço riscado e dica da Mente, menu por produto
// (stock, promoção, destaque Premium, ocultar, eliminar com "Anular"), selecção em massa e promoção validada pela Mente.
const FILTROS = [['all', 'Todos'], ['live', 'Disponíveis'], ['out', 'Esgotados'], ['promo', 'Em promoção'], ['paused', 'Pausados']];
const emPromo = (p) => !!(p.onSale || p.promotion);
const fixado = (p) => !!(p.featured && p.featuredUntil && new Date(p.featuredUntil) > new Date());
const casa = (p, f) => f === 'paused' ? p.active === false : f === 'out' ? p.active !== false && Number(p.stock) <= 0 : f === 'live' ? p.active !== false && Number(p.stock) > 0 : f === 'promo' ? emPromo(p) : true;
const base = (p) => (p.onSale && p.originalPrice ? Number(p.originalPrice) : Number(p.price));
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
      <div className="u-display_flex u-gap_6px u-flex-wrap_wrap u-margin-bottom_8px">{(Mente.promocao.sugestoes(b) || []).map((x) => <button key={x.pct} type="button" className="chip u-cursor_pointer" onClick={() => setVenda(String(x.valor))}>-{x.pct}%</button>)}</div>
      <div id="pr-prev" className="u-caption u-mb-10" style={{ minHeight: 18, color: cor }} aria-live="polite">{msg}</div>
      <div className="fg"><label htmlFor="pr-end">Termina em *</label><CampoData id="pr-end" min={hojeISO()} value={fim} onChange={setFim} /></div>
      <div className="fg"><label htmlFor="pr-label">Etiqueta <span className="u-font-weight_400 u-color_var_--t4">(opcional)</span></label><input id="pr-label" className="input" maxLength={30} placeholder="Ex: Black Friday" value={etiqueta} onChange={(e) => setEtiqueta(e.target.value)} /></div>
      <div className="u-display_flex u-flex-direction_column u-gap_9px u-margin-top_6px">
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

const ROTULOS_SEL = { edit: 'Seleccione o produto que pretende editar', stock: 'Seleccione os produtos esgotados / disponíveis', active: 'Seleccione os produtos a pausar / activar', del: 'Seleccione os produtos que pretende eliminar' };

export default function MeusProdutosView({ pagina = 1 }) {
  const { user } = useSession();
  const router = useRouter();
  const [lista, setLista] = useState(null), [meta, setMeta] = useState({}), [q, setQ] = useState(''), [cat, setCat] = useState(''), [erro, setErro] = useState('');
  const [fab, setFab] = useState(false), [dicaFotos, setDicaFotos] = useState(false);
  const [filtro, setFiltro] = useState('all'), [menu, setMenu] = useState(null), [promo, setPromo] = useState(null), [stock, setStock] = useState(null);
  const [modo, setModo] = useState(''), [sel, setSel] = useState(() => new Set()), [ocultos, setOcultos] = useState(() => new Set()), [dica, setDica] = useState(false);
  const timers = useRef({});
  const carregar = useCallback(async () => {
    try { const r = await request('GET', '/products/mine', { params: { q: q || undefined, category: cat || undefined, page: pagina, limit: 24 } }); setLista((r?.data?.products || []).filter((p) => !eServico(p.category))) /* serviços ficam em Meus serviços */; setMeta(r?.data?.meta || {}); setErro(''); }
    catch (e) { setErro(e?.message || 'Não foi possível carregar os seus produtos.'); setLista([]); }
  }, [q, cat, pagina]);
  useEffect(() => { carregar(); }, [carregar]);
  useEffect(() => { try { setDica(localStorage.getItem('bz_tip_photos_dismissed') !== '1'); } catch {} return () => Object.values(timers.current).forEach(clearTimeout); }, []);

  const [pagar, folhaPagar] = usePagamento();
  const [aPromover, setAPromover] = useState(null), [gratis, setGratis] = useState(0);
  const [dicaPromo, setDicaPromo] = useState(false);
  useEffect(() => { setDicaPromo(new URLSearchParams(location.search).has('promover')); }, []);
  const escolherPromocao = (p) => { setAPromover(p); setGratis(0); request('GET', '/pro/me').then((r) => setGratis(Number(r?.data?.freeLeft) || 0)).catch(() => {}); };
  const promover = (p, days, preco) => {
    setAPromover(null);
    pagar({
      titulo: 'Promover produto', detalhe: `${p.name} · ${days} ${days === 1 ? 'dia' : 'dias'}`, preco,
      nota: 'O produto passa a aparecer primeiro, com o selo "Patrocinado".',
      enviar: (pedidoId) => request('POST', '/boosts', { body: { productId: p.id, days, pedidoId } }), sucesso: 'Promoção activada.', depois: () => carregar(),
    });
  };
  const acao = async (fn, ok) => { setErro(''); try { await fn(); if (ok) avisar(ok, 'ok'); await carregar(); } catch (e) { if (pedePremium(e)) setErro(e.message + ' Veja o Premium para activar.'); else setErro(e?.message || 'Não foi possível concluir.'); } };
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
  const [ordem, setOrdem] = useState('');
  const filtrados = visiveis.filter((p) => casa(p, filtro));
  if (ordem) filtrados.sort((a, b) => (ordem === 'stock' ? Number(a.stock) - Number(b.stock) : Number(b[ordem] || 0) - Number(a[ordem] || 0)));
  const soma = (k) => visiveis.reduce((s, p) => s + Number(p[k] || 0), 0);
  // Oportunidade: o produto mais visto que ainda não vendeu nem está em promoção.
  const semVenda = visiveis.filter((p) => p.active !== false && Number(p.views) > 0 && !Number(p.sales) && !emPromo(p)).sort((a, b) => b.views - a.views)[0];
  const total = meta.total != null ? Number(meta.total) : visiveis.length;
  const partes = !total ? ['Ainda sem produtos no catálogo'] : [`${total} ${total === 1 ? 'produto' : 'produtos'}`];
  if (total && (meta.pages || 1) <= 1) { const o = visiveis.filter((p) => casa(p, 'out')).length, pr = visiveis.filter((p) => casa(p, 'promo')).length; if (o) partes.push(`${o} ${o === 1 ? 'esgotado' : 'esgotados'}`); if (pr) partes.push(`${pr} em promoção`); }
  // Modos de selecção do botão flutuante (renderFab/startSelMode): editar, esgotado, pausar, eliminar.
  const sairModo = () => { setModo(''); setSel(new Set()); };
  const emLote = (fim, ok) => acao(() => Promise.all(marcados.map((p) => request('PATCH', `/products/${encodeURIComponent(p.id)}/${fim}`, { body: {} }))), ok).then(sairModo);
  async function confirmarLote() {
    if (modo === 'del') { apagar(marcados); sairModo(); return; }
    await emLote(modo === 'stock' ? 'stock' : 'toggle', modo === 'stock' ? 'Disponibilidade actualizada.' : 'Visibilidade actualizada.');
  }
  // exportProductsCSV / exportToCSV do vanilla.
  function exportar() {
    if (!visiveis.length) return avisar('Sem produtos para exportar.', 'warn');
    const esc = (v) => { const s = v == null ? '' : String(v); return /[",\n;]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s; };
    const linhas = [['Nome', 'Categoria', 'Preço (MT)', 'Stock', 'Estado', 'Vendas', 'Visualizações', 'Activo'], ...visiveis.map((p) => [p.name, p.category, p.price, p.stock, p.condition || '', p.sales || 0, p.views || 0, p.active !== false ? 'Sim' : 'Não'])];
    const url = URL.createObjectURL(new Blob(['\uFEFF' + linhas.map((l) => l.map(esc).join(';')).join('\r\n')], { type: 'text/csv;charset=utf-8;' }));
    const a = document.createElement('a'); a.href = url; a.download = `bazares-produtos-${new Date().toISOString().slice(0, 10)}.csv`;
    document.body.appendChild(a); a.click(); a.remove(); URL.revokeObjectURL(url);
  }
  const escolher = (p) => (modo === 'edit' ? router.push(`/meus-produtos/${p.id}/editar`) : setSel((s) => { const n = new Set(s); n.has(p.id) ? n.delete(p.id) : n.add(p.id); return n; }));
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
          {p.images?.[0]?.url ? <img decoding="async" loading="lazy" src={cld(p.images[0].url, 400)} alt={p.name} /> : <span className="u-color_var_--t4 u-font-size_12px">Sem foto</span>}
        </div>
        <div className="p-body">
          <div className="p-name">{p.name}</div>
          {p.createdAt && <div className="p-loc p-loc--ago"><span className="p-ago">Publicado {timeAgo(p.createdAt)}</span></div>}
          <div className="p-price-row">
            <div className="p-price-col p-price">{p.onSale && p.originalPrice ? <span className="p-price-old u-margin-right_6px">{mt(p.originalPrice)}</span> : null}{mt(p.price)}{p.onSale && p.discountPercent ? <> <span className="badge b-red u-vertical-align_middle">-{p.discountPercent}%</span></> : null}</div>
            {Number(p.stock) <= 0 ? <span className="p-stock p-stock--out">Esgotado</span> : Number(p.stock) <= 3 ? <span className="stock-low">{p.stock === 1 ? 'Resta 1' : `Restam ${p.stock}`}</span> : <span className="p-stock">{p.stock} un.</span>}
          </div>
          {dica1 && <div role="note" title={dica1.porque || ''} style={{ marginTop: 6, fontSize: 11, lineHeight: 1.35, fontWeight: 600, color: dica1.nivel === 'aviso' || dica1.nivel === 'urgente' ? 'var(--amb)' : 'var(--t3)' }}>{dica1.texto}</div>}
          {p.active === false && <span className="badge b-gray u-margin-top_6px">Pausado — invisível na loja</span>}
          {(p.views || p.likeCount || p.commentCount) ? <div className="p-engage u-margin-top_6px">{p.views ? <span className="p-engage-item"><Icone n="eye" s={13} w={2} />{p.views}</span> : null}{p.likeCount ? <span className="p-engage-item"><Icone n="heart" s={13} w={2} />{p.likeCount}</span> : null}</div> : null}
          {!modo && <div className="mp-acts"><button type="button" className={`btn btn-xs btn-ghost mp-promo-btn${emPromo(p) ? ' is-on' : ''}`} onClick={() => setPromo(p)}><Icone n="percent" s={13} w={2} /> {emPromo(p) ? 'Gerir promoção' : 'Promoção'}</button></div>}
        </div>
      </div>
    );
  };
  return (
    <>
      {dicaPromo && <p role="status">Para promover: abra o menu de um produto e escolha «Promover».</p>}
      <div className="mp-head">
        <div className="mp-head-txt"><h1 className="tb-dup">Os meus produtos</h1><p id="mp-sub">{lista === null ? 'A carregar o catálogo…' : partes.join(' · ')}</p></div>
        <div className="mp-head-acts">
          <button type="button" className="btn btn-ghost btn-sm mp-ico" onClick={exportar} title="Exportar catálogo para CSV" aria-label="Exportar catálogo para CSV"><Icone n="download" s={15} w={2} /></button>
          <Link className="btn btn-primary btn-sm" href="/novo-produto"><Icone n="plus" s={15} w={2.4} /> Adicionar produto</Link>
        </div>
      </div>
      <form className="mp-tools" onSubmit={(e) => { e.preventDefault(); carregar(); }}>
        <div className="mp-search"><Icone n="search" s={16} w={2} /><input id="psrch" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Pesquisar produtos..." aria-label="Pesquisar produtos" /></div>
        <SelectFolha titulo="Categoria" id="pcat" style={{ width: 180 }} aria-label="Categoria" value={cat} onChange={(e) => setCat(e.target.value)}><option value="">Todas as categorias</option>{CATS.map((c) => <option key={c.l} value={c.l}>{c.l}</option>)}</SelectFolha>
      </form>
      {visiveis.length > 0 && <>
        <Estatisticas itens={[['Visualizações', soma('views')], ['Vendas', soma('sales')], ['Esgotados', visiveis.filter((p) => Number(p.stock) <= 0).length], ['Valor em stock', mt(visiveis.reduce((s, p) => s + Number(p.price || 0) * Math.max(0, Number(p.stock) || 0), 0))]]} />
        {semVenda && <button type="button" className="btn btn-soft btn-sm u-margin-bottom_10px" onClick={() => setPromo(semVenda)}>“{semVenda.name}” tem visitas e nenhuma venda: criar promoção</button>}
        <select className="input u-width_100pc u-margin-bottom_10px" value={ordem} onChange={(e) => setOrdem(e.target.value)} aria-label="Ordenar"><option value="">Ordem do catálogo</option><option value="views">Mais vistos</option><option value="sales">Mais vendidos</option><option value="stock">Menos stock primeiro</option></select>
      </>}
      <div className="mp-chips" role="tablist">{FILTROS.map(([k, l]) => <button key={k} type="button" role="tab" aria-selected={filtro === k} className={`mp-chip${filtro === k ? ' on' : ''}`} onClick={() => setFiltro(k)}>{l} <b>{visiveis.filter((p) => casa(p, k)).length}</b></button>)}</div>
      {(meta.pages || 1) > 1 && <p className="mp-note u-caption">Os filtros aplicam-se aos produtos desta página.</p>}
      {erro && <p className="alert a-err" role="alert">{erro}</p>}
      {modo && <div className="pp-sel-banner"><div className="u-display_flex u-align-items_center u-gap_9px"><Icone n="settings" s={16} w={2} /><span>{ROTULOS_SEL[modo]}</span></div><button type="button" onClick={sairModo} aria-label="Cancelar selecção"><Icone n="close" s={16} w={2} /></button></div>}
      {lista === null ? <div className="empty" aria-busy="true">A carregar…</div>
        : !visiveis.length ? <div className="empty"><div className="empty-ico"><Icone n="box" s={32} w={1.6} /></div><h3>Sem produtos ainda</h3><p>Adicione o seu primeiro produto</p><Link className="btn btn-primary btn-sm" href="/novo-produto">+ Adicionar produto</Link></div>
        : !filtrados.length ? <div className="empty"><h3>Nenhum produto neste filtro</h3><p>Experimente outro filtro ou veja todos.</p><button type="button" className="btn btn-ghost btn-sm" onClick={() => setFiltro('all')}>Ver todos</button></div>
        : <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill,minmax(160px,1fr))', gap: 12, paddingBottom: modo ? 76 : 0 }}>{filtrados.map((p) => <Cartao key={p.id} p={p} />)}</div>}
      <Pager base="/meus-produtos" params={{}} page={meta.page || pagina} pages={meta.pages} />

      {dica && <div className="u-margin_18px_0"><div className="card u-display_flex u-align-items_center u-gap_14px u-padding_12px_14px u-background_var_--b-50 u-border-color_var_--b-100 u-position_relative">
        <button type="button" aria-label="Dispensar" onClick={() => { setDica(false); try { localStorage.setItem('bz_tip_photos_dismissed', '1'); } catch {} }} className="u-position_absolute u-top_8px u-right_8px u-background_none u-border_none u-color_var_--t4 u-cursor_pointer u-padding_4px"><Icone n="close" s={13} w={2.2} /></button>
        <div className="u-width_38px u-height_38px u-border-radius_12px u-background_var_--surf u-display_flex u-align-items_center u-justify-content_center u-flex-shrink_0 u-color_var_--b-600 u-box-shadow_var_--sh0"><Icone n="sparkle" s={18} w={2} /></div>
        <div className="u-flex_1 u-min-width_0 u-padding-right_14px"><div className="u-font-weight_800 u-font-size_13px u-color_var_--b-700_var_--b-600">Dica Sokofy</div><div className="u-font-size_13px u-color_var_--t3">Produtos com fotos de qualidade recebem até 3x mais visitas.</div></div>
        <button type="button" className="btn btn-soft btn-xs u-flex-shrink_0" onClick={() => setDicaFotos(true)}>Saber mais</button>
      </div></div>}
      {dicaFotos && <Folha titulo="Fotos que vendem mais" fechar={() => setDicaFotos(false)}>
        <div className="u-display_flex u-flex-direction_column u-gap_12px u-font-size_13px u-color_var_--t2">
          {['Use luz natural — evite fotos escuras ou com flash directo.', 'Mostre o produto de vários ângulos, incluindo detalhes e defeitos se houver.', 'Use um fundo neutro e limpo — evite distrações à volta do produto.', 'A primeira foto é a que aparece na grelha — escolha a mais nítida e atractiva.'].map((t) => <div key={t} className="u-display_flex u-gap_10px"><span className="u-color_var_--b-600 u-flex-shrink_0"><Icone n="check" s={16} w={2.4} /></span><span>{t}</span></div>)}
        </div>
        <button type="button" className="btn btn-primary btn-block u-mt-16" onClick={() => setDicaFotos(false)}>Entendi</button>
      </Folha>}
      {modo && modo !== 'edit' && marcados.length > 0 && <div className="pp-confirm-bar"><span>{marcados.length} produto{marcados.length > 1 ? 's' : ''} seleccionado{marcados.length > 1 ? 's' : ''}</span>
        <button type="button" className="btn btn-ghost btn-sm u-color_fff u-border-color_rgba_255_255_255_p3" onClick={sairModo}>Cancelar</button>
        <button type="button" className={`btn ${modo === 'del' ? 'btn-danger' : 'btn-primary'} btn-sm`} onClick={confirmarLote}>{modo === 'del' ? 'Eliminar' : 'Actualizar'}</button></div>}
      <div className="pp-fab-wrap">
        <div className={`pp-fab-menu${fab ? ' open' : ''}`}>
          {[['edit', 'pencil', 'Editar'], ['stock', 'box', 'Esgotado'], ['active', 'eye', 'Pausar / Activar'], ['del', 'trash', 'Eliminar']].map(([k, ico, t]) => <div key={k} className={`pp-fab-menu-item mi-${k}`} role="button" tabIndex={0} onClick={() => { setModo(k); setSel(new Set()); setFab(false); }}><div className="ico-box"><Icone n={ico} s={18} w={2} /></div>{t}</div>)}
        </div>
        <button type="button" className={`pp-fab${fab ? ' on' : ''}`} aria-label="Mais opções" onClick={() => setFab((v) => !v)}><span className="u-display_flex u-transform_rotate_90deg"><Icone n="more" s={22} /></span></button>
      </div>

      {Object.entries(desf).map(([chave, n]) => <div key={chave} role="status" className="u-position_fixed u-left_12px u-right_12px u-bottom_76px u-z-index_60 u-background_1f2937 u-color_fff u-border-radius_12px u-padding_12px_14px u-display_flex u-align-items_center u-gap_10px u-box-shadow_0_8px_24px_rgba_0_0_0_p3">
        <span className="u-flex_1 u-font-size_13px">{n === 1 ? 'Produto eliminado.' : `${n} produtos eliminados.`}</span><button type="button" className="btn btn-xs btn-soft" onClick={() => anular(chave)}>Anular</button></div>)}

      {menu && <Folha titulo={menu.name} fechar={() => setMenu(null)}>
        <div className="u-display_flex u-flex-direction_column u-gap_9px">
          <Link className="btn btn-ghost btn-block" href={`/meus-produtos/${menu.id}/editar`}><Icone n="settings" s={17} w={1.8} /> Editar</Link>
          <button type="button" className="btn btn-ghost btn-block" onClick={() => { const p = menu; setMenu(null); setStock(p); }}><Icone n="box" s={17} w={1.8} /> Alterar stock</button>
          <button type="button" className="btn btn-ghost btn-block" onClick={() => { const p = menu; setMenu(null); toggleStock(p); }}><Icone n={menu.stock > 0 ? 'box' : 'check'} s={17} w={1.8} /> Marcar como {menu.stock > 0 ? 'esgotado' : 'disponível'}</button>
          <button type="button" className="btn btn-ghost btn-block" onClick={() => { const p = menu; setMenu(null); setPromo(p); }}><Icone n="percent" s={17} w={1.8} /> {emPromo(menu) ? 'Gerir promoção' : 'Pôr em promoção'}</button>
          <button type="button" className="btn btn-ghost btn-block" onClick={() => { const p = menu; setMenu(null); escolherPromocao(p); }}><Icone n="megaphone" s={17} w={1.8} /> Promover (a partir de 50 MT)</button>
          {user?.isPremium && <button type="button" className="btn btn-ghost btn-block" onClick={() => { const p = menu; setMenu(null); destacar(p); }}><Icone n="sparkle" s={17} w={1.8} /> {fixado(menu) ? 'Remover destaque' : 'Destacar por 24h'}</button>}
          <button type="button" className="btn btn-ghost btn-block" onClick={() => { const p = menu; setMenu(null); alternar(p); }}>{menu.active === false ? 'Mostrar na loja' : 'Ocultar da loja'}</button>
          <button type="button" className="btn btn-danger btn-block" onClick={() => { const p = menu; setMenu(null); apagar([p]); }}><Icone n="close" s={17} w={2} /> Eliminar</button>
        </div></Folha>}
      {aPromover && <Folha titulo="Promover produto" fechar={() => setAPromover(null)}>
        <p className="u-caption u-mb-10">{aPromover.name}. Escolha por quanto tempo aparece primeiro.</p>
        <div className="u-display_grid u-gap_8px">{[[1, 50], [3, 120], [7, 250]].map(([days, preco]) => <button key={days} type="button" className="btn btn-ghost btn-block" onClick={() => promover(aPromover, days, days <= gratis ? 0 : preco)}>{days} {days === 1 ? 'dia' : 'dias'} · {days === 1 && gratis > 0 ? `grátis (Pro, restam ${gratis})` : `${preco} MT`}</button>)}</div>
      </Folha>}
      {folhaPagar}
      {promo && <Promocao p={promo} fechar={() => setPromo(null)} aoGuardar={() => { setPromo(null); carregar(); }} />}
      {stock && <Stock p={stock} fechar={() => setStock(null)} aoGuardar={() => { setStock(null); carregar(); }} />}
    </>
  );
}
