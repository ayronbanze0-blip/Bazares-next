import RequireAuth from '@/components/auth/RequireAuth';
import ServicoForm from '@/components/forms/ServicoForm';
import Barra from '@/components/ecossistema/Barra';
import '../../../novo-produto/vanilla.css';
export const metadata = { title: 'Editar serviço', robots: { index: false, follow: false } };
export default async function Page({ params }) {
  const { id } = await params;
  return (
    <RequireAuth>
      <div className="pg-np pg-body hm">
        <Barra />
        <header className="sv-hero"><h1 className="tb-dup">Editar serviço</h1><p>Aparece em Sokofy Services com o botão «Contratar».</p></header>
        <ServicoForm id={id} />
      </div>
    </RequireAuth>
  );
}
