import Fluxo from '@/components/Fluxo';
import Pagina from '@/app/admin/disputas/page';
export default function Folha(props) { return <Fluxo titulo="Disputas"><div className="fl-rota"><Pagina {...props} /></div></Fluxo>; }
