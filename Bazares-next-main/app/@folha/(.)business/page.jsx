import Fluxo from '@/components/Fluxo';
import Pagina from '@/app/business/page';
export default function Folha(props) { return <Fluxo titulo="Sokofy Business"><div className="fl-rota"><Pagina {...props} /></div></Fluxo>; }
