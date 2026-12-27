import Fluxo from '@/components/Fluxo';
import Pagina from '@/app/encomendas/[id]/page';
export default function Folha(props) { return <Fluxo titulo="Encomenda"><Pagina {...props} /></Fluxo>; }
