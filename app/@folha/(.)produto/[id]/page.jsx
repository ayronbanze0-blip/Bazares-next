import Fluxo from '@/components/Fluxo';
import Pagina from '@/app/produto/[id]/page';
export default function Folha(props) { return <Fluxo titulo="Produto"><Pagina {...props} /></Fluxo>; }
