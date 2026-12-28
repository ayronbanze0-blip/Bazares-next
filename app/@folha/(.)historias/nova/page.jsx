import Fluxo from '@/components/Fluxo';
import Pagina from '@/app/historias/nova/page';
export default function Folha(props) { return <Fluxo titulo="Nova história"><div className="fl-rota"><Pagina {...props} /></div></Fluxo>; }
