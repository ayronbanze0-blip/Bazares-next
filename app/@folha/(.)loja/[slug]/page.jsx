import Fluxo from '@/components/Fluxo';
import Pagina from '@/app/loja/[slug]/page';
export default function Folha(props) { return <Fluxo titulo="Loja"><Pagina {...props} /></Fluxo>; }
