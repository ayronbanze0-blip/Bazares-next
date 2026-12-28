import Fluxo from '@/components/Fluxo';
import Pagina from '@/app/vagas/page';
export default function Folha(props) { return <Fluxo titulo="Sokofy Jobs"><div className="fl-rota"><Pagina {...props} /></div></Fluxo>; }
