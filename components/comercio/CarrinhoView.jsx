'use client';
import { GuardarDepois, GuardadosDepois } from './FolhasLote1';
import { useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useCarrinho, precoUnit } from '@/lib/carrinho';
import { cld, mt } from '@/lib/format';
import Icone from '@/components/Icone';
import { confirmar } from '@/lib/camadas';
import { avisar } from '@/lib/avisos';
import { registarMenuPagina } from '@/lib/menu-pagina';

export default function CarrinhoView() {
  const { itens, pronto, erro, recarregar, qtd, total, definirQtd, remover, limpar } = useCarrinho();
  const router = useRouter();
  const barra = pronto && itens.length > 0;
  useEffect(() => { // total e botão sempre visíveis em mobile, como no vanilla
    if (!barra) return undefined;
    document.body.classList.add('has-sticky-cta');
    return () => document.body.classList.remove('has-sticky-cta');
  }, [barra]);
  async function esvaziar() { if (await confirmar('Remover todos os artigos do carrinho?')) await limpar(); }
  const esvaziarRef = useRef(esvaziar); esvaziarRef.current = esvaziar;
  useEffect(() => registarMenuPagina(() => [{ ico: 'trash', label: 'Esvaziar o carrinho', danger: true, run: () => esvaziarRef.current() }]), []);
  const copiarLista = () => {
    const texto = [...itens.map((i) => `${i.qty} x ${i.name || i.product?.name}: ${mt(precoUnit(i) * i.qty)}`), `Total: ${mt(total)} (sem entrega)`].join('\n');
    navigator.clipboard?.writeText(texto).then(() => avisar('Lista copiada.'), () => avisar('Não foi possível copiar.'));
  };
  if (!pronto) return <div className="empty" aria-busy="true">A carregar…</div>;
  if (erro && !itens.length) return <div className="empty" role="alert"><h3>Não foi possível abrir o carrinho</h3><p>Verifique a internet e tente outra vez.</p><button type="button" className="btn btn-primary" onClick={recarregar}>Tentar de novo</button></div>;
  if (!itens.length) return <div className="empty"><GuardadosDepois /><div className="empty-ico"><Icone n="cart" s={24} w={2} /></div><h3>O seu carrinho está vazio</h3><p>Os produtos que adicionares aparecem aqui.</p><Link className="btn btn-primary" href="/produtos">Explorar produtos</Link></div>;
  const multi = itens.length > 1;
  return (
    <div className="cart-grid">
      <div className="cart-list">
        {itens.map((i) => {
          const img = i.image || i.product?.images?.[0]?.url || '';
          const unit = precoUnit(i);
          return (
            <div className="cart-item" key={i.id}>
              <div className="cart-img">{img ? <img loading="lazy" decoding="async" src={cld(img, 200)} alt="" /> : <div className="cart-img-ph" />}</div>
              <div className="cart-info">
                <div className="cart-name">{i.name || i.product?.name}</div>
                <div className="cart-unit">{mt(unit)} / un.</div>
                <div className="cart-row">
                  <div className="qty-step" role="group" aria-label="Quantidade">
                    <button type="button" aria-label="Diminuir quantidade" onClick={() => definirQtd(i.id, i.qty - 1)} disabled={i.qty <= (i.minOrderQty || 1)}>−</button>
                    <span aria-live="polite">{i.qty}</span>
                    <button type="button" aria-label="Aumentar quantidade" onClick={() => definirQtd(i.id, i.qty + 1)}>+</button>
                  </div>
                  <div className="cart-line">{mt(unit * i.qty)}</div>
                </div>
                {i.qty < (i.minOrderQty || 1) && <p className="u-caption" role="alert">Mínimo de {i.minOrderQty} unidades. <button type="button" className="btn btn-ghost btn-sm" onClick={() => definirQtd(i.id, i.minOrderQty)}>Ajustar</button></p>}
                {multi && <button type="button" className="cart-buy-one" onClick={() => router.push(`/checkout?item=${encodeURIComponent(i.id)}`)}>Comprar só este</button>}
              </div>
              <GuardarDepois i={i} />
              <button className="cart-remove" type="button" onClick={() => remover(i.id)} aria-label="Remover do carrinho"><Icone n="trash" s={18} w={2} /></button>
            </div>
          );
        })}
      </div>
      <div className="cart-summary">
        <h2 className="cart-sum-title">Resumo</h2>
        <div className="cart-sum-row"><span>Subtotal · {qtd} {qtd === 1 ? 'item' : 'itens'}</span><b>{mt(total)}</b></div>
        <div className="cart-sum-row"><span>Entrega</span><span className="cart-sum-note">Combinada com o vendedor</span></div>
        <div className="cart-sum-total"><span>Total</span><b>{mt(total)}</b></div>
        <Link className="btn btn-primary btn-block" href="/checkout">{multi ? 'Comprar tudo' : 'Finalizar compra'}</Link>
        <Link className="btn btn-tertiary btn-block btn-sm" href="/produtos">Continuar a comprar</Link>
        <button className="btn btn-tertiary btn-block btn-sm" type="button" onClick={copiarLista}>Copiar lista do carrinho</button>
        <button className="btn btn-tertiary btn-block btn-sm" type="button" onClick={esvaziar}>Esvaziar carrinho</button>
        <GuardadosDepois />
        <p className="cart-sum-pay">Pagamento seguro dentro da aplicação, por M-Pesa ou e-Mola.</p>
      </div>
      {createPortal(
        <div className="sticky-cta">
          <div className="sc-total"><span>Total</span><b>{mt(total)}</b></div>
          <button type="button" className="btn btn-primary" onClick={() => router.push('/checkout')}>{multi ? 'Comprar tudo' : 'Finalizar compra'}</button>
        </div>, document.body)}
    </div>
  );
}
