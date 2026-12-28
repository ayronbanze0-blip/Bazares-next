import Fluxo from '@/components/Fluxo';
import Pagina from '@/app/admin/funcionalidades/page';
export default function Folha(props) { return <Fluxo titulo="Funcionalidades"><div className="fl-rota"><Pagina {...props} /></div></Fluxo>; }
