import Fluxo from '@/components/Fluxo';
import Pagina from '@/app/admin/suporte/page';
export default function Folha(props) { return <Fluxo titulo="Suporte"><div className="fl-rota"><Pagina {...props} /></div></Fluxo>; }
