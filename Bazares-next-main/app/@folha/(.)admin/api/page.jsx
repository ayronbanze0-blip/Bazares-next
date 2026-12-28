import Fluxo from '@/components/Fluxo';
import Pagina from '@/app/admin/api/page';
export default function Folha(props) { return <Fluxo titulo="Api"><div className="fl-rota"><Pagina {...props} /></div></Fluxo>; }
