import Empresa from '@/components/business/Empresa';
export const metadata = { title: 'Empresa' };
export default async function Page({ params }) { return <Empresa id={(await params).id} />; }
