'use client';
import { RevisaoPedido } from './FolhasLote1';
import { useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { request } from '@/lib/api';
import { checkoutIniciado, encomendaCriada } from '@/lib/analytics';
import { useSession } from '@/lib/session';
import { useCarrinho } from '@/lib/carrinho';
import { mt } from '@/lib/format';
import { Erro } from '@/components/auth/Campo';
import { cld } from '@/lib/format';
import { mascaraTelefone } from '@/lib/mascaras';
import { avisar } from '@/lib/avisos';
import MapaEntrega from '@/components/comercio/MapaEntrega';
import Mente from '@/lib/mente';
import { rotaDe } from '@/lib/mente-rotas';
import SelectFolha from '@/components/ui/SelectFolha';
import { chaveDaCompra, esquecerCompra } from '@/lib/repeticao';

const PAGAMENTO = 'M-Pesa'; // compra segura: o método real é escolhido ao pagar, depois de o vendedor aceitar
const CIDADES = ['Maputo', 'Matola', 'Beira', 'Nampula', 'Quelimane', 'Tete', 'Chimoio', 'Xai-Xai', 'Inhambane', 'Pemba'];

// Compra segura: nada é cobrado aqui; o pedido segue para o vendedor (paymentMode 'SEGURA', como no vanilla).
export default function CheckoutView({ produto, qtd, item }) {
  const revisto = useRef(false);
  const [rever, setRever] = useState(false);
  const { user } = useSession();
  const carrinho = useCarrinho();
  const router = useRouter();
  const [falhou, setFalhou] = useState(false);
  const [linhas, setLinhas] = useState(null); // [{ productId, qty, name, product }]
  const [moradas, setMoradas] = useState([]);
  const [zonas, setZonas] = useState({}); // sellerId -> { bazarId, nome, lista }
  const [zonaSel, setZonaSel] = useState({});
  const [f, setF] = useState({ nome: user?.name || '', tel: user?.phone || '', morada: '', cidade: '', notas: '', pag: PAGAMENTO, cupao: '' });
  const [ponto, setPonto] = useState(null); // { lat, lng } opcional
  const [guardar, setGuardar] = useState(false);
  const [barra, setBarra] = useState(false);
  const carregado = useRef('');
  const [cupaoAtivo, setCupaoAtivo] = useState('');
  const [quote, setQuote] = useState(null);
  const [aviso, setAviso] = useState('');
  const [erro, setErro] = useState('');
  const [busy, setBusy] = useState(false);
  const set = (k) => (v) => setF((o) => ({ ...o, [k]: v }));

  // 1) Itens: "comprar agora" (?produto=) ou carrinho (todo, ou só ?item=)
  useEffect(() => {
    if (produto) {
      if (carregado.current === produto) return; // o carrinho a mudar não repõe a quantidade escolhida
      carregado.current = produto;
      request('GET', `/products/${encodeURIComponent(produto)}`).then((r) => {
        const p = r?.data?.product || r?.data;
        setLinhas(p ? [{ productId: p.id, qty: Math.max(1, Math.min(p.stock || 1, Number(qtd) || 1)), name: p.name, product: p }] : []);
      }).catch((e) => { if (e?.status !== 404) setFalhou(true); setLinhas([]); });
    } else if (carrinho.pronto) {
      const l = carrinho.itens.filter((i) => !item || i.id === item);
      setLinhas(l.map((i) => ({ productId: i.productId || i.product?.id, qty: i.qty, name: i.name || i.product?.name, product: i.product, cartId: i.id })));
    }
  }, [produto, qtd, item, carrinho.pronto, carrinho.itens]);

  const temLinhas = !!linhas?.length;
  useEffect(() => { // barra fixa em mobile
    if (!temLinhas) return undefined;
    setBarra(true); document.body.classList.add('has-sticky-cta');
    return () => { setBarra(false); document.body.classList.remove('has-sticky-cta'); };
  }, [temLinhas]);

  // 2) Moradas guardadas e zonas de entrega por vendedor
  useEffect(() => { request('GET', '/addresses').then((r) => { const l = r?.data?.addresses || []; setMoradas(l); if (!l.length) setGuardar(true); }).catch(() => {}); }, []);
  useEffect(() => {
    if (!linhas) return;
    const por = new Map();
    linhas.forEach((l) => { const p = l.product; if (p?.sellerId && p?.bazar?.id) por.set(p.sellerId, { bazarId: p.bazar.id, nome: p.bazar.name }); });
    (async () => {
      const o = {};
      for (const [sid, b] of por) {
        try { const z = (await request('GET', `/delivery-zones/bazar/${encodeURIComponent(b.bazarId)}`))?.data?.zones || []; if (z.length) o[sid] = { ...b, lista: z }; } catch {}
      }
      setZonas(o);
    })();
  }, [linhas]);

  const itensBody = useMemo(() => (linhas || []).map((l) => ({ productId: l.productId, qty: l.qty })), [linhas]);
  const iniciou = useRef(false);
  useEffect(() => { if (linhas?.length && !iniciou.current) { iniciou.current = true; checkoutIniciado({ mode: produto ? 'single' : 'cart', itemCount: linhas.length }); } }, [linhas]); // funil: chegou ao checkout com itens
  const corpoBase = useMemo(() => ({ items: itensBody, paymentMode: 'SEGURA', ...(cupaoAtivo ? { couponCode: cupaoAtivo } : {}), ...(Object.keys(zonaSel).length ? { deliveryZones: zonaSel } : {}) }), [itensBody, cupaoAtivo, zonaSel]);

  // 3) Total (POST /checkout/quote) com pequena espera, como o vanilla
  useEffect(() => {
    if (!itensBody.length) return;
    const t = setTimeout(async () => {
      try { setQuote((await request('POST', '/checkout/quote', { body: corpoBase }))?.data || null); setAviso(cupaoAtivo ? 'Cupão aplicado.' : ''); }
      catch (e) {
        const c = e?.data?.code || e?.code;
        if (c === 'DELIVERY_ZONE_REQUIRED') { setQuote(null); setAviso('Escolha a zona de entrega para ver o total final.'); return; }
        if (cupaoAtivo) { setAviso(e?.message || 'Cupão inválido.'); setCupaoAtivo(''); }
        setQuote(null);
      }
    }, 350);
    return () => clearTimeout(t);
  }, [corpoBase, itensBody.length, cupaoAtivo]);

  function usarMorada(id) {
    const a = moradas.find((x) => x.id === id); if (!a) return;
    setF((o) => ({ ...o, nome: a.recipientName || o.nome, tel: a.phone || o.tel, cidade: a.city || '', morada: a.line || '' }));
    if (a.latitude != null && a.longitude != null) setPonto({ lat: a.latitude, lng: a.longitude });
  }
  const unica = useRef(false);
  async function enviar(e) {
    e.preventDefault();
    if (busy || unica.current) return; // nunca duas vezes: evita encomendas duplicadas
    if (f.nome.trim().length < 2) return setErro('Escreva o nome de quem recebe.');
    if (f.tel.replace(/\D/g, '').length < 9) return setErro('Escreva um telefone válido.');
    if (f.morada.trim().length < 5) return setErro('Escreva a morada de entrega.');
    const falta = Object.keys(zonas).find((sid) => !zonaSel[sid]);
    if (falta) return setErro(`Escolha a zona de entrega — ${zonas[falta].nome || 'vendedor'}.`);
    // A Mente avisa ANTES de enviar (stock, produto indisponível, telefone, cupão) com os mesmos códigos que o servidor devolve.
    let diag = null;
    try {
      diag = Mente.checkout.diagnosticar({
        userId: user?.id, modo: 'ENTREGA', morada: f.morada, telefone: f.tel,
        itens: linhas.map((l) => ({ productId: l.productId, nome: l.name, qty: l.qty, stock: l.product?.stock, ativo: l.product?.active !== false && l.product?.isActive !== false, sellerId: l.product?.sellerId, bazar: l.product?.bazar?.id })),
        cupao: cupaoAtivo ? { codigo: cupaoAtivo } : undefined,
      });
    } catch { diag = null; }
    if (diag && !diag.podeEnviar) {
      const arranjo = Mente.checkout.corrigir(linhas.map((l) => ({ productId: l.productId, qty: l.qty, nome: l.name })), diag);
      if (arranjo.alteracoes.length) {
        setLinhas((ls) => arranjo.itens.map((i) => ls.find((l) => l.productId === i.productId) && { ...ls.find((l) => l.productId === i.productId), qty: i.qty }).filter(Boolean));
        return setErro(`Ajustámos a compra: ${arranjo.alteracoes.join(' ')} Reveja e envie de novo.`);
      }
      return setErro(`${diag.bloqueios[0].texto}${diag.bloqueios[0].porque ? ' ' + diag.bloqueios[0].porque : ''}`);
    }
    // Última revisão antes de criar a encomenda.
    if (!revisto.current) { setErro(''); return setRever(true); }
    revisto.current = false;
    setErro(''); setBusy(true); unica.current = true;
    const morada = f.cidade.trim() ? `${f.morada.trim()}, ${f.cidade.trim()}` : f.morada.trim();
    const corpo = { ...corpoBase, idempotencyKey: chaveDaCompra(user?.id, itensBody), buyerName: f.nome.trim(), buyerPhone: f.tel.trim(), address: morada, payment: f.pag, notes: f.notas.trim() || undefined, ...(ponto ? { latitude: ponto.lat, longitude: ponto.lng } : {}) };
    const inicio = Date.now() - 5000; // folga de relógio entre o telemóvel e o servidor
    // Tudo o que acontece DEPOIS de a encomenda existir (1.ª tentativa, repetição ou encomenda que afinal já tinha sido criada).
    // Falhas aqui nunca podem repetir o pedido nem duplicar a compra.
    async function concluir(r, jaExistia) {
      const ordens = r?.data?.orders || (r?.data?.order ? [r.data.order] : []);
      esquecerCompra(); // a encomenda existe: a próxima compra igual é um pedido novo
      try {
        if (guardar && !moradas.some((a) => String(a.line || '').trim().toLowerCase() === f.morada.trim().toLowerCase())) {
          await request('POST', '/addresses', { body: { label: moradas.length ? `Morada ${moradas.length + 1}` : 'Casa', recipientName: f.nome.trim(), phone: f.tel.trim(), line: f.morada.trim(), city: f.cidade.trim() || undefined, isDefault: !moradas.length } }).catch(() => {});
        }
        if (!jaExistia) encomendaCriada({ id: ordens[0]?.id, total: quote?.total ?? ordens.reduce((t, o) => t + Number(o?.total || 0), 0), itemCount: itensBody.length, paymentMethod: f.pag, mode: produto ? 'single' : 'cart' });
        if (!produto) { await Promise.allSettled(linhas.filter((l) => l.cartId).map((l) => request('DELETE', `/cart/items/${encodeURIComponent(l.cartId)}`))); await carrinho.recarregar(); }
      } catch {}
      router.replace(ordens.length === 1 && ordens[0]?.id ? `/encomendas/${ordens[0].id}` : '/encomendas?vista=compras');
    }
    try {
      const r = await request('POST', '/orders', { body: corpo });
      await concluir(r, false);
    } catch (err) {
      unica.current = false; setBusy(false);
      // A Mente decide o que fazer a seguir. Se o resultado é INCERTO (rede, 5xx), primeiro vê se a encomenda afinal foi criada:
      // repetir às cegas criava encomendas duplicadas.
      let tr = null;
      try {
        tr = await Mente.erros.tratar(err, {
          escrita: true,
          verificar: async () => { const m = await request('GET', '/orders/mine', { params: { limit: 10 } }); const v = Mente.encomenda.jaCriada(m?.data?.orders || [], { itens: itensBody, desde: inicio }); return v.criada ? v : null; },
          repetir: () => request('POST', '/orders', { body: corpo }),
          ir: (pagina, params) => { const rota = rotaDe({ pagina, params }); if (rota) router.push(rota); },
        });
      } catch { tr = null; }
      if (tr && (tr.jaFeito || (tr.repetido && tr.ok))) {
        const feito = tr.verificado?.encomendas || [];
        if (tr.jaFeito) esquecerCompra();
        if (tr.jaFeito) return router.replace(feito.length === 1 && feito[0]?.id ? `/encomendas/${feito[0].id}` : '/encomendas?vista=compras');
        return concluir(tr.resultado, false);
      }
      if (tr && (tr.foi || tr.perguntou)) return;
      if (tr && tr.repetido && !tr.ok) return setErro(tr.razao || err?.message || 'Não foi possível enviar o pedido.');
      setErro(err?.message || 'Não foi possível enviar o pedido.');
    }
  }

  if (linhas === null) return <div className="empty" aria-busy="true">A carregar…</div>;
  if (!linhas.length && (falhou || (!produto && carrinho.erro))) return <div className="empty" role="alert"><h3>Não foi possível carregar a compra</h3><p>Verifique a internet e tente outra vez.</p><button type="button" className="btn btn-primary" onClick={() => location.reload()}>Tentar de novo</button></div>;
  if (!linhas.length) return <div className="empty"><h3>O seu carrinho está vazio</h3><p>Adicione produtos antes de finalizar a compra.</p><Link className="btn btn-primary" href="/produtos">Explorar produtos</Link></div>;
  const t = quote?.totals || {};
  const subtotal = linhas.reduce((s, l) => s + (l.product?.price || 0) * l.qty, 0);
  const total = t.total ?? subtotal;
  const mudarQtd = (q) => setLinhas((ls) => ls.map((l) => ({ ...l, qty: Math.max(1, Math.min(l.product?.stock || 1, q || 1)) })));
  const svg = { viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor', strokeWidth: 2, strokeLinecap: 'round', strokeLinejoin: 'round', 'aria-hidden': true };
  const imagem = (l) => l.product?.images?.[0]?.url;
  const sec = (n, titulo, dica) => <><div className="form-sec-label"><b>{n}</b> {titulo}</div>{dica && <p className="form-sec-hint">{dica}</p>}</>;
  const faltas = [f.nome.trim().length < 2 && 'Nome', f.tel.replace(/\D/g, '').length < 9 && 'Telefone', f.morada.trim().length < 5 && 'Morada detalhada'].filter(Boolean);
  const linha = (rotulo, valor, cls = '') => <div className={`co-row ${cls}`}><span>{rotulo}</span><span>{valor}</span></div>;
  return (
    <div style={{ maxWidth: 640, margin: '0 auto' }}>
      {rever && <RevisaoPedido f={f} linhas={linhas} total={total} fechar={() => setRever(false)} confirmar={() => { setRever(false); revisto.current = true; enviar({ preventDefault() {} }); }} />}
      <section className="co-hero" aria-label="Compra segura">
        <span className="co-hero-i"><svg {...svg} width="22" height="22"><path d="M12 22s8-4 8-11V5l-8-3-8 3v6c0 7 8 11 8 11z" /><path d="M9 12l2 2 4-4" /></svg></span>
        <div><h1>Compra segura Sokofy</h1><p>Não paga agora. O vendedor aceita primeiro; depois paga na aplicação e o dinheiro fica retido até receber o produto.</p></div>
      </section>
      <ol className="co-steps" aria-label="Passo 1 de 3">
        <li className="is-active" aria-current="step"><span className="co-step-n">1</span><span className="co-step-t">Dados</span></li>
        <li><span className="co-step-n">2</span><span className="co-step-t">Confirmação</span></li>
        <li><span className="co-step-n">3</span><span className="co-step-t">Pedido</span></li>
      </ol>
      {item && <p style={{ fontSize: 13, color: 'var(--t3)', margin: '-6px 0 12px' }}>Só este produto. Os outros continuam no seu carrinho. <Link href="/carrinho" style={{ color: 'var(--b-600)', fontWeight: 700 }}>Ver carrinho</Link></p>}
      <section className="co-sum">
        <h2 className="bz-sect-h">O seu pedido{produto ? '' : ` · ${linhas.length} ${linhas.length > 1 ? 'produtos' : 'produto'}`}</h2>
        {linhas.map((l, k) => (
          <div className="co-line" key={k}>
            {imagem(l) ? <img className="co-thumb" src={cld(imagem(l), 120)} alt="" loading="lazy" decoding="async" /> : <span className="co-thumb co-thumb--ph" />}
            <div className="co-line-t"><b>{l.name}</b><span>{produto ? l.product?.bazar?.name || '' : `Quantidade: ${l.qty}`}</span></div>
            <div className="co-line-p tabular-nums">{mt((l.product?.price || 0) * l.qty)}</div>
          </div>
        ))}
        {produto && (
          <div className="co-qrow">
            <span>Quantidade</span>
            <div className="co-qty">
              <button type="button" aria-label="Diminuir" onClick={() => mudarQtd(linhas[0].qty - 1)}>−</button>
              <input type="text" inputMode="numeric" aria-label="Quantidade" value={linhas[0].qty} onChange={(e) => mudarQtd(parseInt(e.target.value, 10))} />
              <button type="button" aria-label="Aumentar" onClick={() => mudarQtd(linhas[0].qty + 1)}>+</button>
            </div>
          </div>
        )}
      </section>

      <div className="card u-mb-14" style={{ padding: '12px 14px' }}>
        {moradas.length > 0 && <div className="fg"><label htmlFor="ms">Usar morada guardada</label><SelectFolha titulo="Usar morada guardada" id="ms" defaultValue="" onChange={(e) => usarMorada(e.target.value)}><option value="">— escolher —</option>{moradas.map((a) => <option key={a.id} value={a.id}>{a.label}{a.isDefault ? ' ★' : ''} — {a.line}</option>)}</SelectFolha></div>}
        {Object.entries(zonas).map(([sid, z]) => (
          <div className="fg" key={sid}>
            <label htmlFor={`z-${sid}`}>Entrega — {z.nome || 'vendedor'} *</label>
            <SelectFolha titulo="Zona de entrega" id={`z-${sid}`} value={zonaSel[sid] || ''} onChange={(e) => setZonaSel((o) => { const n = { ...o }; if (e.target.value) n[sid] = e.target.value; else delete n[sid]; return n; })}>
              <option value="">— escolher zona —</option>{z.lista.map((x) => <option key={x.id} value={x.id}>{x.name}{x.fee != null ? ` — ${mt(x.fee)}` : ''}</option>)}
            </SelectFolha>
          </div>
        ))}
        <div style={{ display: 'flex', gap: 8 }}>
          <input className="input" placeholder="Código de cupão" value={f.cupao} onChange={(e) => set('cupao')(e.target.value.toUpperCase())} style={{ flex: 1, minWidth: 0, textTransform: 'uppercase' }} aria-label="Código de cupão" />
          <button className="btn btn-soft" type="button" onClick={() => setCupaoAtivo(f.cupao.trim())}>Aplicar</button>
        </div>
        {aviso && <p className="u-caption" role="status" style={{ marginTop: 4 }}>{aviso}</p>}
        <div style={{ marginTop: 10 }}>
          {t.promoSavings > 0 && linha('Promoções', `−${mt(t.promoSavings)}`, 'is-save')}
          {linha('Subtotal', mt(t.subtotal ?? subtotal))}
          {t.discount > 0 && linha('Cupão', `−${mt(t.discount)}`, 'is-save')}
          {linha('Entrega', t.shipping > 0 ? mt(t.shipping) : 'Combinada com o vendedor')}
          {linha('Total', mt(total), 'is-total')}
        </div>
      </div>

      <form className="card np-form-card co-form" id="co-form" onSubmit={enviar} noValidate>
        <Erro msg={erro} />
        {sec(1, 'Dados de entrega', 'Vão directamente para o vendedor combinar a entrega consigo')}
        <div className="fg"><label htmlFor="co-nm">Nome completo *</label><input id="co-nm" value={f.nome} onChange={(e) => set('nome')(e.target.value)} autoComplete="name" autoCapitalize="words" required /></div>
        <div className="row2">
          <div className="fg"><label htmlFor="co-ph">Telefone *</label><input id="co-ph" type="tel" inputMode="tel" autoComplete="tel" placeholder="+258 8X XXX XXXX" value={f.tel} onChange={(e) => set('tel')(mascaraTelefone(e.target.value))} required /></div>
          <div className="fg"><label htmlFor="co-loc">Cidade</label><input id="co-loc" placeholder="Maputo, Beira..." autoComplete="address-level2" value={f.cidade} onChange={(e) => set('cidade')(e.target.value)} /></div>
        </div>
        <div className="co-chips" aria-label="Cidades frequentes">{CIDADES.map((c) => <button key={c} type="button" className={`co-chip${f.cidade.trim().toLowerCase() === c.toLowerCase() ? ' on' : ''}`} onClick={() => set('cidade')(c)}>{c}</button>)}</div>
        <div className="fg" style={{ marginTop: 14 }}><label htmlFor="co-addr">Morada detalhada *</label><textarea id="co-addr" autoComplete="street-address" rows={2} placeholder="Bairro, rua, número..." value={f.morada} onChange={(e) => set('morada')(e.target.value)} required /></div>
        <label className="co-saveaddr" style={{ display: 'flex', alignItems: 'center', gap: 8, margin: '-4px 0 12px', fontSize: 13, color: 'var(--t2)', fontWeight: 600, cursor: 'pointer' }}><input type="checkbox" style={{ width: 18, height: 18, minHeight: 0, padding: 0, flex: 'none' }} checked={guardar} onChange={(e) => setGuardar(e.target.checked)} /> Guardar esta morada na minha conta</label>

        {sec(2, 'Localização no mapa', 'Opcional — ajuda o vendedor a encontrar o local')}
        <MapaEntrega ponto={ponto} definir={setPonto} erro={(m) => avisar(m, 'warn')} />

        {sec(3, 'Pagamento', 'Compra segura — só paga depois de o vendedor aceitar')}
        <ol className="co-flow">
          {[['O vendedor aceita o pedido', 'Só depois é que paga.', <polyline key="a" points="20 6 9 17 4 12" />],
            ['Paga com o PIN da carteira', 'O dinheiro fica retido na aplicação.', <g key="b"><rect x="5" y="11" width="14" height="10" rx="2" /><path d="M8 11V7a4 4 0 0 1 8 0v4" /></g>],
            ['Recebe e confere o produto', 'Mostra ao vendedor o código de 6 dígitos.', <path key="c" d="M21 16V8l-9-5-9 5v8l9 5 9-5zM3 8l9 5 9-5M12 13v8" />],
            ['O vendedor recebe', 'Só com o código, nunca antes.', <g key="d"><rect x="3" y="6" width="18" height="13" rx="2" /><path d="M3 10h18" /></g>]].map(([a, b, ico]) => (
            <li key={a}><span className="co-flow-i"><svg {...svg} width="15" height="15">{ico}</svg></span><div><b>{a}</b><span>{b}</span></div></li>
          ))}
        </ol>

        {sec(4, 'Observações', 'Opcional')}
        <div className="fg"><textarea rows={2} maxLength={300} aria-label="Observações" placeholder="Ex: tocar a campainha, entregar após as 18h..." value={f.notas} onChange={(e) => set('notas')(e.target.value)} /><div className="field-counter">{f.notas.length}/300</div></div>
        <div className="safety-note u-mb-18">
          <svg className="ico-inline" {...svg}><path d="M12 22s8-4 8-11V5l-8-3-8 3v6c0 7 8 11 8 11z" /></svg>
          <div><strong>Encomenda combinada directamente com o vendedor</strong>Confirme os dados acima com atenção antes de enviar.</div>
        </div>
        <p className="u-caption u-mb-14">{faltas.length ? <span style={{ color: 'var(--r-500)' }}>Falta: {faltas.join(', ')}</span> : 'Dados de entrega preenchidos.'}</p>
        <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }} id="co-actions">
          <button className="btn btn-primary" style={{ flex: 1, justifyContent: 'center' }} type="submit" disabled={busy}>{busy ? 'A enviar…' : 'Enviar pedido ao vendedor'}</button>
          <button className="btn btn-ghost" type="button" onClick={() => router.back()}>Cancelar</button>
        </div>
      </form>
      {barra && createPortal(
        <div className="sticky-cta">
          <div className="sc-total"><span>Total</span><b>{mt(total)}</b></div>
          <button type="submit" form="co-form" className="btn btn-primary" disabled={busy}><svg className="ico-inline" {...svg}><polyline points="20 6 9 17 4 12" /></svg> Enviar pedido</button>
        </div>, document.body)}
    </div>
  );
}
