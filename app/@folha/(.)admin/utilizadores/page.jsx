import Fluxo from '@/components/Fluxo';
import Pagina from '@/app/admin/utilizadores/page';
export default function Folha(props) { return <Fluxo titulo="Utilizadores"><div className="fl-rota"><Pagina {...props} /></div></Fluxo>; }
