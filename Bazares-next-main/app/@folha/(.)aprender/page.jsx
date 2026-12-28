import Fluxo from '@/components/Fluxo';
import Pagina from '@/app/aprender/page';
export default function Folha(props) { return <Fluxo titulo="Soko Learn"><div className="fl-rota"><Pagina {...props} /></div></Fluxo>; }
