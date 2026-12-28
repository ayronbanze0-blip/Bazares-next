import Fluxo from '@/components/Fluxo';
import Pagina from '@/app/eventos/page';
export default function Folha(props) { return <Fluxo titulo="Sokofy Events"><div className="fl-rota"><Pagina {...props} /></div></Fluxo>; }
