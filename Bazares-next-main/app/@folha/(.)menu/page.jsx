import Fluxo from '@/components/Fluxo';
import Pagina from '@/app/menu/page';
export default function Folha(props) { return <Fluxo titulo="Menu"><div className="fl-rota"><Pagina {...props} /></div></Fluxo>; }
