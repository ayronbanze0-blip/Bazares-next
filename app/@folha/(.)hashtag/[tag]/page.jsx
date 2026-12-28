import Fluxo from '@/components/Fluxo';
import Pagina from '@/app/hashtag/[tag]/page';
export default function Folha(props) { return <Fluxo titulo="Hashtag"><Pagina {...props} /></Fluxo>; }
