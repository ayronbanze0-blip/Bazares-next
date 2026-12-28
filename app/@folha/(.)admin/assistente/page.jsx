import Fluxo from '@/components/Fluxo';
import Pagina from '@/app/admin/assistente/page';
export default function Folha(props) { return <Fluxo titulo="Assistente"><div className="fl-rota"><Pagina {...props} /></div></Fluxo>; }
