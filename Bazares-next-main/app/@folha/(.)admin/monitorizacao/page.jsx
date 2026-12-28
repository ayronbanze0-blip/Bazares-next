import Fluxo from '@/components/Fluxo';
import Pagina from '@/app/admin/monitorizacao/page';
export default function Folha(props) { return <Fluxo titulo="Monitorizacao"><div className="fl-rota"><Pagina {...props} /></div></Fluxo>; }
