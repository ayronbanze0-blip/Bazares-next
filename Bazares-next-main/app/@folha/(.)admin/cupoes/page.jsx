import Fluxo from '@/components/Fluxo';
import Pagina from '@/app/admin/cupoes/page';
export default function Folha(props) { return <Fluxo titulo="Cupoes"><div className="fl-rota"><Pagina {...props} /></div></Fluxo>; }
