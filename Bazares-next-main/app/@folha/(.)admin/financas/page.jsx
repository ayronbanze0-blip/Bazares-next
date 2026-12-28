import Fluxo from '@/components/Fluxo';
import Pagina from '@/app/admin/financas/page';
export default function Folha(props) { return <Fluxo titulo="Financas"><div className="fl-rota"><Pagina {...props} /></div></Fluxo>; }
