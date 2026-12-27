import Fluxo from '@/components/Fluxo';
import Pagina from '@/app/comunidades/[slug]/page';
export default function Folha(props) { return <Fluxo titulo="Comunidade"><Pagina {...props} /></Fluxo>; }
