'use client';
import { useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { request } from '@/lib/api';
import { checkoutIniciado, encomendaCriada } from '@/lib/analytics';
import { useSession } from '@/lib/session';
import { useCarrinho } from '@/lib/carrinho';
import { mt } from '@/lib/format';
import Campo, { Erro } from '@/components/auth/Campo';
import Mente from '@/lib/mente';
import { rotaDe } from '@/lib/mente-rotas';
import SelectFolha from '@/components/ui/SelectFolha';

const PAGAMENTOS = ['M-Pesa', 'e-Mola', 'Mkesh', 'Transferência Bancária']; // sem "na entrega": pagamentos só dentro da aplicação

// Compra segura: nada é cobrado aqui; o pedido segue para o vendedor (paymentMode 'SEGURA', como no vanilla).
export default function CheckoutView({ produto, qtd, item }) {
  const { user } = useSession();
  const carrinho = useCarrinho();
  const router = useRouter();
  const [linhas, setLinhas] = useState(null); // [{ productId, qty, name, product }]
  const [moradas, setMoradas] = useState([]);
  const [zonas, setZonas] = useState({}); // sellerId -> { bazarId, nome, lista }
  const [zonaSel, setZonaSel] = useState({});
  const [f, setF] = useState({ nome: user?.name || '', tel: user?.phone || '', morada: '', cidade: '', notas: '', pag: PAGAMENTOS[0], cupao: '' });
  const [cupaoAtivo, setCupaoAtivo] = useState('');
  const [quote, setQuote] = useState(null);
  const [aviso, setAviso] = useState('');
  const [erro, setErro] = useState('');
  const [busy, setBusy] = useState(false);
  const set = (k) => (v) => setF((o) => ({ ...o, [k]: v }));

  // 1) Itens: "comprar agora" (?produto=) ou carrinho (todo, ou só ?item=)
  useEffect(() => {
    if (produto) {
      request('GET', `/products/${encodeURIComponent(produto)}`).then((r) => {
        const p = r?.data?.product || r?.data;
        setLinhas(p ? [{ productId: p.id, qty: Math.max(1, Math.min(p.stock || 1, Number(qtd) || 1)), name: p.name, product: p }] : []);
      }).catch(() => setLinhas([]));
    } else if (carrinho.pronto) {
      const l = carrinho.itens.filter((i) => !item || i.id === item);
      setLinhas(l.map((i) => ({ productId: i.productId || i.product?.id, qty: i.qty, name: i.name || i.product?.name, product: i.product, cartId: i.id })));
    }
  }, [produto, qtd, item, carrinho.pronto, carrinho.itens]);

  // 2) Moradas guardadas e zonas de entrega por vendedor
  useEffect(() => { request('GET', '/addresses').then((r) => setMoradas(r?.data?.addresses || [])).catch(() => {}); }, []);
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
    setErro(''); setBusy(true); unica.current = true;
    const morada = f.cidade.trim() ? `${f.morada.trim()}, ${f.cidade.trim()}` : f.morada.trim();
    const corpo = { ...corpoBase, buyerName: f.nome.trim(), buyerPhone: f.tel.trim(), address: morada, payment: f.pag, notes: f.notas.trim() || undefined };
    const inicio = Date.now() - 5000; // folga de relógio entre o telemóvel e o servidor
    // Tudo o que acontece DEPOIS de a encomenda existir (1.ª tentativa, repetição ou encomenda que afinal já tinha sido criada).
    // Falhas aqui nunca podem repetir o pedido nem duplicar a compra.
    async function concluir(r, jaExistia) {
      const ordens = r?.data?.orders || (r?.data?.order ? [r.data.order] : []);
      try {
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
        if (tr.jaFeito) return router.replace(feito.length === 1 && feito[0]?.id ? `/encomendas/${feito[0].id}` : '/encomendas?vista=compras');
        return concluir(tr.resultado, false);
      }
      if (tr && (tr.foi || tr.perguntou)) return;
      if (tr && tr.repetido && !tr.ok) return setErro(tr.razao || err?.message || 'Não foi possível enviar o pedido.');
      setErro(err?.message || 'Não foi possível enviar o pedido.');
    }
  }

  if (linhas === null) return <div className="nx-empty" aria-busy="true">A carregar…</div>;
  if (!linhas.length) return <div className="nx-empty"><h3>Nada para comprar</h3><p>O carrinho está vazio ou o produto já não está disponível.</p><Link className="btn btn-primary" href="/produtos">Ver produtos</Link></div>;
  const t = quote?.totals || {};
  const subtotal = linhas.reduce((s, l) => s + (l.product?.price || 0) * l.qty, 0);
  return (
    <form onSubmit={enviar} noValidate>
      <Erro msg={erro} />
      <h2 className="nx-sec" style={{ marginTop: 0 }}>Itens</h2>
      {linhas.map((l, k) => <div key={k} className="cart-sum-row"><span>{l.qty}× {l.name}</span><b>{mt((l.product?.price || 0) * l.qty)}</b></div>)}

      <h2 className="nx-sec">Entrega</h2>
      {moradas.length > 0 && <div className="fg"><label htmlFor="ms">Usar morada guardada</label><SelectFolha titulo="Usar morada guardada" id="ms" defaultValue="" onChange={(e) => usarMorada(e.target.value)}><option value="">— escolher —</option>{moradas.map((a) => <option key={a.id} value={a.id}>{a.label}{a.isDefault ? ' ★' : ''} — {a.line}</option>)}</SelectFolha></div>}
      <Campo label="Nome de quem recebe" name="nome" value={f.nome} onChange={set('nome')} autoComplete="name" required />
      <Campo label="Telefone" name="tel" type="tel" value={f.tel} onChange={set('tel')} inputMode="tel" autoComplete="tel" required />
      <Campo label="Morada" name="morada" value={f.morada} onChange={set('morada')} autoComplete="street-address" required />
      <Campo label="Cidade / bairro" name="cidade" value={f.cidade} onChange={set('cidade')} autoComplete="address-level2" />
      {Object.entries(zonas).map(([sid, z]) => (
        <div className="fg" key={sid}>
          <label htmlFor={`z-${sid}`}>Entrega — {z.nome || 'vendedor'} *</label>
          <SelectFolha titulo="Zona de entrega" id={`z-${sid}`} value={zonaSel[sid] || ''} onChange={(e) => setZonaSel((o) => { const n = { ...o }; if (e.target.value) n[sid] = e.target.value; else delete n[sid]; return n; })}>
            <option value="">— escolher zona —</option>{z.lista.map((x) => <option key={x.id} value={x.id}>{x.name}</option>)}
          </SelectFolha>
        </div>
      ))}
      <Campo label="Notas para o vendedor (opcional)" name="notas" value={f.notas} onChange={set('notas')} />

      <h2 className="nx-sec">Pagamento</h2>
      <div className="fg"><label htmlFor="pag">Método</label><SelectFolha titulo="Método" id="pag" value={f.pag} onChange={(e) => set('pag')(e.target.value)}>{PAGAMENTOS.map((p) => <option key={p}>{p}</option>)}</SelectFolha></div>
      <p className="u-caption">Compra segura com código: nada é cobrado agora. O pagamento faz-se dentro da aplicação, depois de o vendedor aceitar.</p>

      <div style={{ display: 'flex', gap: 8, margin: '12px 0 4px' }}>
        <input className="input" placeholder="Código de cupão" value={f.cupao} onChange={(e) => set('cupao')(e.target.value.toUpperCase())} style={{ flex: 1, minWidth: 0 }} aria-label="Código de cupão" />
        <button className="btn btn-outline" type="button" onClick={() => setCupaoAtivo(f.cupao.trim())}>Aplicar</button>
      </div>
      {aviso && <p className="u-caption" role="status">{aviso}</p>}

      <div className="cart-summary" style={{ marginTop: 14 }}>
        {t.promoSavings > 0 && <div className="cart-sum-row"><span>Promoções</span><span>−{mt(t.promoSavings)}</span></div>}
        <div className="cart-sum-row"><span>Subtotal</span><b>{mt(t.subtotal ?? subtotal)}</b></div>
        {t.discount > 0 && <div className="cart-sum-row"><span>Cupão</span><span>−{mt(t.discount)}</span></div>}
        <div className="cart-sum-row"><span>Entrega</span><span>{t.shipping > 0 ? mt(t.shipping) : 'Combinada com o vendedor'}</span></div>
        <div className="cart-sum-total"><span>Total</span><b>{mt(t.total ?? subtotal)}</b></div>
        <button className="btn btn-primary" type="submit" disabled={busy} style={{ width: '100%' }}>{busy ? 'A enviar…' : 'Enviar pedido'}</button>
      </div>
    </form>
  );
}
