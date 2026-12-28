import Fluxo from '@/components/Fluxo';
import Pagina from '@/app/ecossistema/painel/page';
export default function Folha(props) { return <Fluxo titulo="Painel"><div className="fl-rota"><Pagina {...props} /></div></Fluxo>; }
