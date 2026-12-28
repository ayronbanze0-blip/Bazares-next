import Fluxo from '@/components/Fluxo';
import Pagina from '@/app/admin/relatorios/page';
export default function Folha(props) { return <Fluxo titulo="Relatorios"><div className="fl-rota"><Pagina {...props} /></div></Fluxo>; }
