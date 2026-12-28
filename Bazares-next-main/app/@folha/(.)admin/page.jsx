import Fluxo from '@/components/Fluxo';
import Pagina from '@/app/admin/page';
export default function Folha(props) { return <Fluxo titulo="Administração"><div className="fl-rota"><Pagina {...props} /></div></Fluxo>; }
