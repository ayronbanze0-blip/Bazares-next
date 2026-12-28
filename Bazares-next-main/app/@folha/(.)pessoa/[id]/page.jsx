import Fluxo from '@/components/Fluxo';
import Pagina from '@/app/pessoa/[id]/page';
export default function Folha(props) { return <Fluxo titulo="Perfil"><Pagina {...props} /></Fluxo>; }
