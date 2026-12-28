import Fluxo from '@/components/Fluxo';
import Pagina from '@/app/admin/produtos/page';
export default function Folha(props) { return <Fluxo titulo="Produtos"><div className="fl-rota"><Pagina {...props} /></div></Fluxo>; }
