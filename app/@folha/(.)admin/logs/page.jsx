import Fluxo from '@/components/Fluxo';
import Pagina from '@/app/admin/logs/page';
export default function Folha(props) { return <Fluxo titulo="Logs"><div className="fl-rota"><Pagina {...props} /></div></Fluxo>; }
