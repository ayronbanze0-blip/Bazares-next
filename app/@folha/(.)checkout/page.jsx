import Fluxo from '@/components/Fluxo';
import Pagina from '@/app/checkout/page';
export default function Folha(props) { return <Fluxo titulo="Finalizar compra"><div className="fl-rota"><Pagina {...props} /></div></Fluxo>; }
