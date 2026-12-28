import Fluxo from '@/components/Fluxo';
import Pagina from '@/app/admin/encomendas/page';
export default function Folha(props) { return <Fluxo titulo="Encomendas"><div className="fl-rota"><Pagina {...props} /></div></Fluxo>; }
