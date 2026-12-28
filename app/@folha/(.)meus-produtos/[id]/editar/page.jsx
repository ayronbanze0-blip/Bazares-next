import Fluxo from '@/components/Fluxo';
import Pagina from '@/app/meus-produtos/[id]/editar/page';
export default function Folha(props) { return <Fluxo titulo="Editar"><div className="fl-rota"><Pagina {...props} /></div></Fluxo>; }
