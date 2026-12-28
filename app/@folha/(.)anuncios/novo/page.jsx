import Fluxo from '@/components/Fluxo';
import Pagina from '@/app/anuncios/novo/page';
export default function Folha(props) { return <Fluxo titulo="Novo anúncio"><div className="fl-rota"><Pagina {...props} /></div></Fluxo>; }
