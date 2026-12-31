'use client';
import Icone from '@/components/Icone';
import { efeitoCarrinho, saltarContador } from '@/lib/efeitos';
import { verificarProposta, guardarProposta, vigiarPreco } from '@/lib/propostas';
import { tocar } from '@/lib/sfx';
import Link from 'next/link';
import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { usePathname, useRouter } from 'next/navigation';
import { request } from '@/lib/api';
import { enfileirar } from '@/lib/fila-acoes';
import { avisar } from '@/lib/avisos';
import { useSession } from '@/lib/session';
import { useCarrinho } from '@/lib/carrinho';
import { mt } from '@/lib/format';
import Camada from '@/components/ui/Camada';
import PartilharFeed from '@/components/social/PartilharFeed';

// Porta das acções de product.html: favorito, quantidade, Encomendar, "Ainda está disponível?", carrinho,
// gostei/partilhar, caixa de compra segura e barra fixa em mobile.
const S = { viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor', strokeWidth: 2, strokeLinecap: 'round', strokeLinejoin: 'round', 'aria-hidden': true };
const Raio = () => <svg className="ico-inline" {...S}><polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2" /></svg>;
const Carro = (p) => <svg {...S} {...p}><circle cx="9" cy="21" r="1" /><circle cx="20" cy="21" r="1" /><path d="M1 1h4l2.68 13.39a2 2 0 0 0 2 1.61h9.72a2 2 0 0 0 2-1.61L23 6H6" /></svg>;
const CORACAO = 'M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z';

function useEntrar() {
  const router = useRouter(); const path = usePathname();
  return () => router.push('/entrar?next=' + encodeURIComponent(path || '/'));
}

export function FavoritoProduto({ productId, inicial = false }) {
  const { logado } = useSession(); const entrar = useEntrar();
  const [fav, setFav] = useState(inicial);
  async function alternar() {
    if (!logado) return entrar();
    const antes = fav; setFav(!antes);
    try { const r = await request('POST', `/products/${encodeURIComponent(productId)}/favorite`); if (r?.data?.isFavorite != null) setFav(r.data.isFavorite); avisar((r?.data?.isFavorite ?? !antes) ? 'Adicionado aos favoritos.' : 'Removido dos favoritos.', 'ok'); }
    catch (e) {
      if (e?.networkError) { const r = enfileirar(`favorite:${productId}`, 'favorite', { productId }, 'favorito', { alternancia: true }); avisar(r === 'cancelada' ? 'Alteração anulada.' : 'Sem ligação — o favorito vai ser guardado quando a internet voltar.', 'warn', 4000); }
      else { setFav(antes); avisar(e?.message || 'Não foi possível guardar.', 'err'); }
    }
  }
  return (
    <button type="button" className="btn-icon" data-fav-produto style={{ fontSize: 20, flexShrink: 0 }} onClick={alternar} aria-pressed={fav} aria-label={fav ? 'Remover dos favoritos' : 'Adicionar aos favoritos'}>
      <svg className="ico-inline" {...S} fill={fav ? 'currentColor' : 'none'}><path d={CORACAO} /></svg>
    </button>
  );
}

export function Reaccoes({ produto }) {
  const { logado } = useSession(); const entrar = useEntrar();
  const [g, setG] = useState({ likeCount: 0, myReaction: 0, shareCount: 0 });
  const id = encodeURIComponent(produto.id);
  useEffect(() => { request('GET', `/feed/PRODUCT/${id}/engagement`).then((r) => setG((o) => ({ ...o, ...(r?.data || {}) }))).catch(() => {}); }, [id]);
  async function gostar() {
    if (!logado) return entrar();
    const antes = g; const tinha = g.myReaction > 0;
    tocar(tinha ? 'unlike' : 'like');
    setG({ ...g, myReaction: tinha ? 0 : 1, likeCount: Math.max(0, (g.likeCount || 0) + (tinha ? -1 : 1)) });
    try { const d = (await request('POST', `/feed/PRODUCT/${id}/react`, { body: { value: tinha ? g.myReaction : 1 } }))?.data; if (d) setG((o) => ({ ...o, ...d })); }
    catch (e) { setG(antes); avisar(e?.message || 'Não foi possível reagir.', 'err'); }
  }
  return (
    <div id="pd-reactions" style={{ display: 'flex', alignItems: 'center', gap: 4, marginTop: 10, paddingTop: 10, borderTop: '1px solid var(--brd)' }}>
      <button type="button" className="btn-icon btn-sm" onClick={gostar} aria-label="Gostei" aria-pressed={g.myReaction > 0} style={g.myReaction > 0 ? { color: 'var(--b-600)' } : undefined}>
        <svg className="ico-inline" {...S} fill={g.myReaction > 0 ? 'currentColor' : 'none'}><path d="M14 9V5a3 3 0 0 0-3-3l-4 9v11h11.28a2 2 0 0 0 2-1.7l1.38-9a2 2 0 0 0-2-2.3zM7 22H4a2 2 0 0 1-2-2v-7a2 2 0 0 1 2-2h3" /></svg>
        <span>{g.likeCount || ''}</span>
      </button>
      <span style={{ marginLeft: 'auto' }}><PartilharFeed tipo="PRODUCT" id={produto.id} slug={produto.slug} titulo={produto.name} contagem={g.shareCount || null} /></span>
    </div>
  );
}

export function CompraProduto({ produto }) {
  // Como no vanilla, o cabeçalho mostra o nome do produto.
  const { user, logado, pronto } = useSession();
  const { adicionar } = useCarrinho();
  const router = useRouter(); const entrar = useEntrar();
  const stock = Math.max(0, Number(produto.stock) || 0);
  const minimo = produto.minOrderQty || 1;
  const [qty, setQty] = useState(minimo);
  // Mesma regra do servidor: o preço por grosso só vale se for mais baixo.
  const unitario = produto.wholesalePrice > 0 && produto.wholesaleMinQty > 1 && qty >= produto.wholesaleMinQty && produto.wholesalePrice < produto.price ? produto.wholesalePrice : produto.price;
  const [ok, setOk] = useState(false);
  const [busy, setBusy] = useState(false);
  const [oferta, setOferta] = useState(null); // valor proposto (folha aberta)
  const [barra, setBarra] = useState(false);
  const proprio = !!user && user.id === produto.sellerId;
  const compravel = stock > 0 && !proprio;

  useEffect(() => { // barra fixa: só existe enquanto esta página está montada
    if (!compravel) return undefined;
    setBarra(true); document.body.classList.add('has-sticky-cta');
    return () => { setBarra(false); document.body.classList.remove('has-sticky-cta'); };
  }, [compravel]);

  const limitar = (n) => setQty(Math.max(minimo, Math.min(stock || minimo, n || minimo)));
  const encomendar = () => (logado ? router.push(`/checkout?produto=${encodeURIComponent(produto.id)}&qtd=${qty}`) : entrar());
  async function carrinho(e) {
    if (!logado) return entrar();
    if (busy) return; setBusy(true);
    efeitoCarrinho(e?.currentTarget);
    try { await adicionar(produto.id, qty); saltarContador(); setOk(true); avisar('Adicionado ao carrinho.', 'ok'); setTimeout(() => setOk(false), 1900); }
    catch (err) { tocar('err'); avisar(err?.message || 'Não foi possível adicionar.', 'err'); }
    setBusy(false);
  }
  async function falar(rascunho) {
    if (!logado) return entrar();
    if (rascunho) { try { sessionStorage.setItem('bz_chat_draft_' + produto.sellerId, rascunho); } catch {} }
    try { const r = await request('GET', `/chat/with/${encodeURIComponent(produto.sellerId)}`); const c = r?.data?.chat || r?.data; c?.id ? router.push(`/conversas/${c.id}`) : avisar('Conversa indisponível.', 'err'); }
    catch (e) { avisar(e?.message || 'Não foi possível abrir a conversa.', 'err'); }
  }
  const baixaAvisada = useRef(false);
  function enviarOferta() {
    const v = Math.round(Number(oferta));
    const aviso = verificarProposta({ uid: user?.id, produtoId: produto.id, preco: produto.price, valor: v });
    if (aviso) return avisar(aviso, 'warn', 5000);
    if (v < produto.price * 0.5 && !baixaAvisada.current) { baixaAvisada.current = true; return avisar('É menos de metade do preço. Toque em Enviar outra vez se quer mesmo propor este valor.', 'warn', 5000); }
    guardarProposta(user?.id, produto.id, v);
    setOferta(null);
    falar(`Olá! Gostava de propor ${mt(v)} por "${produto.name}" (preço atual ${mt(produto.price)}). Podemos combinar?`);
  }

  const [queda, setQueda] = useState(null);
  useEffect(() => { if (pronto) setQueda(vigiarPreco(user?.id, produto.id, Number(produto.price))); }, [pronto, user?.id, produto.id, produto.price]);

  if (stock <= 0) return <div className="alert a-err">Produto esgotado</div>;
  if (proprio) return <Reaccoes produto={produto} />;
  return (
    <>
      {queda && <div className="pd-drop" role="status"><Icone n="tag" s={16} w={2} /><span>Baixou de <s>{mt(queda.de)}</s> para <b>{mt(queda.para)}</b> (-{Math.max(1, Math.round((1 - queda.para / queda.de) * 100))}%) desde a sua última visita.</span></div>}
      <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 14 }}>
        <label htmlFor="qty-i" style={{ textTransform: 'none', fontWeight: 500, color: 'var(--t2)', whiteSpace: 'nowrap', fontSize: 13 }}>Quantidade:</label>
        <div className="pd-qty" role="group" aria-label="Quantidade">
          <button type="button" className="qty-btn" aria-label="Diminuir" onClick={() => limitar(qty - 1)}>−</button>
          <input type="number" id="qty-i" value={qty} min={minimo} max={stock} inputMode="numeric" onChange={(e) => limitar(parseInt(e.target.value, 10))} />
          <button type="button" className="qty-btn" aria-label="Aumentar" onClick={() => limitar(qty + 1)}>+</button>
        </div>
      </div>
      <div style={{ display: 'flex', gap: 9, flexWrap: 'wrap', marginBottom: 10 }} id="pd-cta-row">
        <button type="button" className="btn btn-primary pd-buy" style={{ flex: 1, justifyContent: 'center', minHeight: 48 }} disabled={!pronto} onClick={encomendar}><Raio /> Encomendar</button>
      </div>
      <Link href={`/comparar?ids=${produto.id}`} className="btn btn-outline btn-sm" style={{ width: '100%' }}>Comparar este produto</Link>
      {logado && (
        <div className="pd-ask">
          <div className="pd-ask-h"><span className="pd-ask-ic"><svg {...S} width="20" height="20"><path d="M4 5h16v11H9l-5 4z" /></svg></span><div><b>Ainda está disponível?</b><small>Pergunte antes de decidir</small></div></div>
          <div className="pd-ask-b">
            <button type="button" className="btn btn-primary btn-sm" onClick={() => falar(`Olá! Tenho interesse em "${produto.name}" (${mt(produto.price)}). Ainda está disponível?`)}>Tenho interesse</button>
            <button type="button" className="btn btn-soft btn-sm" onClick={() => { baixaAvisada.current = false; setOferta(Math.round(produto.price * 0.9)); }}>Propor preço</button>
            <button type="button" className="btn btn-ghost btn-sm" onClick={() => falar()}>Falar com o vendedor</button>
          </div>
        </div>
      )}
      <button type="button" className={`pd-cart-card${ok ? ' done' : ''}`} id="pd-cart-card" disabled={busy || !pronto} onClick={carrinho}>
        <span className="pcc-ic"><Carro /></span><span className="pcc-lb">Adicionar ao carrinho</span><span className="pcc-ok">✓ Adicionado!</span>
      </button>
      <Reaccoes produto={produto} />
      <div className="pd-safe u-mt-12" role="note" aria-label="Compra segura">
        <div className="pd-safe-h"><span className="pd-safe-i"><svg {...S} width="18" height="18"><path d="M12 22s8-4 8-11V5l-8-3-8 3v6c0 7 8 11 8 11z" /><path d="M9 12l2 2 4-4" /></svg></span><div><b>Compra segura Sokofy</b><span>O seu dinheiro só chega ao vendedor quando receber o produto.</span></div></div>
        <ol className="pd-safe-s"><li><i>1</i>Faz o pedido</li><li><i>2</i>Vendedor aceita</li><li><i>3</i>Paga e fica retido</li><li><i>4</i>Entrega com código</li></ol>
      </div>
      {oferta !== null && (
        <Camada variante="sheet" titulo="Propor um preço" fechar={() => setOferta(null)}>
          <p style={{ fontSize: 13, color: 'var(--t3)', marginBottom: 14 }}>Preço atual: <strong>{mt(produto.price)}</strong>. A proposta é enviada ao vendedor pelo chat.</p>
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginBottom: 14 }}>{[5, 10, 15].map((n) => <button key={n} type="button" className="btn btn-soft btn-sm" onClick={() => setOferta(Math.round(produto.price * (1 - n / 100)))}>-{n}%</button>)}</div>
          <div className="fg" style={{ marginBottom: 14 }}><label htmlFor="offer-val">O seu valor proposto (MT)</label><input type="number" id="offer-val" min="1" value={oferta} onChange={(e) => setOferta(e.target.value)} /></div>
          <button type="button" className="btn btn-primary btn-block" onClick={enviarOferta}>Enviar proposta</button>
        </Camada>
      )}
      {barra && createPortal(
        <div className="sticky-cta pd-sticky">
          <div className="sc-total"><span>Total</span><b>{mt(unitario * qty)}</b></div>
          <button type="button" className="btn btn-soft" aria-label="Adicionar ao carrinho" onClick={carrinho}><Carro className="ico-inline" /></button>
          <button type="button" className="btn btn-primary pd-buy" onClick={encomendar}><Raio /> Encomendar</button>
        </div>, document.body)}
    </>
  );
}
