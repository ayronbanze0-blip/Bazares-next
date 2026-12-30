import DetalheServico from '@/components/servicos/DetalheServico';

export const metadata = { title: 'Serviço' };

export default async function Page({ params }) {
  return <DetalheServico id={(await params).id} />;
}
