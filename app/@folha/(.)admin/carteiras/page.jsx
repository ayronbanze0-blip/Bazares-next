import Fluxo from '@/components/Fluxo';
import Pagina from '@/app/admin/carteiras/page';
export default function Folha(props) { return <Fluxo titulo="Carteiras"><div className="fl-rota"><Pagina {...props} /></div></Fluxo>; }
