import '@/app/styles/vanilla/pages/carrinho.css';
import RequireAuth from '@/components/auth/RequireAuth';
import CarrinhoView from '@/components/comercio/CarrinhoView';
export const metadata = { title: 'Carrinho', robots: { index: false, follow: false } };
export default function Carrinho() {
  return (
    <RequireAuth>
      <div id="view" className="pg-body">
        <div className="pg-hero pg-hero--compact">
          <div className="pg-hero-content">
            <div className="section-pill"><svg className="ico-inline" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><circle cx="9" cy="21" r="1" /><circle cx="20" cy="21" r="1" /><path d="M1 1h4l2.68 13.39a2 2 0 0 0 2 1.61h9.72a2 2 0 0 0 2-1.61L23 6H6" /></svg> Carrinho</div>
            <h1>O meu carrinho</h1>
          </div>
        </div>
        <CarrinhoView />
      </div>
    </RequireAuth>
  );
}
