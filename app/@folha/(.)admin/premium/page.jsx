import Fluxo from '@/components/Fluxo';
import Pagina from '@/app/admin/premium/page';
export default function Folha(props) { return <Fluxo titulo="Premium"><div className="fl-rota"><Pagina {...props} /></div></Fluxo>; }
