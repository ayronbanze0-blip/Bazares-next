import Fluxo from '@/components/Fluxo';
import Pagina from '@/app/mais/[id]/page';
export default function Folha(props) { return <Fluxo titulo="Mais"><Pagina {...props} /></Fluxo>; }
