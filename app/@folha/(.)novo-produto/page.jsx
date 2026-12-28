import Fluxo from '@/components/Fluxo';
import Pagina from '@/app/novo-produto/page';
export default function Folha(props) { return <Fluxo titulo="Novo produto"><div className="fl-rota"><Pagina {...props} /></div></Fluxo>; }
