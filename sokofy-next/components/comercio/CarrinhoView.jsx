'use client';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useCarrinho, precoUnit } from '@/lib/carrinho';
import { cld, mt } from '@/lib/format';

export default function CarrinhoView() {
  const { itens, pronto, qtd, total, definirQtd, remover, limpar } = useCarrinho();
  const router = useRouter();
  if (!pronto) return <div className="nx-empty" aria-busy="true">A carregar…</div>;
  if (!itens.length) return <div className="nx-empty"><h3>O carrinho está vazio</h3><p>Adicione produtos para os comprar de uma só vez.</p><Link className="btn btn-primary" href="/produtos">Ver produtos</Link></div>;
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
                    <button type="button" aria-label="Diminuir quantidade" onClick={() => definirQtd(i.id, i.qty - 1)} disabled={i.qty <= 1}>−</button>
                    <span aria-live="polite">{i.qty}</span>
                    <button type="button" aria-label="Aumentar quantidade" onClick={() => definirQtd(i.id, i.qty + 1)}>+</button>
                  </div>
                  <div className="cart-line">{mt(unit * i.qty)}</div>
                </div>
                {multi && <button type="button" className="cart-buy-one" onClick={() => router.push(`/checkout?item=${encodeURIComponent(i.id)}`)}>Comprar só este</button>}
              </div>
              <button className="cart-remove" type="button" onClick={() => remover(i.id)} aria-label="Remover do carrinho">✕</button>
            </div>
          );
        })}
      </div>
      <div className="cart-summary">
        <h2 className="cart-sum-title">Resumo</h2>
        <div className="cart-sum-row"><span>Subtotal · {qtd} {qtd === 1 ? 'item' : 'itens'}</span><b>{mt(total)}</b></div>
        <div className="cart-sum-row"><span>Entrega</span><span className="cart-sum-note">Combinada com o vendedor</span></div>
        <div className="cart-sum-total"><span>Total</span><b>{mt(total)}</b></div>
        <Link className="btn btn-primary" href="/checkout" style={{ display: 'block', textAlign: 'center' }}>{multi ? 'Comprar tudo' : 'Finalizar compra'}</Link>
        <Link className="btn btn-outline" href="/produtos" style={{ display: 'block', textAlign: 'center', marginTop: 8 }}>Continuar a comprar</Link>
        <button className="btn btn-outline" type="button" onClick={limpar} style={{ width: '100%', marginTop: 8 }}>Esvaziar carrinho</button>
        <p className="cart-sum-pay">Pagamento seguro dentro da aplicação, por M-Pesa ou e-Mola.</p>
      </div>
    </div>
  );
}
